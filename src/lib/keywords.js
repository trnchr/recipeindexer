// Turns ingredient lines into search keywords, using simple rules (no AI).
//
//   "2 lbs boneless chicken thighs"  ->  ["chicken", "thigh"]
//   "1 tsp ground cumin"             ->  ["cumin"]
//   "Salt and pepper to taste"       ->  ["salt", "pepper"]
//
// The rules:
//   1. Skip section headings like "For the sauce:".
//   2. Ignore anything in (parentheses) or [brackets], even when they're
//      doubled up "((4 oz))" or never closed "(sifted".
//   3. Split the line at its commas. A comma can start a list of more
//      ingredients or a note about the one before it:
//        "salt, pepper, and garlic powder" -> salt, pepper, garlic, powder
//        "1 lemon, juiced"                 -> lemon
//      Keep the first part that names an ingredient, then each later part
//      until one looks like a note (see looksLikeNote below). Everything from
//      that note on is ignored. Parts before the first ingredient are skipped:
//        "2 lbs boneless, skinless chicken thighs" -> chicken, thigh
//   4. Drop numbers, amounts, and units ("2", "1/2", "½", "lbs", "cups").
//   5. Drop describing and filler words ("boneless", "chopped", "to taste").
//   6. Lowercase everything, remove accents ("jalapeño" -> "jalapeno"), and
//      make simple plurals singular ("thighs" -> "thigh").
//
// Search will run the words you type through normalizeWord() too, so
// "Thighs" in a search box matches "thigh" in a recipe.

// Measurements and containers: an amount, not an ingredient.
const UNITS = new Set([
  'tsp', 'teaspoon', 'tbsp', 'tbs', 'tablespoon', 'cup', 'c', 'oz', 'ounce',
  'fl', 'lb', 'lbs', 'pound', 'g', 'gram', 'kg', 'kilogram', 'mg', 'ml',
  'milliliter', 'l', 'liter', 'litre', 'quart', 'qt', 'pint', 'pt', 'gallon',
  'pinch', 'dash', 'splash', 'handful', 'can', 'jar', 'bottle', 'package',
  'pkg', 'packet', 'bag', 'box', 'container', 'carton', 'stick', 'slice',
  'piece', 'bunch', 'sprig', 'head', 'inch', 'cm', 'x', 'gal', 'envelope',
  'sachet', 'tin', 'sheet', 'drop', 'scoop', 'doz',
])

// Words that describe an ingredient or fill out the sentence.
const FILLER = new Set([
  // little words
  'a', 'an', 'the', 'and', 'or', 'of', 'for', 'to', 'with', 'into', 'in',
  'on', 'at', 'as', 'about', 'plus', 'more', 'some', 'few', 'each', 'per',
  // sizes and amounts in words
  'large', 'medium', 'small', 'big', 'whole', 'half', 'heaping', 'level',
  'scant', 'generous', 'extra', 'one', 'two', 'three', 'four', 'five', 'six',
  'dozen',
  // preparation
  'boneless', 'skinless', 'chopped', 'minced', 'diced', 'sliced', 'cubed',
  'grated', 'shredded', 'crushed', 'peeled', 'seeded', 'trimmed', 'halved',
  'quartered', 'julienned', 'mashed', 'beaten', 'melted', 'softened',
  'thawed', 'drained', 'rinsed', 'packed', 'sifted', 'cut', 'cube',
  'finely', 'roughly', 'coarsely', 'thinly', 'thickly', 'lightly',
  'freshly', 'fresh', 'ground', 'dried', 'frozen', 'cooked', 'uncooked',
  'raw', 'ripe', 'room', 'temperature', 'cold', 'warm', 'hot',
  'unsalted', 'virgin', 'all', 'purpose', 'store', 'bought', 'homemade',
  'toasted', 'roasted', 'smoked', 'salted', 'pickled', 'canned',
  // instructions mixed into the line
  'taste', 'optional', 'divided', 'needed', 'serving', 'garnish', 'like',
])

// Words that start a note after a comma ("1 cup flour, plus more for
// dusting"), rather than another ingredient.
const NOTE_STARTERS = new Set([
  'cut', 'plus', 'for', 'at', 'preferably', 'such', 'from', 'about', 'if',
  'see', 'to', 'divided', 'reserved', 'use', 'using', 'until', 'into', 'as',
  'like', 'note', 'optional', 'then', 'each', 'per', 'room', 'but', 'not',
  'approximately', 'roughly', 'enough', 'any', 'whatever', 'depending',
  'without', 'i', 'we', 'you', 'more', 'left', 'removed', 'kept',
])

// Words that link a preparation to something else ("cooked in chicken
// broth", "tossed with olive oil"). A part that starts with a preparation
// word and has one of these is a note, so "chicken" isn't added to rice.
const LINKING_WORDS = new Set([
  'in', 'into', 'with', 'until', 'by', 'on', 'from', 'for', 'to', 'at',
  'over', 'under', 'before', 'after', 'through',
])

