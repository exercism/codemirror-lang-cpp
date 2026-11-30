import {Completion, CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {syntaxTree} from "@codemirror/language"
import {SyntaxNode, SyntaxNodeRef, NodeWeakMap, IterMode} from "@lezer/common"
import {Text} from "@codemirror/state"
import {onlyAtCursor} from "./typed-word"

// Each name keeps the position where it is declared, so that locals
// can be offered only after their declaration.
type Local = {option: Completion, at: number}

const cache = new NodeWeakMap<readonly Local[]>()

// Names declared directly inside one of these nodes are visible only
// inside it.
const ScopeNodes = new Set([
  "Program", "CompoundStatement", "FunctionDefinition", "LambdaExpression",
  "ForStatement", "ForRangeLoop", "IfStatement", "SwitchStatement", "WhileStatement",
  "CatchClause", "FieldDeclarationList",
  "MethodDefinition", "BlockExpression", "ForInStatement"
])

// Inside these, a name is visible only after its declaration. Names at
// the top of the file and in a class body are offered everywhere, since
// a function can be declared in a header or defined lower down.
const OrderedScopes = new Set([
  "CompoundStatement", "FunctionDefinition", "LambdaExpression", "ForStatement",
  "ForRangeLoop", "IfStatement", "SwitchStatement", "WhileStatement", "CatchClause",
  "MethodDefinition", "BlockExpression", "ForInStatement"
])

// A namespace body is a CompoundStatement, but its names stay visible
// in the rest of the file, as they do in most Exercism solutions,
// which put everything in one namespace. The instance variables of an
// Objective-C class are visible in all of its methods, which may be in
// another part of the file.
function isScope(node: SyntaxNodeRef) {
  if (!ScopeNodes.has(node.name)) return false
  let parent = node.node.parent?.name
  if (node.name == "CompoundStatement" && parent == "NamespaceDefinition") return false
  if (node.name == "FieldDeclarationList" && (parent == "ClassInterface" || parent == "ClassImplementation")) return false
  return true
}

const Declarators = new Set([
  "PointerDeclarator", "ReferenceDeclarator", "ArrayDeclarator", "FunctionDeclarator",
  "ParenthesizedDeclarator", "InitDeclarator", "StructuredBindingDeclarator"
])
const NameNodes = new Set(["Identifier", "FieldIdentifier", "TypeIdentifier"])
const TypeSpecifiers = new Set(["StructSpecifier", "ClassSpecifier", "UnionSpecifier", "EnumSpecifier"])

// `prefix` goes before the name, as in `_name` for a property's instance
// variable.
type Def = (node: SyntaxNode, type: string, prefix?: string) => void

// Find the names declared by a declarator such as `*p`, `arr[3]` or
// `f(int x)`. Only the first named child of each declarator holds the
// name. The rest are sizes, parameters and initial values.
function declaratorNames(node: SyntaxNode, type: string, def: Def) {
  if (NameNodes.has(node.name)) {
    def(node, type)
  } else if (node.name == "StructuredBindingDeclarator") {
    for (let ch = node.firstChild; ch; ch = ch.nextSibling)
      if (ch.name == "Identifier") def(ch, type)
  } else if (Declarators.has(node.name)) {
    let isFunction = node.name == "FunctionDeclarator"
    for (let ch = node.firstChild; ch; ch = ch.nextSibling) {
      if (NameNodes.has(ch.name) || Declarators.has(ch.name)) {
        declaratorNames(ch, isFunction ? "function" : type, def)
        break
      }
    }
  }
}

// Call `declaratorNames` on the direct children of a declaration that
// are declarators. The type comes first, so a TypeIdentifier is a name
// only after it, as in `typedef int number;`. A constructor declaration
// such as `C(int v);` has no type at all.
function declaredNames(type: string) {
  return (node: SyntaxNodeRef, def: Def) => {
    let sawType = false
    for (let ch = node.node.firstChild; ch; ch = ch.nextSibling) {
      if (TypeSpecifiers.has(ch.name)) gatherCompletions[ch.name](ch, def)
      let isName = NameNodes.has(ch.name) && (sawType || ch.name != "TypeIdentifier")
      if (isName || Declarators.has(ch.name)) {
        declaratorNames(ch, ch.name == "TypeIdentifier" ? "type" : type, def)
      } else if (!sawType && !ch.type.isError && /^[A-Z]/.test(ch.name) && ch.name != "Attribute") {
        sawType = true
      }
    }
    // Parameter names inside a function declarator belong to the
    // function, so the search stops here.
    return true
  }
}

function typeName(type: string) {
  return (node: SyntaxNodeRef, def: Def) => {
    // In `NS_ENUM(NSInteger, Kind)`, the second type is the new one.
    let name = node.node.getChild("NS_ENUM") ? node.node.getChildren("TypeIdentifier").pop()
      : node.node.getChild("TypeIdentifier")
    if (name) def(name, type)
    // Enumerators of a plain `enum` are visible next to the enum. Those
    // of `enum class` are not.
    if (node.name == "EnumSpecifier" && !node.node.getChild("class") && !node.node.getChild("struct")) {
      let list = node.node.getChild("EnumeratorList")
      if (list) for (let e of list.getChildren("Enumerator")) {
        let id = e.getChild("Identifier")
        if (id) def(id, "constant")
      }
    }
    return true
  }
}

// In `for (auto &item : items)`, the first name or declarator is the
// loop variable and the second name is the range.
function rangeLoopNames(node: SyntaxNode, def: Def) {
  for (let ch = node.firstChild; ch; ch = ch.nextSibling)
    if (Declarators.has(ch.name) || ch.name == "Identifier") {
      declaratorNames(ch, "variable", def)
      break
    }
}

const gatherCompletions: {
  [node: string]: (node: SyntaxNodeRef, def: Def) => boolean
} = {
  Declaration: declaredNames("variable"),
  FieldDeclaration: declaredNames("property"),
  ParameterDeclaration: declaredNames("variable"),
  OptionalParameterDeclaration: declaredNames("variable"),
  TypeDefinition: declaredNames("type"),
  // The parser reads `int x{};` in a class body as a function with an
  // empty body, so the name is a function only if it has parameters.
  FunctionDefinition: declaredNames("variable"),
  StructSpecifier: typeName("class"),
  ClassSpecifier: typeName("class"),
  UnionSpecifier: typeName("class"),
  EnumSpecifier: typeName("enum"),
  AliasDeclaration: (node, def) => {
    let name = node.node.getChild("TypeIdentifier")
    if (name) def(name, "type")
    return true
  },
  TypeParameterDeclaration: (node, def) => {
    let name = node.node.getChild("TypeIdentifier")
    if (name) def(name, "type")
    return true
  },
  // `using std::string;` makes `string` available on its own.
  UsingDeclaration: (node, def) => {
    let scoped = node.node.getChild("ScopedIdentifier")
    let name = scoped?.getChild("Identifier")
    if (name && !node.node.getChild("namespace")) def(name, "type")
    return true
  },
  NamespaceDefinition: (node, def) => {
    let name = node.node.getChild("Identifier")
    if (name) def(name, "namespace")
    return false
  },
  // Objective-C. A class name and its instance variables and properties
  // are visible in the whole file. A method's parameters are visible in
  // its body, but those of a method declaration are not visible at all.
  ClassInterface: (node, def) => {
    let name = node.node.getChild("TypeIdentifier")
    if (name) def(name, "class")
    return false
  },
  ClassImplementation: (node, def) => {
    let name = node.node.getChild("TypeIdentifier")
    if (name) def(name, "class")
    return false
  },
  ProtocolDeclaration: (node, def) => {
    for (let name of node.node.getChildren("TypeIdentifier")) def(name, "interface")
    return true
  },
  ClassDeclaration: (node, def) => {
    for (let name of node.node.getChildren("TypeIdentifier")) def(name, "class")
    return true
  },
  // `@property NSString *name;` gives `name` and its instance variable `_name`.
  PropertyDeclaration: (node, def) => {
    declaredNames("property")(node, (name, type) => {
      def(name, type)
      def(name, "variable", "_")
    })
    return true
  },
  MethodDeclaration: () => true,
  KeywordDeclarator: (node, def) => {
    let name = node.node.getChild("Identifier")
    if (name) def(name, "variable")
    return true
  },
  PreprocDirective: (node, def) => {
    let first = node.node.firstChild
    if (first?.name == "#define") {
      let name = node.node.getChild("Identifier")
      if (name) def(name, "constant")
    }
    return true
  },
  __proto__: null as any
}

function getScope(doc: Text, node: SyntaxNode): readonly Local[] {
  let cached = cache.get(node)
  if (cached) return cached

  let completions: Local[] = [], top = true
  function def(node: SyntaxNode, type: string, prefix = "") {
    let name = prefix + doc.sliceString(node.from, node.to)
    completions.push({option: {label: name, type}, at: node.from})
  }
  if (node.name == "ForRangeLoop" || node.name == "ForInStatement") rangeLoopNames(node, def)
  node.cursor(IterMode.IncludeAnonymous).iterate(node => {
    if (top) {
      top = false
    } else if (node.name) {
      let gather = gatherCompletions[node.name]
      if (gather && gather(node, def) || isScope(node)) return false
    } else if (node.to - node.from > 8192) {
      // Allow caching for bigger internal nodes
      for (let c of getScope(doc, node.node)) completions.push(c)
      return false
    }
  })
  cache.set(node, completions)
  return completions
}

const Identifier = /^[\w$\xa1-￿][\w$\d\xa1-￿]*$/

/// Nodes inside which no completion is offered: strings, comments,
/// the names after `.` and `->`, and Objective-C selectors, which
/// have their own source.
export const dontComplete = [
  "String", "RawString", "CharLiteral", "SystemLibString",
  "LineComment", "BlockComment", "FieldIdentifier", "StatementIdentifier",
  "SelectorName", "CategoryName", ".", "->", "::"
]

/// Completion source that looks up the names declared in the file
/// (functions, types, variables, parameters, fields and macros), and
/// offers each one where it is in scope.
export const localCompletionSource: CompletionSource = context => {
  if (afterAccessor(context)) return null
  let inner = syntaxTree(context.state).resolveInner(context.pos, -1)
  if (dontComplete.indexOf(inner.name) > -1) return null
  let isWord = inner.name == "Identifier" || inner.name == "TypeIdentifier" ||
    inner.to - inner.from < 20 && Identifier.test(context.state.sliceDoc(inner.from, inner.to))
  if (!isWord && !context.explicit) return null
  let options: Completion[] = [], seen = new Set<string>()
  for (let pos: SyntaxNode | null = inner; pos; pos = pos.parent) {
    if (isScope(pos)) for (let {option, at} of getScope(context.state.doc, pos)) {
      if (at >= context.pos && OrderedScopes.has(pos.name)) continue
      if (seen.has(option.label) || onlyAtCursor(context, option.label)) continue
      seen.add(option.label)
      options.push(option)
    }
  }
  return {
    options,
    from: isWord ? inner.from : context.pos,
    validFor: Identifier
  }
}

function includeBefore(context: CompletionContext) {
  let line = context.state.doc.lineAt(context.pos)
  return /^\s*#\s*(?:include|import)\s*[<"]([\w./]*)$/.exec(line.text.slice(0, context.pos - line.from))
}

function inInclude(context: CompletionContext) {
  return includeBefore(context) != null
}

// True when the word being typed follows `.`, `->` or `::`, or is a
// header name in `#include`. Member and namespace names are handled by
// their own sources, or not at all.
function afterAccessor(context: CompletionContext) {
  if (inInclude(context)) return true
  let word = context.matchBefore(/\w*/)
  let before = context.state.sliceDoc(Math.max(0, (word ? word.from : context.pos) - 3), word ? word.from : context.pos)
  return /(\.|->|::)\s*$/.test(before)
}

/// Wrap a completion source so that it offers nothing inside strings
/// and comments, or after `.`, `->` or `::`.
export function generalSource(source: CompletionSource): CompletionSource {
  return context => {
    let inner = syntaxTree(context.state).resolveInner(context.pos, -1)
    for (let pos: SyntaxNode | null = inner; pos; pos = pos.parent)
      if (dontComplete.indexOf(pos.name) > -1) return null
    if (afterAccessor(context)) return null
    return source(context)
  }
}

/// Completion source for the names in namespace `std`. It offers them
/// after `std::`, and anywhere names are completed when the file says
/// `using namespace std;`.
export function stdCompletionSource(names: readonly Completion[]): CompletionSource {
  return context => {
    let line = context.state.doc.lineAt(context.pos)
    let before = line.text.slice(0, context.pos - line.from)
    let qualified = /\bstd\s*::\s*(\w*)$/.exec(before)
    if (qualified) {
      let inner = syntaxTree(context.state).resolveInner(context.pos, -1)
      for (let pos: SyntaxNode | null = inner; pos; pos = pos.parent)
        if (dontComplete.indexOf(pos.name) > -1 && pos.name != "::") return null
      return {from: context.pos - qualified[1].length, options: names, validFor: /^\w*$/}
    }
    if (!/\busing\s+namespace\s+std\s*;/.test(context.state.sliceDoc())) return null
    return generalSource(context => {
      let word = context.matchBefore(/\w+/)
      if (!word && !context.explicit) return null
      return {from: word ? word.from : context.pos, options: names, validFor: /^\w*$/}
    })(context)
  }
}

/// Completion source for header names inside `#include <...>`.
export function headerCompletionSource(headers: readonly Completion[]): CompletionSource {
  return (context): CompletionResult | null => {
    let m = includeBefore(context)
    if (!m || !/<[\w./]*$/.test(m[0])) return null
    return {from: context.pos - m[1].length, options: headers, validFor: /^[\w./]*$/}
  }
}

// Method heads declare selectors, so they get no selector completion.
const MethodHeads = new Set(["MethodDeclaration", "MethodDefinition", "PropertyAttribute"])

// The selector of a method declared in the file, such as `initWithA:b:`.
function selectorOf(doc: Text, method: SyntaxNode) {
  let parts = method.getChildren("KeywordDeclarator")
  if (!parts.length) {
    let name = method.getChild("SelectorName")
    return name ? doc.sliceString(name.from, name.to) : null
  }
  return parts.map(p => {
    let name = p.getChild("SelectorName")
    return (name ? doc.sliceString(name.from, name.to) : "") + ":"
  }).join("")
}

function fileSelectors(doc: Text, tree: SyntaxNode): Completion[] {
  let found: Completion[] = []
  tree.cursor().iterate(node => {
    if (node.name == "MethodDeclaration" || node.name == "MethodDefinition") {
      let label = selectorOf(doc, node.node)
      if (label) found.push({label, type: "method"})
      return false
    }
  })
  return found
}

// Completing `setObject:forKey:` inserts `setObject:`, so that the
// first argument comes next.
function firstPart(option: Completion): Completion {
  let colon = option.label.indexOf(":")
  return colon < 0 || colon == option.label.length - 1 ? option : {...option, apply: option.label.slice(0, colon + 1)}
}

/// Completion source for Objective-C selectors. Where a message names
/// its method, as in `[list add|`, it offers the given selectors and
/// the selectors of the methods declared in the file.
export function selectorCompletionSource(selectors: readonly Completion[]): CompletionSource {
  return context => {
    let tree = syntaxTree(context.state)
    let inner = tree.resolveInner(context.pos, -1)
    if (inner.name != "SelectorName") return null
    for (let pos: SyntaxNode | null = inner.parent; pos; pos = pos.parent)
      if (MethodHeads.has(pos.name) || pos.name == "SelectorExpression") return null
    let seen = new Set<string>(), options: Completion[] = []
    for (let option of fileSelectors(context.state.doc, tree.topNode).concat(selectors)) {
      if (seen.has(option.label)) continue
      seen.add(option.label)
      options.push(firstPart(option))
    }
    return {from: inner.from, options, validFor: /^\w*$/}
  }
}

/// Completion source for the Objective-C `@` directives, offered when
/// the word being typed starts with `@`.
export function directiveCompletionSource(options: readonly Completion[]): CompletionSource {
  return context => {
    let word = context.matchBefore(/@\w*/)
    if (!word) return null
    let inner = syntaxTree(context.state).resolveInner(context.pos, -1)
    for (let pos: SyntaxNode | null = inner; pos; pos = pos.parent)
      if (pos.name == "String" || pos.name == "LineComment" || pos.name == "BlockComment") return null
    return {from: word.from, options, validFor: /^@\w*$/}
  }
}

/// Wrap a completion source so that it offers nothing when the word
/// being typed starts with `@`, where only directives make sense.
export function notAfterAt(source: CompletionSource): CompletionSource {
  return context => context.matchBefore(/@\w*/) ? null : source(context)
}
