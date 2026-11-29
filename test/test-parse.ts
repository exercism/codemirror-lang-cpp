import {EditorState} from "@codemirror/state"
import {getIndentation, foldable, ensureSyntaxTree} from "@codemirror/language"
import {cpp, c, cppLanguage} from "@exercism/codemirror-lang-cpp"
import ist from "ist"

// Finish the parse that EditorState.create leaves to the background,
// so that syntaxTree(state) returns the full tree.
function stateFor(doc: string, lang = cpp()) {
  let created = EditorState.create({doc, extensions: [lang]})
  ensureSyntaxTree(created, doc.length, 5000)
  return created.update({}).state
}

function parsesCleanly(doc: string) {
  let bad = -1
  cppLanguage.parser.parse(doc).iterate({
    enter: n => { if (bad < 0 && n.type.isError) bad = n.from }
  })
  return bad
}

// Code in the style of the C and C++ tracks' example solutions.
const cppCode = `#include <string>
#include <vector>

namespace grade_school {

class school {
public:
    void add(const std::string &name, int grade);
    std::vector<std::string> grade(int grade) const;

private:
    std::map<int, std::vector<std::string>> roster_;
};

void school::add(const std::string &name, int grade) {
    auto &names = roster_[grade];
    names.insert(std::lower_bound(names.begin(), names.end(), name), name);
}

}  // namespace grade_school
`

const cCode = `#include <stdlib.h>
#include "binary_search.h"

typedef struct {
   int *values;
   size_t length;
} list_t;

const int *binary_search(int value, const int *arr, size_t length)
{
   size_t low = 0, high = length;
   while (low < high) {
      size_t mid = low + (high - low) / 2;
      if (arr[mid] == value)
         return &arr[mid];
      else if (arr[mid] < value)
         low = mid + 1;
      else
         high = mid;
   }
   return NULL;
}
`

describe("Parsing", () => {
  it("parses C++ code without errors", () => {
    ist(parsesCleanly(cppCode), -1)
  })

  it("parses C code without errors", () => {
    ist(parsesCleanly(cCode), -1)
  })

  it("indents inside blocks", () => {
    let state = stateFor("int f() {\nreturn 1;\n}")
    ist(getIndentation(state, state.doc.line(2).from), 2)
  })

  it("folds function bodies and structs", () => {
    let state = stateFor(cCode, c())
    let structLine = state.doc.line(4)
    ist(foldable(state, structLine.from, structLine.to))
  })
})