// Plurals the simple rules below would get wrong.
const PLURAL_EXCEPTIONS = {
  leaves: 'leaf',
  halves: 'half',
  loaves: 'loaf',
  knives: 'knife',
  cookies: 'cookie',
  brownies: 'brownie',
  smoothies: 'smoothie',
  veggies: 'veggie',
  molasses: 'molasses',
  hummus: 'hummus',
}

// Removes accents, so "jalapeño" and "jalapeno" are the same word.
function removeAccents(text) {
  return text.normalize('NFD').replace(/\p{M}/gu, '')
}

// Lowercases a word, removes accents, and makes simple plurals singular.
export function normalizeWord(word) {
  const w = removeAccents(word).toLowerCase()
  if (PLURAL_EXCEPTIONS[w]) return PLURAL_EXCEPTIONS[w]
  if (w.length > 4 && w.endsWith('ies')) return w.slice(0, -3) + 'y' // berries -> berry
  if (w.length > 4 && w.endsWith('oes')) return w.slice(0, -2) // tomatoes -> tomato
  if (/(ch|sh|x|ss)es$/.test(w)) return w.slice(0, -2) // peaches -> peach
  if (w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w)) return w.slice(0, -1) // thighs -> thigh
  return w
}

// Removes anything in (parentheses) or [brackets]: "1 (14 oz) can tomatoes"
// becomes "1  can tomatoes". Doubled-up brackets "((4 oz))" are removed from
// the inside out. A bracket that's never closed, like "2 cups flour (sifted",
// removes the rest of the line, and any stray closing bracket is ignored.
function removeBrackets(text) {
  let result = text
  let before
  do {
    before = result
    result = result.replace(/\([^()]*\)|\[[^[\]]*\]/g, ' ')
  } while (result !== before)
  return result.replace(/[([].*$/, ' ').replace(/[)\]]/g, ' ')
}

// The ingredient words in one piece of text, in order.
function ingredientWords(text) {
  const words = text
    .replace(/['’]/g, '') // "baker's" -> "bakers"
    .match(/\p{L}+/gu) // keep only runs of letters, so numbers, "1/2" and "½" fall away
  if (!words) return []

  return words
    .map(normalizeWord)
    .filter((w) => w.length > 1 && !UNITS.has(w) && !FILLER.has(w))
}

// All the words in a piece of text, lowercased, before any are dropped.
function allWords(text) {
  return text.replace(/['’]/g, '').toLowerCase().match(/\p{L}+/gu) ?? []
}

// True if a part of a line after a comma is a note about the ingredient
// before it, not another ingredient.
//   "and garlic powder"       -> no: "and" or "or" always continues a list
//   "juiced", "thinly sliced" -> yes: no ingredient words in it
//   "plus more for dusting"   -> yes: starts with a note word
//   "patted dry"              -> yes: its first keyword, "patted", is an
//   "peeled and deveined"        "-ed"/"-ly" word ("deveined"), so it
//                                describes preparation
//   "cooked in chicken broth" -> yes: a describing word, then a linking word
//   "dried oregano"           -> no: a describing word, then an ingredient
function looksLikeNote(part) {
  const words = allWords(part)
  const first = words[0]
  if (first === 'and' || first === 'or') return false
  const keywords = ingredientWords(part)
  if (keywords.length === 0) return true
  if (NOTE_STARTERS.has(first)) return true
  if (isPrepWord(keywords[0])) return true
  if (isPrepWord(first) && words.some((w) => LINKING_WORDS.has(w))) return true
  return false
}

// True for words that usually describe preparation: longer words ending in
// "-ed" or "-ly", like "juiced", "deveined", "thinly". ("red" is too short.)
function isPrepWord(word) {
  return word.length > 4 && /(ed|ly)$/.test(word)
}

// Keywords for one ingredient line, in the order they appear.
function keywordsForLine(line) {
  if (typeof line !== 'string') return []
  const text = removeAccents(line).trim()
  if (/:[\s*_]*$/.test(text)) return [] // a heading like "For the sauce:" (or "**For the sauce:**")

  const parts = removeBrackets(text)
    .replace(/\b(bone|skin)[\s-]+(in|on|off)\b/gi, ' ') // "bone-in, skin-on chicken" -> "chicken"
    .split(/[,;]/)
    .filter((part) => allWords(part).length > 0) // skip empty parts and number-only parts like "2"

  const keywords = []
  for (const part of parts) {
    if (keywords.length === 0) {
      keywords.push(...ingredientWords(part)) // still looking for the first ingredient
    } else if (looksLikeNote(part)) {
      break // the rest of the line is a note
    } else {
      keywords.push(...ingredientWords(part))
    }
  }
  return keywords
}

// Keywords for a whole recipe: every line's keywords, with repeats removed.
export function makeKeywords(ingredientLines) {
  if (!Array.isArray(ingredientLines)) return []
  const all = ingredientLines.flatMap(keywordsForLine)
  return [...new Set(all)]
}

// True if two keyword lists are the same, in the same order.
export function sameKeywords(a, b) {
  return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((word, i) => word === b[i])
}
