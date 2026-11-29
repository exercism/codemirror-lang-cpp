import {Completion} from "@codemirror/autocomplete"

function words(str: string, type: string): Completion[] {
  return str.split(/\s+/).filter(w => w).map(label => ({label, type}))
}

// Keywords and the fundamental types of C99, plus the names from
// <stdbool.h> and <stddef.h> that read like keywords.
const cKeywordNames = `
  auto break case const continue default do else enum extern for goto if inline
  register restrict return sizeof static struct switch typedef union volatile while
  _Bool _Complex _Static_assert _Noreturn _Alignas _Alignof _Atomic _Thread_local`
const cTypeNames = `char double float int long short signed unsigned void bool`
const cConstantNames = `true false NULL`

const cppKeywordNames = `
  auto break case const continue default do else enum extern for goto if inline
  register return sizeof static struct switch typedef union volatile while alignas alignof and and_eq bitand bitor catch class compl concept consteval
  constexpr constinit const_cast co_await co_return co_yield decltype delete
  dynamic_cast explicit export friend mutable namespace new noexcept not not_eq
  operator or or_eq private protected public reinterpret_cast requires
  static_assert static_cast template this thread_local throw try typeid typename
  using virtual xor xor_eq override final`
const cppTypeNames = `bool char char8_t char16_t char32_t double float int long short
  signed unsigned void wchar_t`
const cppConstantNames = `true false nullptr`

/// Keywords, fundamental types and constants for C.
export const cKeywords: readonly Completion[] = [
  ...words(cKeywordNames, "keyword"),
  ...words(cTypeNames, "type"),
  ...words(cConstantNames, "constant")
]

/// Keywords, fundamental types and constants for C++.
export const cppKeywords: readonly Completion[] = [
  ...words(cppKeywordNames, "keyword"),
  ...words(cppTypeNames, "type"),
  ...words(cppConstantNames, "constant")
]

// The C standard library, grouped by header.
const cLibraryFunctions = `
  printf fprintf sprintf snprintf vprintf vfprintf vsprintf vsnprintf scanf fscanf
  sscanf puts fputs putchar fputc putc getchar fgetc getc fgets ungetc fopen fclose
  fread fwrite fflush fseek ftell rewind feof ferror perror remove rename
  malloc calloc realloc free abs labs llabs div ldiv atoi atol atoll atof strtol
  strtoll strtoul strtoull strtod strtof rand srand qsort bsearch exit abort atexit
  getenv system
  strlen strcpy strncpy strcat strncat strcmp strncmp strchr strrchr strstr strspn
  strcspn strpbrk strtok strdup strndup strerror memcpy memmove memset memcmp memchr
  isalnum isalpha isblank iscntrl isdigit isgraph islower isprint ispunct isspace
  isupper isxdigit tolower toupper
  sqrt pow fabs floor ceil round trunc fmod exp log log2 log10 sin cos tan asin
  acos atan atan2 hypot fmin fmax lround llround cbrt
  assert time clock difftime mktime localtime gmtime strftime
  va_start va_arg va_end va_copy`
const cLibraryTypes = `
  size_t ptrdiff_t FILE int8_t int16_t int32_t int64_t uint8_t uint16_t uint32_t
  uint64_t intptr_t uintptr_t intmax_t uintmax_t time_t clock_t va_list div_t`
const cLibraryConstants = `
  EOF stdin stdout stderr EXIT_SUCCESS EXIT_FAILURE RAND_MAX INT_MAX INT_MIN UINT_MAX
  LONG_MAX LONG_MIN ULONG_MAX LLONG_MAX LLONG_MIN ULLONG_MAX CHAR_BIT CHAR_MAX
  CHAR_MIN SIZE_MAX INT8_MAX INT16_MAX INT32_MAX INT64_MAX UINT8_MAX UINT16_MAX
  UINT32_MAX UINT64_MAX INT32_MIN INT64_MIN M_PI errno`

/// Names from the C standard library.
export const cLibrary: readonly Completion[] = [
  ...words(cLibraryFunctions, "function"),
  ...words(cLibraryTypes, "type"),
  ...words(cLibraryConstants, "constant")
]

// Members of namespace std that common exercises use most.
const stdTypes = `
  string string_view wstring vector array deque list forward_list map multimap set
  multiset unordered_map unordered_set unordered_multimap unordered_multiset stack
  queue priority_queue pair tuple optional variant any function unique_ptr
  shared_ptr weak_ptr size_t ptrdiff_t int8_t int16_t int32_t int64_t uint8_t
  uint16_t uint32_t uint64_t istream ostream iostream stringstream istringstream
  ostringstream ifstream ofstream exception runtime_error logic_error
  invalid_argument out_of_range domain_error length_error range_error
  overflow_error underflow_error bad_alloc initializer_list numeric_limits
  iterator reverse_iterator back_insert_iterator bitset complex regex smatch
  mt19937 random_device uniform_int_distribution uniform_real_distribution
  mutex lock_guard thread`
