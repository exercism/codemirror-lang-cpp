import {Completion, snippetCompletion as snip} from "@codemirror/autocomplete"

/// Snippets for the constructs that C and C++ share.
const sharedSnippets: readonly Completion[] = [
  snip("${type} ${name}(${params}) {\n\t${}\n}", {
    label: "function",
    detail: "definition",
    type: "keyword"
  }),
  snip("for (int ${i} = 0; ${i} < ${n}; ${i}++) {\n\t${}\n}", {
    label: "for",
    detail: "loop",
    type: "keyword"
  }),
  snip("int main() {\n\t${}\n\treturn 0;\n}", {
    label: "main",
    detail: "function",
    type: "keyword"
  }),
  snip("if (${condition}) {\n\t${}\n}", {
    label: "if",
    detail: "block",
    type: "keyword"
  }),
  snip("if (${condition}) {\n\t${}\n} else {\n\t${}\n}", {
    label: "if",
    detail: "/ else block",
    type: "keyword"
  }),
  snip("while (${condition}) {\n\t${}\n}", {
    label: "while",
    detail: "loop",
    type: "keyword"
  }),
  snip("do {\n\t${}\n} while (${condition});", {
    label: "do",
    detail: "loop",
    type: "keyword"
  }),
  snip("switch (${value}) {\ncase ${}:\n\t${}\n\tbreak;\ndefault:\n\tbreak;\n}", {
    label: "switch",
    detail: "statement",
    type: "keyword"
  }),
  snip("#include <${header}>", {
    label: "#include",
    detail: "system header",
    type: "keyword"
  }),
  snip("#include \"${header}\"", {
    label: "#include",
    detail: "local header",
    type: "keyword"
  }),
  snip("#define ${NAME} ${value}", {
    label: "#define",
    detail: "macro",
    type: "keyword"
  }),
  snip("#ifndef ${NAME}_H\n#define ${NAME}_H\n\n${}\n\n#endif", {
    label: "#ifndef",
    detail: "include guard",
    type: "keyword"
  })
]

/// A collection of C-related
/// [snippets](https://codemirror.net/6/docs/ref/#autocomplete.snippet).
export const cSnippets: readonly Completion[] = sharedSnippets.concat([
  snip("struct ${name} {\n\t${}\n};", {
    label: "struct",
    detail: "definition",
    type: "keyword"
  }),
  snip("typedef struct {\n\t${}\n} ${name};", {
    label: "typedef",
    detail: "struct",
    type: "keyword"
  }),
  snip("enum ${name} {\n\t${}\n};", {
    label: "enum",
    detail: "definition",
    type: "keyword"
  })
])

/// A collection of C++-related
/// [snippets](https://codemirror.net/6/docs/ref/#autocomplete.snippet).
export const cppSnippets: readonly Completion[] = sharedSnippets.concat([
  snip("for (const auto &${item} : ${items}) {\n\t${}\n}", {
    label: "for",
    detail: "range loop",
    type: "keyword"
  }),
  snip("class ${Name} {\npublic:\n\t${Name}(${});\n\nprivate:\n\t${}\n};", {
    label: "class",
    detail: "definition",
    type: "keyword"
  }),
  snip("struct ${Name} {\n\t${}\n};", {
    label: "struct",
    detail: "definition",
    type: "keyword"
  }),
  snip("enum class ${Name} {\n\t${}\n};", {
    label: "enum",
    detail: "class",
    type: "keyword"
  }),
  snip("namespace ${name} {\n\n${}\n\n}  // namespace ${name}", {
    label: "namespace",
    detail: "block",
    type: "keyword"
  }),
  snip("try {\n\t${}\n} catch (const ${std::exception} &${e}) {\n\t${}\n}", {
    label: "try",
    detail: "/ catch block",
    type: "keyword"
  }),
  snip("[${&}](${params}) {\n\t${}\n}", {
    label: "lambda",
    detail: "expression",
    type: "keyword"
  }),
  snip("template <typename ${T}>", {
    label: "template",
    detail: "declaration",
    type: "keyword"
  }),
  snip("#pragma once", {
    label: "#pragma",
    detail: "once",
    type: "keyword"
  })
])

/// Snippets for Objective-C. They cover C's constructs and the
/// Objective-C class, method, loop and literal forms.
export const objcSnippets: readonly Completion[] = sharedSnippets.filter(s => !/^#(include|ifndef)/.test(s.label)).concat([
  snip("#import <${Foundation/Foundation.h}>", {
    label: "#import",
    detail: "system header",
    type: "keyword"
  }),
  snip("#import \"${header}\"", {
    label: "#import",
    detail: "local header",
    type: "keyword"
  }),
  snip("for (${id} ${item} in ${collection}) {\n\t${}\n}", {
    label: "for",
    detail: "in loop",
    type: "keyword"
  }),
  snip("- (${void})${name} {\n\t${}\n}", {
    label: "method",
    detail: "instance method",
    type: "keyword"
  }),
  snip("+ (${void})${name} {\n\t${}\n}", {
    label: "method",
    detail: "class method",
    type: "keyword"
  }),
  snip("- (instancetype)init {\n\tself = [super init];\n\tif (self) {\n\t\t${}\n\t}\n\treturn self;\n}", {
    label: "init",
    detail: "initializer",
    type: "keyword"
  }),
  snip("typedef NS_ENUM(NSInteger, ${Name}) {\n\t${}\n};", {
    label: "NS_ENUM",
    detail: "enum",
    type: "keyword"
  }),
  snip("^(${params}) {\n\t${}\n}", {
    label: "block",
    detail: "expression",
    type: "keyword"
  })
])

/// Snippets for the Objective-C `@` directives. They are offered when
/// the word being typed starts with `@`.
export const objcDirectiveSnippets: readonly Completion[] = [
  snip("@interface ${Name} : ${NSObject}\n\n${}\n\n@end", {
    label: "@interface",
    detail: "declaration",
    type: "keyword"
  }),
  snip("@implementation ${Name}\n\n${}\n\n@end", {
    label: "@implementation",
    detail: "definition",
    type: "keyword"
  }),
  snip("@protocol ${Name} <NSObject>\n\n${}\n\n@end", {
    label: "@protocol",
    detail: "declaration",
    type: "keyword"
  }),
  snip("@property (nonatomic, ${strong}) ${NSString} *${name};", {
    label: "@property",
    detail: "declaration",
    type: "keyword"
  }),
  snip("@try {\n\t${}\n} @catch (NSException *${exception}) {\n\t${}\n}", {
    label: "@try",
    detail: "/ @catch block",
    type: "keyword"
  }),
  snip("@autoreleasepool {\n\t${}\n}", {
    label: "@autoreleasepool",
    detail: "block",
    type: "keyword"
  }),
  snip("@selector(${name})", {
    label: "@selector",
    detail: "expression",
    type: "keyword"
  }),
  snip("@[${}]", {
    label: "@[",
    detail: "array literal",
    type: "keyword"
  }),
  snip("@{${key}: ${value}}", {
    label: "@{",
    detail: "dictionary literal",
    type: "keyword"
  })
]
