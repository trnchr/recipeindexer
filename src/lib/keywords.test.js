// Tests for turning ingredient lines into search keywords. Run with: npm test
// Uses Node's built-in test runner (no extra packages).
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { makeKeywords, normalizeWord, sameKeywords } from './keywords.js'

describe('normalizeWord', () => {
  test('lowercases', () => {
    assert.equal(normalizeWord('Chicken'), 'chicken')
  })

  test('makes simple plurals singular', () => {
    assert.equal(normalizeWord('thighs'), 'thigh')
    assert.equal(normalizeWord('Eggs'), 'egg')
    assert.equal(normalizeWord('berries'), 'berry')
    assert.equal(normalizeWord('tomatoes'), 'tomato')
    assert.equal(normalizeWord('peaches'), 'peach')
    assert.equal(normalizeWord('boxes'), 'box')
  })

  test('handles plurals the simple rules would get wrong', () => {
    assert.equal(normalizeWord('leaves'), 'leaf')
    assert.equal(normalizeWord('cookies'), 'cookie')
    assert.equal(normalizeWord('molasses'), 'molasses')
    assert.equal(normalizeWord('hummus'), 'hummus')
  })

  test('leaves words that only look plural alone', () => {
    assert.equal(normalizeWord('asparagus'), 'asparagus')
    assert.equal(normalizeWord('swiss'), 'swiss')
    assert.equal(normalizeWord('peas'), 'pea')
  })

  test('removes accents, so searches typed without them still match', () => {
    assert.equal(normalizeWord('Jalapeño'), 'jalapeno')
    assert.equal(normalizeWord('crème'), 'creme')
  })
})