const stdFunctions = `
  sort stable_sort partial_sort nth_element reverse rotate shuffle unique remove
  remove_if replace replace_if fill fill_n copy copy_if copy_n move swap transform
  for_each find find_if find_if_not count count_if all_of any_of none_of equal
  mismatch search min max minmax min_element max_element minmax_element clamp
  lower_bound upper_bound binary_search equal_range merge includes set_union
  set_intersection set_difference next_permutation prev_permutation iota
  accumulate reduce inner_product partial_sum adjacent_difference gcd lcm abs
  pow sqrt floor ceil round trunc fmod log log2 log10 exp sin cos tan atan2 hypot
  to_string to_chars from_chars stoi stol stoll stoul stoull stof stod getline
  make_pair make_tuple make_unique make_shared make_optional tie get begin end
  rbegin rend cbegin cend size empty distance next prev advance back_inserter
  inserter isalpha isdigit isalnum isspace isupper islower ispunct toupper
  tolower exchange forward as_const ref cref hash`
const stdObjects = `cout cin cerr clog endl npos ios`
const stdNamespaces = `chrono ranges views literals filesystem this_thread`

/// The fixed-width integer types and `size_t`, which C++ code often
/// uses without `std::`.
export const cppGlobalTypes: readonly Completion[] = words(cLibraryTypes, "type")
  .filter(c => /_t$/.test(c.label))

/// Names in namespace `std`, offered after `std::`, and on their own
/// when the file has `using namespace std;`.
export const stdNames: readonly Completion[] = [
  ...words(stdTypes, "class"),
  ...words(stdFunctions, "function"),
  ...words(stdObjects, "variable"),
  ...words(stdNamespaces, "namespace")
]

const cHeaderNames = `
  assert.h complex.h ctype.h errno.h fenv.h float.h inttypes.h iso646.h limits.h
  locale.h math.h setjmp.h signal.h stdarg.h stdbool.h stddef.h stdint.h stdio.h
  stdlib.h string.h tgmath.h time.h wchar.h wctype.h`
const cppHeaderNames = `
  algorithm any array atomic bitset cassert cctype cerrno cfloat charconv chrono
  climits clocale cmath complex concepts condition_variable cstddef cstdint cstdio
  cstdlib cstring ctime deque exception execution filesystem format forward_list
  fstream functional future initializer_list iomanip ios iosfwd iostream istream
  iterator limits list map memory mutex numeric optional ostream queue random
  ranges ratio regex set span sstream stack stdexcept string string_view thread
  tuple type_traits typeinfo unordered_map unordered_set utility valarray variant
  vector`

/// Header names offered inside `#include <...>` in C.
export const cHeaders: readonly Completion[] = words(cHeaderNames, "namespace")

/// Header names offered inside `#include <...>` in C++.
export const cppHeaders: readonly Completion[] = words(cppHeaderNames, "namespace")

// Objective-C adds these to C's keywords and types.
const objcKeywordNames = `self super in typeof nullable nonnull __block __weak __strong
  __kindof __unsafe_unretained`
const objcTypeNames = `id instancetype BOOL SEL Class IMP NSInteger NSUInteger CGFloat
  NSRange NSComparisonResult NSTimeInterval unichar`
const objcConstantNames = `nil Nil YES NO NSNotFound NSOrderedAscending NSOrderedSame
  NSOrderedDescending`

/// Keywords, types and constants for Objective-C, including C's.
export const objcKeywords: readonly Completion[] = [
  ...cKeywords,
  ...words(objcKeywordNames, "keyword"),
  ...words(objcTypeNames, "type"),
  ...words(objcConstantNames, "constant")
]

// The Foundation classes and functions that Exercism solutions use most.
const foundationClasses = `
  NSObject NSString NSMutableString NSArray NSMutableArray NSDictionary
  NSMutableDictionary NSSet NSMutableSet NSCountedSet NSOrderedSet NSNumber NSValue
  NSNull NSData NSDate NSDateComponents NSDateFormatter NSCalendar NSTimeZone
  NSLocale NSCharacterSet NSMutableCharacterSet NSScanner NSRegularExpression
  NSTextCheckingResult NSPredicate NSSortDescriptor NSIndexSet NSMutableIndexSet
  NSError NSException NSEnumerator NSNumberFormatter NSDecimalNumber
  NSAttributedString NSProcessInfo NSBundle NSFileManager NSURL NSUUID`
const foundationFunctions = `
  NSLog NSMakeRange NSMaxRange NSLocationInRange NSStringFromClass
  NSStringFromSelector NSSelectorFromString NSClassFromString NSStringFromRange
  NSEqualRanges NSUnionRange NSIntersectionRange`
