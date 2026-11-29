// Tests for ingredient search matching. Run with: npm test
// Uses Node's built-in test runner (no extra packages). These test the
// matching rules only, with made-up recipes; they never connect to the
// database.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { matchRecipes, toSearchWords } from './search-match.js'

const RECIPES = [
  { title: 'Cumin chicken thighs', keywords: ['chicken', 'thigh', 'cumin'] },
  { title: 'Chicken and rice', keywords: ['chicken', 'rice'] },
  { title: 'Chickpea curry', keywords: ['chickpea', 'cumin'] },
  { title: 'Berry yogurt bowl', keywords: ['berry', 'yogurt'] },
  { title: 'Pepper steak', keywords: ['black', 'peppercorn', 'steak'] },
]

// The titles of the recipes a search finds, in order.
function titlesFor(words) {
  return matchRecipes(RECIPES, words).map((recipe) => recipe.title)
}

describe('toSearchWords', () => {
  test('splits typed text into lowercase words', () => {
    assert.deepEqual(toSearchWords('Chicken thigh, cumin'), ['chicken', 'thigh', 'cumin'])
  })

  test('removes repeats', () => {
    assert.deepEqual(toSearchWords('chicken CHICKEN'), ['chicken'])
  })

  test('returns nothing for numbers and symbols only', () => {
    assert.deepEqual(toSearchWords('123, !!'), [])
    assert.deepEqual(toSearchWords(''), [])
  })
})

describe('matchRecipes', () => {
  test('a recipe must have every searched word', () => {
    assert.deepEqual(titlesFor(['chicken', 'cumin']), ['Cumin chicken thighs'])
  })

  test('one word finds every recipe that has it', () => {
    assert.deepEqual(titlesFor(['cumin']), ['Cumin chicken thighs', 'Chickpea curry'])
  })

  test('a word matches the start of a keyword', () => {
    assert.deepEqual(titlesFor(['chick']), ['Cumin chicken thighs', 'Chicken and rice', 'Chickpea curry'])
    assert.deepEqual(titlesFor(['pepper']), ['Pepper steak'])
  })

  test('plural searches find singular keywords', () => {
    assert.deepEqual(titlesFor(['thighs']), ['Cumin chicken thighs'])
    assert.deepEqual(titlesFor(['berries']), ['Berry yogurt bowl'])
  })

  test('a half-typed "-ies" word still matches', () => {
    assert.deepEqual(titlesFor(['berri']), ['Berry yogurt bowl'])
  })

  test('finds nothing when no recipe has the word', () => {
    assert.deepEqual(titlesFor(['beef']), [])
    assert.deepEqual(titlesFor(['chicken', 'beef']), [])
  })

  test('a word must not match the middle of a keyword', () => {
    assert.deepEqual(titlesFor(['corn']), [])
  })

  test('an empty search matches every recipe', () => {
    assert.equal(titlesFor([]).length, RECIPES.length)
  })

  test('a recipe with no keywords never matches a word', () => {
    assert.deepEqual(matchRecipes([{ title: 'Empty', keywords: [] }], ['chicken']), [])
  })
})
