import {parser} from "@exercism/lezer-cpp"
import {flatIndent, continuedIndent, delimitedIndent, indentNodeProp,
        foldNodeProp, foldInside,
        LRLanguage, LanguageSupport} from "@codemirror/language"
import {completeFromList} from "@codemirror/autocomplete"
import {cppSnippets, cSnippets, objcSnippets, objcDirectiveSnippets} from "./snippets"
import {cKeywords, cppKeywords, cLibrary, cppGlobalTypes, stdNames, cHeaders, cppHeaders,
        objcKeywords, foundationNames, foundationSelectors, objcDirectives, objcHeaders} from "./names"
import {localCompletionSource, generalSource, stdCompletionSource, headerCompletionSource,
        selectorCompletionSource, directiveCompletionSource, notAfterAt} from "./complete"

export {cppSnippets, cSnippets, objcSnippets} from "./snippets"
export {localCompletionSource, selectorCompletionSource} from "./complete"

/// A language provider based on Exercism's fork of the [Lezer C++
/// parser](https://code.haverbeke.berlin/lezer/cpp), extended with
/// highlighting and indentation information.
export const cppLanguage = LRLanguage.define({
  name: "cpp",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        IfStatement: continuedIndent({except: /^\s*({|else\b)/}),
        TryStatement: continuedIndent({except: /^\s*({|catch)\b/}),
        LabeledStatement: flatIndent,
        CaseStatement: context => context.baseIndent + context.unit,
        BlockComment: () => null,
        CompoundStatement: delimitedIndent({closing: "}"}),
        Statement: continuedIndent({except: /^{/}),
        "MessageExpression ArrayLiteral": delimitedIndent({closing: "]"}),
        DictionaryLiteral: delimitedIndent({closing: "}"})
      }),
      foldNodeProp.add({
        "DeclarationList CompoundStatement EnumeratorList FieldDeclarationList InitializerList": foldInside,
        "ArrayLiteral DictionaryLiteral": foldInside,
        // An Objective-C class or protocol folds from the end of its
        // first line to its `@end`.
        "ClassInterface ClassImplementation ProtocolDeclaration"(tree, state) {
          let end = tree.lastChild
          if (!end || end.name != "@end") return null
          let from = state.doc.lineAt(tree.from).to
          return from < end.from ? {from, to: end.from} : null
        },
        BlockComment(tree) { return {from: tree.from + 2, to: tree.to - 2} }
      })
    ]
  }),
  languageData: {
    commentTokens: {line: "//", block: {open: "/*", close: "*/"}},
    indentOnInput: /^\s*(?:case |default:|\{|\})$/,
    closeBrackets: {stringPrefixes: ["L", "u", "U", "u8", "LR", "UR", "uR", "u8R", "R"]}
  }
})

/// Language support for C++. Includes
/// [snippet](#lang-cpp.cppSnippets), keyword, standard library and
/// local name completion.
export function cpp() {
  return new LanguageSupport(cppLanguage, [
    cppLanguage.data.of({
      autocomplete: generalSource(completeFromList(cppSnippets.concat(cppKeywords, cppGlobalTypes)))
    }),
    cppLanguage.data.of({autocomplete: stdCompletionSource(stdNames)}),
    cppLanguage.data.of({autocomplete: headerCompletionSource(cppHeaders)}),
    cppLanguage.data.of({autocomplete: localCompletionSource})
  ])
}

/// Language support for C. It uses the C++ parser, which also parses
/// C, and completes C's keywords, standard library and
/// [snippets](#lang-cpp.cSnippets) along with local names.
export function c() {
  return new LanguageSupport(cppLanguage, [
    cppLanguage.data.of({
      autocomplete: generalSource(completeFromList(cSnippets.concat(cKeywords, cLibrary)))
    }),
    cppLanguage.data.of({autocomplete: headerCompletionSource(cHeaders)}),
    cppLanguage.data.of({autocomplete: localCompletionSource})
  ])
}

/// A language provider for Objective-C, using the parser's `objc`
/// dialect.
export const objcLanguage = cppLanguage.configure({dialect: "objc"}, "objc")

/// Language support for Objective-C. Includes C's keywords and
/// library, the Objective-C keywords, types and `@` directives, the
/// common Foundation classes, functions and methods,
/// [snippets](#lang-cpp.objcSnippets), and local names.
export function objc() {
  return new LanguageSupport(objcLanguage, [
    objcLanguage.data.of({
      autocomplete: notAfterAt(generalSource(completeFromList(
        objcSnippets.concat(objcKeywords, cLibrary, foundationNames))))
    }),
    objcLanguage.data.of({autocomplete: directiveCompletionSource(objcDirectiveSnippets.concat(objcDirectives))}),
    objcLanguage.data.of({autocomplete: selectorCompletionSource(foundationSelectors)}),
    objcLanguage.data.of({autocomplete: headerCompletionSource(objcHeaders)}),
    objcLanguage.data.of({autocomplete: localCompletionSource})
  ])
}
