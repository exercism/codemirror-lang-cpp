import {parser} from "@exercism/lezer-cpp"
import {flatIndent, continuedIndent, delimitedIndent, indentNodeProp,
        foldNodeProp, foldInside,
        LRLanguage, LanguageSupport} from "@codemirror/language"
import {completeFromList} from "@codemirror/autocomplete"
import {cppSnippets, cSnippets} from "./snippets"
import {cKeywords, cppKeywords, cLibrary, cppGlobalTypes, stdNames, cHeaders, cppHeaders} from "./names"
import {localCompletionSource, generalSource, stdCompletionSource, headerCompletionSource} from "./complete"

export {cppSnippets, cSnippets} from "./snippets"
export {localCompletionSource} from "./complete"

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
        Statement: continuedIndent({except: /^{/})
      }),
      foldNodeProp.add({
        "DeclarationList CompoundStatement EnumeratorList FieldDeclarationList InitializerList": foldInside,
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