describe('makeKeywords', () => {
  test('drops amounts, units and describing words', () => {
    assert.deepEqual(makeKeywords(['2 lbs boneless chicken thighs']), ['chicken', 'thigh'])
    assert.deepEqual(makeKeywords(['1 tsp ground cumin']), ['cumin'])
    assert.deepEqual(makeKeywords(['1/2 cup olive oil']), ['olive', 'oil'])
    assert.deepEqual(makeKeywords(['1 c sugar']), ['sugar'])
  })

  test('drops filler like "and" and "to taste"', () => {
    assert.deepEqual(makeKeywords(['Salt and pepper to taste']), ['salt', 'pepper'])
  })

  test('ignores the preparation after a comma', () => {
    assert.deepEqual(makeKeywords(['1 onion, finely chopped']), ['onion'])
    assert.deepEqual(makeKeywords(['1 lb chicken breast, cut into 1-inch pieces']), ['chicken', 'breast'])
    assert.deepEqual(makeKeywords(['Kosher salt; to taste']), ['kosher', 'salt'])
  })

  test('keeps every ingredient in a list', () => {
    assert.deepEqual(makeKeywords(['salt, pepper, and garlic powder']), ['salt', 'pepper', 'garlic', 'powder'])
    assert.deepEqual(makeKeywords(['Salt, pepper']), ['salt', 'pepper'])
    assert.deepEqual(makeKeywords(['1 tbsp butter, or olive oil']), ['butter', 'olive', 'oil'])
    assert.deepEqual(makeKeywords(['Kosher salt, freshly ground black pepper']), ['kosher', 'salt', 'black', 'pepper'])
    assert.deepEqual(makeKeywords(['salt, dried oregano, smoked paprika']), ['salt', 'oregano', 'paprika'])
    assert.deepEqual(makeKeywords(['salt, red pepper flakes']), ['salt', 'red', 'pepper', 'flake'])
  })

  test('ignores notes after a comma, even ones that name an ingredient', () => {
    assert.deepEqual(makeKeywords(['1 lemon, juiced']), ['lemon'])
    assert.deepEqual(makeKeywords(['1 onion, cut into wedges']), ['onion'])
    assert.deepEqual(makeKeywords(['2 cups flour, plus more for dusting']), ['flour'])
    assert.deepEqual(makeKeywords(['1 cup rice, cooked in chicken broth']), ['rice'])
    assert.deepEqual(makeKeywords(['1 cup broth, preferably homemade']), ['broth'])
    assert.deepEqual(makeKeywords(['1 lb chicken, patted dry']), ['chicken'])
    assert.deepEqual(makeKeywords(['1 lb shrimp, peeled and deveined']), ['shrimp'])
    assert.deepEqual(makeKeywords(['2 carrots, thinly sliced on the diagonal']), ['carrot'])
    assert.deepEqual(makeKeywords(['1 cup milk, warmed to 110°F']), ['milk'])
    assert.deepEqual(makeKeywords(['1 can chickpeas, drained and rinsed, or 2 cups cooked']), ['chickpea'])
  })

  test('ignores everything after the first note', () => {
    assert.deepEqual(makeKeywords(['1 onion, halved, garlic']), ['onion'])
  })

  test('handles bone-in and skin-on', () => {
    assert.deepEqual(makeKeywords(['2 lbs bone-in, skin-on chicken thighs']), ['chicken', 'thigh'])
    assert.deepEqual(makeKeywords(['4 chicken thighs, bone-in, skin-on']), ['chicken', 'thigh'])
    assert.deepEqual(makeKeywords(['4 cups bone broth']), ['bone', 'broth'])
  })

  test('finds the ingredient when a comma comes before it', () => {
    assert.deepEqual(makeKeywords(['2 lbs boneless, skinless chicken thighs']), ['chicken', 'thigh'])
    assert.deepEqual(makeKeywords(['1 large, ripe avocado, diced']), ['avocado'])
  })

  test('ignores anything in parentheses or brackets', () => {
    assert.deepEqual(makeKeywords(['2 cups rice (about 400 g)']), ['rice'])
    assert.deepEqual(makeKeywords(['1 (14 oz) can diced tomatoes, drained']), ['tomato'])
    assert.deepEqual(makeKeywords(['1 cup broth [or water]']), ['broth'])
  })

  test('copes with doubled, nested, unclosed and stray brackets', () => {
    assert.deepEqual(makeKeywords(['1 can ((4 oz)) green chiles']), ['green', 'chile'])
    assert.deepEqual(makeKeywords(['1 cup milk (whole (not skim))']), ['milk'])
    assert.deepEqual(makeKeywords(['2 cups flour (sifted']), ['flour'])
    assert.deepEqual(makeKeywords(['3 eggs) beaten']), ['egg'])
  })

  test('ignores fractions written as one character', () => {
    assert.deepEqual(makeKeywords(['1½ cups sugar', '⅔ cup butter']), ['sugar', 'butter'])
  })

  test('handles hyphens, apostrophes and accents', () => {
    assert.deepEqual(makeKeywords(['2 tbsp extra-virgin olive oil']), ['olive', 'oil'])
    assert.deepEqual(makeKeywords(["1 cup confectioners' sugar"]), ['confectioner', 'sugar'])
    assert.deepEqual(makeKeywords(["2 tsp baker's yeast"]), ['baker', 'yeast'])
    assert.deepEqual(makeKeywords(['2 jalapeños, seeded']), ['jalapeno'])
  })

  test('drops units written in different ways', () => {
    assert.deepEqual(makeKeywords(['2 Tbsp. honey', '3 tablespoons soy sauce', '400g pasta']), [
      'honey',
      'soy',
      'sauce',
      'pasta',
    ])
    assert.deepEqual(makeKeywords(['1 envelope dry yeast']), ['dry', 'yeast'])
    assert.deepEqual(makeKeywords(['1 store-bought pie crust']), ['pie', 'crust'])
  })

  test('skips section headings', () => {
    assert.deepEqual(makeKeywords(['For the sauce:', '3 tbsp soy sauce']), ['soy', 'sauce'])
    assert.deepEqual(makeKeywords(['**For the topping:**', '1 cup oats']), ['oat'])
  })

  test('lists each keyword once across all lines', () => {
    assert.deepEqual(makeKeywords(['1 chicken breast', '2 chicken thighs']), ['chicken', 'breast', 'thigh'])
  })

  test('returns nothing for blank or number-only lines', () => {
    assert.deepEqual(makeKeywords(['', '   ', '2 1/2', ', ,', '()']), [])
  })

  test('returns nothing instead of failing on missing or odd input', () => {
    assert.deepEqual(makeKeywords(undefined), [])
    assert.deepEqual(makeKeywords(null), [])
    assert.deepEqual(makeKeywords([null, 42, '1 cup rice']), ['rice'])
  })
})

describe('sameKeywords', () => {
  test('is true only for the same words in the same order', () => {
    assert.equal(sameKeywords(['chicken', 'thigh'], ['chicken', 'thigh']), true)
    assert.equal(sameKeywords(['chicken'], ['chicken', 'thigh']), false)
    assert.equal(sameKeywords(['thigh', 'chicken'], ['chicken', 'thigh']), false)
    assert.equal(sameKeywords(null, []), false)
  })
})