const foundationConstants = `
  NSIntegerMax NSIntegerMin NSUIntegerMax NSCaseInsensitiveSearch NSLiteralSearch
  NSBackwardsSearch NSAnchoredSearch NSNumericSearch NSUTF8StringEncoding
  NSRegularExpressionCaseInsensitive NSCalendarUnitYear NSCalendarUnitMonth
  NSCalendarUnitDay NSCalendarUnitWeekday NSCalendarUnitHour NSCalendarUnitMinute
  NSCalendarUnitSecond NSCalendarIdentifierGregorian`

/// The common classes, functions and constants of Foundation.
export const foundationNames: readonly Completion[] = [
  ...words(foundationClasses, "class"),
  ...words(foundationFunctions, "function"),
  ...words(foundationConstants, "constant")
]

// The Foundation methods that Exercism solutions send most. A selector
// with arguments keeps its colons, and completing it inserts the first
// part with its colon.
const foundationSelectorNames = `
  alloc init new copy mutableCopy description class isKindOfClass: isMemberOfClass:
  respondsToSelector: isEqual: hash
  length characterAtIndex: substringFromIndex: substringToIndex: substringWithRange:
  stringByAppendingString: stringByAppendingFormat: stringWithFormat: stringWithString:
  initWithFormat: initWithString: stringByReplacingOccurrencesOfString:withString:
  stringByTrimmingCharactersInSet: componentsSeparatedByString:
  componentsSeparatedByCharactersInSet: componentsJoinedByString: rangeOfString:
  rangeOfCharacterFromSet: hasPrefix: hasSuffix: containsString: isEqualToString:
  compare: caseInsensitiveCompare: uppercaseString lowercaseString capitalizedString
  intValue integerValue doubleValue floatValue boolValue longLongValue
  unsignedIntegerValue stringValue appendString: appendFormat: insertString:atIndex:
  deleteCharactersInRange: reverseObjectEnumerator
  count objectAtIndex: firstObject lastObject containsObject: indexOfObject:
  arrayWithObjects: arrayWithArray: arrayWithCapacity: array addObject:
  addObjectsFromArray: insertObject:atIndex: removeObject: removeObjectAtIndex:
  removeLastObject removeAllObjects replaceObjectAtIndex:withObject:
  exchangeObjectAtIndex:withObjectAtIndex: sortedArrayUsingSelector:
  sortedArrayUsingComparator: sortUsingComparator: sortUsingSelector:
  filteredArrayUsingPredicate: enumerateObjectsUsingBlock: arrayByAddingObject:
  subarrayWithRange: valueForKey: valueForKeyPath:
  objectForKey: setObject:forKey: removeObjectForKey: allKeys allValues
  dictionaryWithObjects:forKeys: dictionaryWithDictionary: dictionary
  enumerateKeysAndObjectsUsingBlock: keysSortedByValueUsingSelector:
  setWithArray: setWithObjects: set member: unionSet: intersectSet: minusSet:
  countForObject: allObjects
  numberWithInt: numberWithInteger: numberWithDouble: numberWithBool:
  numberWithUnsignedInteger: numberWithLongLong:
  characterIsMember: letterCharacterSet decimalDigitCharacterSet
  whitespaceCharacterSet whitespaceAndNewlineCharacterSet punctuationCharacterSet
  alphanumericCharacterSet uppercaseLetterCharacterSet lowercaseLetterCharacterSet
  characterSetWithCharactersInString: invertedSet
  regularExpressionWithPattern:options:error: matchesInString:options:range:
  numberOfMatchesInString:options:range: firstMatchInString:options:range:
  stringByReplacingMatchesInString:options:range:withTemplate:
  predicateWithFormat: predicateWithBlock: currentCalendar components:fromDate:
  dateFromComponents: dateByAddingTimeInterval: dateWithTimeInterval:sinceDate:
  timeIntervalSinceDate: dateFromString: stringFromDate: setDateFormat:
  raise:format: exceptionWithName:reason:userInfo:`

/// Common Foundation selectors, offered after the receiver of a message.
export const foundationSelectors: readonly Completion[] = words(foundationSelectorNames, "method")

// The `@` directives and literals.
const objcDirectiveNames = `
  @interface @implementation @end @protocol @class @property @synthesize @dynamic
  @optional @required @private @protected @public @package @import @selector
  @encode @try @catch @finally @throw @autoreleasepool @synchronized @YES @NO`

/// The Objective-C `@` directives.
export const objcDirectives: readonly Completion[] = words(objcDirectiveNames, "keyword")

const objcHeaderNames = `Foundation/Foundation.h`

/// Header names offered inside `#import <...>` and `#include <...>` in
/// Objective-C.
export const objcHeaders: readonly Completion[] = [
  ...words(objcHeaderNames, "namespace"),
  ...cHeaders
]
