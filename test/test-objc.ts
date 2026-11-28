import {EditorState} from "@codemirror/state"
import {getIndentation, foldable, ensureSyntaxTree, syntaxTree} from "@codemirror/language"
import {CompletionContext, CompletionResult, CompletionSource} from "@codemirror/autocomplete"
import {objc, cpp} from "@exercism/codemirror-lang-cpp"
import ist from "ist"

// Finish the parse that EditorState.create leaves to the background,
// so that syntaxTree(state) returns the full tree.
function stateFor(doc: string, lang = objc(), selection?: number) {
  let created = EditorState.create({doc, extensions: [lang], selection: selection == null ? undefined : {anchor: selection}})
  ensureSyntaxTree(created, doc.length, 5000)
  return created.update({}).state
}

function firstError(doc: string, lang = objc()) {
  let bad = -1
  syntaxTree(stateFor(doc, lang)).iterate({
    enter: n => { if (bad < 0 && n.type.isError) bad = n.from }
  })
  return bad
}

// `|` marks the cursor.
function get(doc: string, explicit = false) {
  let cur = doc.indexOf("|")
  doc = doc.slice(0, cur) + doc.slice(cur + 1)
  let state = stateFor(doc, objc(), cur)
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

function has(doc: string, label: string, explicit = false) {
  return get(doc, explicit).labels.includes(label)
}

// Code in the style of the Objective-C track's example solutions.
const header = `#import <Foundation/Foundation.h>

typedef NS_ENUM(NSInteger, Kind) {
    KindEqual,
    KindUnequal
};

@interface Counter : NSObject
@property (nonatomic, strong) NSMutableArray<NSNumber *> *items;
- (instancetype)initWithItems:(NSArray<NSNumber *> *)items;
+ (NSInteger)sumOf:(NSArray *)numbers startingAt:(NSInteger)start;
@end
`

const implementation = `#import "Counter.h"

@implementation Counter

- (instancetype)initWithItems:(NSArray<NSNumber *> *)items {
    if (self = [super init]) {
        _items = [items mutableCopy];
    }
    return self;
}

+ (NSInteger)sumOf:(NSArray *)numbers startingAt:(NSInteger)start {
    __block NSInteger total = start;
    [numbers enumerateObjectsUsingBlock:^(NSNumber *n, NSUInteger idx, BOOL *stop) {
        total += [n integerValue];
    }];
    for (NSNumber *n in @[@1, @2]) {
        total -= n.integerValue;
    }
    NSDictionary *names = @{@"a": @1};
    NSLog(@"%@ %ld", names, (long)total);
    return total;
}

@end
`

describe("Objective-C parsing", () => {
  it("parses a header and an implementation", () => {
    ist(firstError(header), -1)
    ist(firstError(implementation), -1)
  })

  it("doesn't read Objective-C in C++", () => {
    ist(firstError("@interface Foo\n@end\n", cpp()), -1, ">")
  })

  it("indents method bodies and blocks", () => {
    let doc = "@implementation A\n- (void)f {\nx;\n  [xs enumerateObjectsUsingBlock:^(id o, NSUInteger i, BOOL *s) {\ny;\n  }];\n}\n@end\n"
    let state = stateFor(doc)
    let line = (n: number) => getIndentation(state, state.doc.line(n).from)
    ist(line(3), 2)
    ist(line(5), 4)
  })

  it("folds classes and method bodies", () => {
    let state = stateFor(implementation)
    let classLine = state.doc.line(3)
    ist(foldable(state, classLine.from, classLine.to) != null)
    let methodLine = state.doc.line(5)
    ist(foldable(state, methodLine.from, methodLine.to) != null)
  })
})

describe("Objective-C completion", () => {
  it("completes keywords, types and Foundation names", () => {
    ist(has("void f() { ret| }", "return"))
    ist(has("void f() { BOOL b = Y| }", "YES"))
    ist(has("void f() { instanc| }", "instancetype"))
    ist(has("void f() { NSMutableAr| }", "NSMutableArray"))
    ist(has("void f() { NSLo| }", "NSLog"))
  })

  it("completes @ directives", () => {
    let result = get("@inter|")
    ist(result.labels.includes("@interface"))
    ist(result.from, 0)
    ist(!result.labels.includes("int"))
    ist(has("@implementation A\n@synth|", "@synthesize"))
    ist(!has("void f() { s = @\"@inter|\"; }", "@interface"))
  })

  it("completes snippets", () => {
    ist(has("meth|", "method"))
    ist(has("@implementation A\nini|", "init"))
    ist(has("void f() { fo| }", "for"))
  })

  it("completes Foundation selectors in a message", () => {
    ist(has("void f() { [list addOb| }", "addObject:"))
    ist(has("void f() { [[NSMutableArray al| }", "alloc"))
    ist(has("void f() { [s stringByAppendingString:x len| }", "length"))
    ist(!has("void f() { [list addOb| }", "NSArray"))
  })

  it("completes selectors declared in the file", () => {
    ist(has(header + "void f() { [Counter sumO| }", "sumOf:startingAt:"))
    ist(has(header + "void f() { [[Counter alloc] initWithIt| }", "initWithItems:"))
  })

  it("completes header names after #import", () => {
    ist(has("#import <Found|", "Foundation/Foundation.h"))
  })

  it("completes names declared in the file", () => {
    ist(has(header + "void f() { Ki| }", "Kind"))
    ist(has(header + "void f() { KindEq| }", "KindEqual"))
    ist(has(header + "void f() { Coun| }", "Counter"))
  })

  it("completes method parameters and properties in a method", () => {
    let doc = header + "@implementation Counter\n- (void)addValue:(NSNumber *)value {\n  [_items addObject:val|];\n}\n@end\n"
    ist(has(doc, "value"))
    ist(has(doc, "_items"))
    ist(!has(header + "void f() { numb| }", "numbers"))
  })

  it("completes block parameters and loop variables only inside", () => {
    let doc = "void f() {\n  [xs enumerateObjectsUsingBlock:^(id obj, NSUInteger idx, BOOL *stop) {\n    ob|\n  }];\n}"
    ist(has(doc, "obj"))
    ist(!has("void f() {\n  [xs enumerateObjectsUsingBlock:^(id obj, NSUInteger idx, BOOL *stop) {}];\n  ob|\n}", "obj"))
    ist(has("void f() {\n  for (NSString *line in lines) {\n    li|\n  }\n}", "line"))
  })

  it("offers nothing inside strings and comments", () => {
    ist(get("void f() { s = @\"ret|\"; }").labels.length, 0)
    ist(get("// ret|").labels.length, 0)
  })
})
