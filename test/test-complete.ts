import {EditorState} from "@codemirror/state"
import {ensureSyntaxTree} from "@codemirror/language"
import {CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {cpp, c} from "@exercism/codemirror-lang-cpp"
import ist from "ist"

// `|` marks the cursor.
function get(doc: string, lang = cpp(), explicit = false) {
  let cur = doc.indexOf("|")
  doc = doc.slice(0, cur) + doc.slice(cur + 1)
  let created = EditorState.create({doc, selection: {anchor: cur}, extensions: [lang]})
  // EditorState.create parses for at most 20ms and leaves the rest of
  // the parse to the background. On a busy machine the tree would stop
  // short of the cursor. Finish the parse, and apply an empty
  // transaction so that syntaxTree(state) returns the full tree.
  ensureSyntaxTree(created, doc.length, 5000)
  let state = created.update({}).state
  let sources = state.languageDataAt<CompletionSource>("autocomplete", cur)
  let context = new CompletionContext(state, cur, explicit)
  let labels: string[] = [], from = -1
  for (let source of sources) {
    let result = source(context) as CompletionResult | null
    if (!result) continue
    from = result.from
    for (let option of result.options) labels.push(option.label)
  }
  return {labels, from}
}

function has(doc: string, label: string, lang = cpp(), explicit = false) {
  return get(doc, lang, explicit).labels.includes(label)
}

describe("C++ completion", () => {
  it("completes keywords", () => {
    ist(has("int main() { ret| }", "return"))
    ist(has("con|", "constexpr"))
    ist(has("int main() { auto x = null| }", "nullptr"))
  })

  it("completes snippets", () => {
    ist(has("int main() { fo| }", "for"))
    ist(has("cla|", "class"))
    ist(has("names|", "namespace"))
  })

  it("completes std names after std::", () => {
    ist(has("std::vec|", "vector"))
    ist(has("int main() { std::sor| }", "sort"))
    ist(has("std::|", "string", cpp(), true))
    ist(!has("std::vec|", "return"))
  })

  it("completes std names without std:: after using namespace std", () => {
    ist(has("using namespace std;\nvec|", "vector"))
    ist(!has("vec|", "vector"))
  })

  it("completes header names", () => {
    ist(has("#include <vec|", "vector"))
    ist(!has("#include <vec|", "return"))
    ist(!has("#include <std|", "stdio.h"))
  })

  it("completes functions, types and globals declared in the file", () => {
    let doc = "struct Point { int x; };\nint total = 0;\nint add(int a, int b) { return a + b; }\nint main() { | }"
    let {labels} = get(doc, cpp(), true)
    ist(labels.includes("Point"))
    ist(labels.includes("total"))
    ist(labels.includes("add"))
    ist(!labels.includes("a"))
    ist(!labels.includes("x"))
  })

  it("completes parameters and locals inside their function only", () => {
    let doc = "int square(int value) { int result = value * value; return re| }\nint other() { }"
    ist(has(doc, "value"))
    ist(has(doc, "result"))
    ist(!has("int square(int value) { int result = 1; }\nint other() { v| }", "value"))
    ist(!has("int square(int value) { int result = 1; }\nint other() { r| }", "result"))
  })

  it("offers a local variable only after its declaration", () => {
    ist(!has("int f() { co| ; int count = 0; }", "count"))
    ist(has("int f() { int count = 0; co| }", "count"))
    ist(has("int f() { return helper(); }\nint helper() { return 1; }\nint g() { hel| }", "helper"))
  })

  it("keeps block-scoped names inside their block", () => {
    ist(has("int f() { for (int i = 0; i < 3; i++) { i| } }", "i"))
    ist(!has("int f() { for (int index = 0; index < 3; index++) {} in| }", "index"))
    ist(has("int f() { for (auto &item : items) { it| } }", "item"))
  })

  it("completes class members inside member functions", () => {
    let doc = "class Counter {\npublic:\n  int next() { return co| }\nprivate:\n  int count_;\n};"
    ist(has(doc, "count_"))
    ist(has(doc, "next"))
    ist(!has("class Counter { int count_; };\nint f() { co| }", "count_"))
    ist(has("struct Sensor {\n  int activity{};\n  int read() { return act| }\n};", "activity"))
  })

  it("completes names declared in a namespace", () => {
    let doc = "namespace leap {\nbool is_leap_year(int year) { return year % 4 == 0; }\n}\nint main() { is| }"
    ist(has(doc, "is_leap_year"))
    ist(has(doc, "leap"))
  })

  it("completes enumerators, aliases, templates and lambdas", () => {
    ist(has("enum color { red, green };\nint f() { gr| }", "green"))
    ist(!has("enum class Dir { north, south };\nint f() { no| }", "north"))
    ist(has("using Grid = std::vector<int>;\nGr|", "Grid"))
    ist(has("using std::string;\nstr|", "string"))
    ist(has("template <typename T> T id(T v) { return v; }\nint f() { return i| }", "id"))
    ist(has("int f() { auto sq = [](int n) { return n| }; }", "n"))
    ist(!has("int f() { auto sq = [](int num) { return num; }; nu| }", "num"))
  })

  it("completes macros", () => {
    ist(has("#define MAX_SIZE 10\nint a[MA|", "MAX_SIZE"))
  })

  it("offers nothing in strings, comments or after member access", () => {
    ist(get("int total = 1;\nconst char *s = \"to|\";").labels.length == 0)
    ist(get("int total = 1;\n// to|").labels.length == 0)
    ist(get("struct P { int total; };\nint f(P p) { return p.to| }").labels.length == 0)
    ist(get("int f(P *p) { return p->to| }").labels.length == 0)
  })
})

describe("C completion", () => {
  it("completes C keywords and not C++ ones", () => {
    ist(has("int main() { ret| }", "return", c()))
    ist(has("typ|", "typedef", c()))
    ist(!has("cla|", "class", c()))
    ist(!has("int main() { null| }", "nullptr", c()))
  })

  it("completes the C standard library", () => {
    ist(has("int main() { prin| }", "printf", c()))
    ist(has("int main() { char *p = mal| }", "malloc", c()))
    ist(has("uint|", "uint64_t", c()))
    ist(has("int main() { return EXIT_| }", "EXIT_SUCCESS", c()))
    ist(!has("std::vec|", "vector", c()))
  })

  it("completes C header names", () => {
    ist(has("#include <std|", "stdio.h", c()))
    ist(!has("#include <vec|", "vector", c()))
  })

  it("completes C snippets", () => {
    ist(has("typ|", "typedef", c()))
    ist(has("#inc|", "#include", c()))
  })

  it("completes typedefs, structs and fields' owners declared in the file", () => {
    let doc = "typedef struct node {\n  int value;\n  struct node *next;\n} node_t;\n\nnode_t *list_push(node_t *head, int value) {\n  return | }"
    let {labels} = get(doc, c(), true)
    ist(labels.includes("node_t"))
    ist(labels.includes("node"))
    ist(labels.includes("list_push"))
    ist(labels.includes("head"))
    ist(labels.includes("value"))
    ist(!labels.includes("next"))
  })

  it("completes pointer, array and function pointer declarations", () => {
    let doc = "int *ptr, grid[3][3], (*callback)(int);\nint f(void) { | }"
    let {labels} = get(doc, c(), true)
    ist(labels.includes("ptr"))
    ist(labels.includes("grid"))
    ist(labels.includes("callback"))
  })

  it("completes function prototypes without their parameters", () => {
    let doc = "int score(const char *word);\nint f(void) { | }"
    let {labels} = get(doc, c(), true)
    ist(labels.includes("score"))
    ist(!labels.includes("word"))
  })
})
