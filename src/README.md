<!-- NOTE: README.md is generated from src/README.md -->

# @exercism/codemirror-lang-cpp

This is Exercism's fork of
[@codemirror/lang-cpp](https://code.haverbeke.berlin/codemirror/lang-cpp).
It powers the C, C++ and Objective-C editors on [exercism.org](https://exercism.org).
Our changes live on the `exercism` branch. The `main` branch follows upstream.

The fork adds autocomplete to the upstream package. Use `cpp()` for C++
and `c()` for C. Both use the same parser, `@exercism/lezer-cpp`, and offer different names.

- `cpp()` offers C++ keywords, fundamental types and literals, the
  fixed-width integer types, and snippets for `main`, functions, `if`,
  the loops (including range `for`), `switch`, classes, structs,
  `enum class`, namespaces, `try`/`catch`, lambdas, templates,
  `#include`, `#define`, include guards and `#pragma once`. After
  `std::` it offers the common members of the standard library. If the
  file says `using namespace std;`, it offers them without the prefix
  too.
- `c()` offers C99 keywords and types, `bool`, `true`, `false` and
  `NULL`, the common functions, types and macros of the C standard
  library, and snippets for `main`, functions, `if`, the loops,
  `switch`, structs, `typedef struct`, enums, `#include`, `#define`
  and include guards.
- Inside `#include <...>`, both offer the standard header names.
- Both offer the names declared in the file that are in scope at the
  cursor: functions, structs, classes, unions, enums and their
  enumerators, typedefs and `using` aliases, template parameters,
  fields (inside the class), namespaces, macros, parameters, and local,
  loop and catch variables. A local variable is offered only after its
  declaration.

`objc()` gives Objective-C support. It uses the parser's `objc`
dialect, which adds classes, protocols, methods, properties, message
sends, `@` literals and blocks to C.

- It offers C's keywords and library, Objective-C's keywords and types
  (`self`, `nil`, `YES`, `id`, `instancetype`, `BOOL`, `NSInteger` and
  others), and the common Foundation classes, functions and constants.
- When the word starts with `@`, it offers the `@` directives, with
  snippets for `@interface`, `@implementation`, `@protocol`,
  `@property`, `@try`/`@catch`, `@autoreleasepool`, `@selector` and the
  array and dictionary literals.
- Its other snippets cover C's constructs, `#import`, `for ... in`,
  instance and class methods, `init`, `NS_ENUM` and blocks.
- Where a message names its method, as in `[list add|`, it offers the
  common Foundation selectors and the selectors of the methods declared
  in the file. Completing `setObject:forKey:` inserts `setObject:`.
- It offers the names declared in the file where they are in scope:
  classes, protocols, `NS_ENUM` types and their values, properties and
  their `_name` instance variables, instance variables, C functions and
  variables, and the parameters of methods, blocks and functions, and
  `for ... in` loop variables.
- Inside `#import <...>`, it offers `Foundation/Foundation.h` and the C
  headers.

Completion stays quiet in strings and comments, and after `.`, `->`
or `::` (apart from `std::`).

To use it, install it from npm:

```
npm install @exercism/codemirror-lang-cpp
```

To build and test it from a checkout, run `npm install` and then `npm test`. The install builds the package.

The upstream README follows.

## @codemirror/lang-cpp [![NPM version](https://img.shields.io/npm/v/@codemirror/lang-cpp.svg)](https://www.npmjs.org/package/@codemirror/lang-cpp)

[ [**WEBSITE**](https://codemirror.net/) | [**ISSUES**](https://code.haverbeke.berlin/codemirror/dev/issues) | [**FORUM**](https://discuss.codemirror.net/c/next/) | [**CHANGELOG**](https://code.haverbeke.berlin/codemirror/lang-cpp/src/branch/main/CHANGELOG.md) ]

This package implements C++ language support for the
[CodeMirror](https://codemirror.net/) code editor.

The [project page](https://codemirror.net/) has more information, a
number of [examples](https://codemirror.net/examples/) and the
[documentation](https://codemirror.net/docs/).

This code is released under an
[MIT license](https://code.haverbeke.berlin/codemirror/lang-cpp/tree/main/LICENSE).

We aim to be an inclusive, welcoming community. To make that explicit,
we have a [code of
conduct](http://contributor-covenant.org/version/1/1/0/) that applies
to communication around the project.

### Usage

```javascript
import {EditorView, basicSetup} from "codemirror"
import {cpp} from "@exercism/codemirror-lang-cpp"

const view = new EditorView({
  parent: document.body,
  doc: `for (int i = 0; i < 1024; i++)\n  cout << elt[i] << "\\n";`,
  extensions: [basicSetup, cpp()]
})
```

### API Reference

@cpp

@c

@objc

@cppLanguage

@objcLanguage

@cppSnippets

@cSnippets

@localCompletionSource
