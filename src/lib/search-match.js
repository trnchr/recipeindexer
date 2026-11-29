import { normalizeWord } from './keywords.js'

// The matching rules for ingredient search. Only search.js uses this file;
// pages always go through search.js. It's kept separate because it never
// talks to the database, so the tests (src/lib/search.test.js) can check
// the rules on their own.
//
// The rules:
//   - A recipe matches only if it has EVERY word you searched for.
//   - A word matches the start of a recipe keyword, so "chick" finds
//     "chicken" (and also "chickpea"), and "pepper" finds "peppercorn".
//   - Searched words get the same cleanup as saved keywords, so "Thighs"
//     finds "thigh".

// Turns typed text into search words: lowercase letters only, repeats
// removed. "Chicken thigh, cumin" -> ["chicken", "thigh", "cumin"].
export function toSearchWords(text) {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? []
  return [...new Set(words)]
}

// The ways one search word is checked: as typed, in its singular form
// ("berries" -> "berry"), and with a half-typed "-ies" ending turned back
// into "y" ("berri" -> "berry").
function formsOf(word) {
  return [...new Set([word, normalizeWord(word), word.replace(/ie?$/, 'y')])]
}

// The recipes whose keywords contain every search word, in the same order.
// Each recipe needs a `keywords` list. A search with no words matches all.
export function matchRecipes(recipes, words) {
  // Worked out once per search, not once per recipe.
  const wordForms = words.map(formsOf)
  return recipes.filter((recipe) =>
    wordForms.every((forms) =>
      recipe.keywords.some((keyword) => forms.some((form) => keyword.startsWith(form))),
    ),
  )
}
