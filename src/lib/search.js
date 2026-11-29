import { LIST_COLUMNS, withCurrentKeywords } from './recipes.js'
import { matchRecipes } from './search-match.js'
import { supabase } from './supabase.js'

// Pages only call toSearchWords() and searchRecipes() from this file, so how
// search works can change later (for example, moving it into the database)
// without touching any page.
//
// How it works today:
//   - The matching rules are in search-match.js (every word must match the
//     start of a recipe keyword, so "chick" finds "chicken").
//   - The browser does the matching. It loads every recipe's ingredient
//     lines and keyword list (small, even for hundreds of recipes) and checks
//     each one. The database's security rules still mean you only ever get
//     your own recipes.
//   - Keywords are rebuilt from the ingredient lines with the current rules
//     before matching (withCurrentKeywords in recipes.js), so a recipe saved
//     before a keyword fix is still found.

export { toSearchWords } from './search-match.js'

// The signed-in user's recipes that contain every search word, newest
// first, in the same shape as listRecipes(). Throws an Error whose message
// can be shown to the user.
export async function searchRecipes(words) {
  const { data, error } = await supabase
    .from('recipes')
    .select(`${LIST_COLUMNS}, ingredients, keywords`)
    .order('created_at', { ascending: false })

  if (error) throw new Error('The search could not be run. Please try again.')

  return matchRecipes(withCurrentKeywords(data), words).map(
    ({ ingredients: _ingredients, keywords: _keywords, ...recipe }) => recipe,
  )
}
