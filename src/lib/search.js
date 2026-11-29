import { LIST_COLUMNS } from './recipes.js'
import { matchRecipes } from './search-match.js'
import { supabase } from './supabase.js'

// Pages only call toSearchWords() and searchRecipes() from this file, so how
// search works can change later (for example, moving it into the database)
// without touching any page.
//
// How it works today:
//   - The matching rules are in search-match.js (every word must match the
//     start of a recipe keyword, so "chick" finds "chicken").
//   - The browser does the matching. It loads every recipe's keyword list
//     (small, even for hundreds of recipes) and checks each one. The
//     database's security rules still mean you only ever get your own
//     recipes.

export { toSearchWords } from './search-match.js'

// The signed-in user's recipes that contain every search word, newest
// first, in the same shape as listRecipes(). Throws an Error whose message
// can be shown to the user.
export async function searchRecipes(words) {
  const { data, error } = await supabase
    .from('recipes')
    .select(`${LIST_COLUMNS}, keywords`)
    .order('created_at', { ascending: false })

  if (error) throw new Error('The search could not be run. Please try again.')

  return matchRecipes(data, words).map(({ keywords: _keywords, ...recipe }) => recipe)
}
