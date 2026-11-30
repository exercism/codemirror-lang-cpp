// The `‸` in each snippet of code marks the cursor.

import ist from "ist"
import {EditorState} from "@codemirror/state"
import type {Extension} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext} from "@codemirror/autocomplete"
import type {CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {cpp, c} from "@exercism/codemirror-lang-cpp"

// Whether any option's label holds `word` as a whole word.
async function offers(language: Extension, code: string, word: string) {
  let pos = code.indexOf("‸")
  let doc = code.slice(0, pos) + code.slice(pos + 1)
  let created = EditorState.create({doc, extensions: [language]})
  // A busy machine can stop the first parse early, so finish it.
  ensureSyntaxTree(created, doc.length, 5000)
  let state = created.update({}).state
  for (let source of state.languageDataAt<CompletionSource>("autocomplete", pos)) {
    let result = (await source(new CompletionContext(state, pos, false))) as CompletionResult | null
    if (result && result.options.some((option) => option.label.split(/\s+/).includes(word))) return true
  }
  return false
}

describe("the word being typed", () => {
  it("a word being typed is not offered as a name it declares in C++", async () => {
    ist(await offers(cpp(), "int add(int a) {\n  int tot‸ = a;\n}", "tot"), false)
  })

  it("a word being typed in unclosed code is not offered as a name it declares in C++", async () => {
    ist(await offers(cpp(), "int add(int a) {\n  int tot‸", "tot"), false)
  })

  it("a name declared elsewhere in the file is offered in C++", async () => {
    ist(await offers(cpp(), "int total = 1;\nint add(int a) {\n  return tota‸;\n}", "total"), true)
    ist(await offers(cpp(), "int total = 1;\nint add(int a) {\n  return total‸;\n}", "total"), true)
  })

  it("a word being typed is not offered as a name it declares in C", async () => {
    ist(await offers(c(), "int add(int a) {\n  tot‸\n  for (int i = 0; i < 2; i++) {}\n}", "tot"), false)
  })

  it("a word being typed in unclosed code is not offered as a name it declares in C", async () => {
    ist(await offers(c(), "int add(int a) {\n  int tot‸", "tot"), false)
  })

  it("a name declared elsewhere in the file is offered in C", async () => {
    ist(await offers(c(), "int total = 1;\nint add(int a) {\n  return tota‸;\n}", "total"), true)
    ist(await offers(c(), "int total = 1;\nint add(int a) {\n  return total‸;\n}", "total"), true)
  })
})
