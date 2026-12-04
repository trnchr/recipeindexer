// Tests for the servings adjuster. Run with: npm test
// Uses Node's built-in test runner (no extra packages). The sample text is
// made up for these tests, not copied from real recipe sites.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { amountValue, formatAmount, scaleIngredient, servingsNumber } from './scale.js'

describe('servingsNumber', () => {
  test('finds the number in the Servings text', () => {
    assert.equal(servingsNumber('4'), 4)
    assert.equal(servingsNumber('4 servings'), 4)
    assert.equal(servingsNumber('Makes 12 cookies'), 12)
  })

  test('uses the first number of a range', () => {
    assert.equal(servingsNumber('4-6'), 4)
    assert.equal(servingsNumber('4 to 6 people'), 4)
  })

  test('gives null when there is no number', () => {
    assert.equal(servingsNumber(''), null)
    assert.equal(servingsNumber(null), null)
    assert.equal(servingsNumber(undefined), null)
    assert.equal(servingsNumber('a crowd'), null)
    assert.equal(servingsNumber('0'), null)
  })
})

describe('amountValue', () => {
  test('reads whole numbers, decimals and fractions', () => {
    assert.equal(amountValue('2'), 2)
    assert.equal(amountValue('1.5'), 1.5)
    assert.equal(amountValue('1/2'), 0.5)
    assert.equal(amountValue('1 1/2'), 1.5)
    assert.equal(amountValue('½'), 0.5)
    assert.equal(amountValue('1½'), 1.5)
    assert.equal(amountValue('1 ½'), 1.5)
  })
})

describe('formatAmount', () => {
  test('shows kitchen fractions', () => {
    assert.equal(formatAmount(3), '3')
    assert.equal(formatAmount(0.5), '½')
    assert.equal(formatAmount(2.25), '2¼')
    assert.equal(formatAmount(1 / 3), '⅓')
    assert.equal(formatAmount(5 / 3), '1⅔')
    assert.equal(formatAmount(0.125), '⅛')
  })

  test('rounds near-whole numbers', () => {
    assert.equal(formatAmount((1 / 3) * 3), '1')
    assert.equal(formatAmount(2.999), '3')
  })

  test('uses up to 2 decimals when no fraction fits', () => {
    assert.equal(formatAmount(1.4), '1.4')
    assert.equal(formatAmount(1 / 16), '0.06')
  })
})

describe('scaleIngredient', () => {
  test('scales the amount at the start of the line', () => {
    assert.equal(scaleIngredient('2 cups flour', 0.5), '1 cup flour')
    assert.equal(scaleIngredient('2 lbs chicken thighs', 1.5), '3 lbs chicken thighs')
    assert.equal(scaleIngredient('3 eggs', 2), '6 eggs')
  })

  test('scales fractions and mixed numbers', () => {
    assert.equal(scaleIngredient('1½ tsp salt', 1.5), '2¼ tsp salt')
    assert.equal(scaleIngredient('1 1/2 cups milk', 2), '3 cups milk')
    assert.equal(scaleIngredient('1/2 onion', 2), '1 onion')
    assert.equal(scaleIngredient('⅔ cup sugar', 0.5), '⅓ cup sugar')
    assert.equal(scaleIngredient('1⅔ cups water', 2), '3⅓ cups water')
    assert.equal(scaleIngredient('1⁄2 cup oil', 2), '1 cup oil')
  })

  test('scales both ends of a range', () => {
    assert.equal(scaleIngredient('2-3 cloves garlic', 1.5), '3-4½ cloves garlic')
    assert.equal(scaleIngredient('1 to 2 tbsp honey', 2), '2 to 4 tbsp honey')
  })

  test('leaves amounts later in the line alone', () => {
    assert.equal(scaleIngredient('1 (14 oz) can tomatoes', 2), '2 (14 oz) can tomatoes')
  })

  test('leaves sizes alone', () => {
    assert.equal(scaleIngredient('1-inch piece ginger', 2), '1-inch piece ginger')
    assert.equal(scaleIngredient('2 inch cinnamon stick', 2), '2 inch cinnamon stick')
  })

  test('leaves lines with no amount, and headings, alone', () => {
    assert.equal(scaleIngredient('Salt to taste', 2), 'Salt to taste')
    assert.equal(scaleIngredient('For the sauce:', 2), 'For the sauce:')
    assert.equal(scaleIngredient('2 tomatoes', 1), '2 tomatoes')
  })

  test('switches the word after the amount between one and many', () => {
    assert.equal(scaleIngredient('1 cup milk', 2), '2 cups milk')
    assert.equal(scaleIngredient('4 cups stock', 0.25), '1 cup stock')
    assert.equal(scaleIngredient('1 cup rice', 0.5), '½ cup rice')
    assert.equal(scaleIngredient('½ cup sugar', 3), '1½ cups sugar')
    assert.equal(scaleIngredient('3 cloves garlic', 1 / 3), '1 clove garlic')
    assert.equal(scaleIngredient('1 pinch salt', 2), '2 pinches salt')
    assert.equal(scaleIngredient('2 bay leaves', 0.5), '1 bay leaf')
    assert.equal(scaleIngredient('2 leaves basil', 0.5), '1 leaf basil')
    assert.equal(scaleIngredient('1 potato', 2), '2 potatoes')
  })

  test('looks past a size word, "bay" or "garlic"', () => {
    assert.equal(scaleIngredient('2 large eggs', 0.5), '1 large egg')
    assert.equal(scaleIngredient('2 garlic cloves', 0.5), '1 garlic clove')
    assert.equal(scaleIngredient('1 heaping cup flour', 2), '2 heaping cups flour')
    assert.equal(scaleIngredient('1 small onion, diced', 2), '2 small onions, diced')
  })

  test('ranges take the word form of their last number', () => {
    assert.equal(scaleIngredient('2-4 cups water', 0.25), '½-1 cup water')
    assert.equal(scaleIngredient('1/2-1 cup water', 2), '1-2 cups water')
  })

  test('keeps capitals', () => {
    assert.equal(scaleIngredient('2 Cups flour', 0.5), '1 Cup flour')
    assert.equal(scaleIngredient('1 CUP FLOUR', 2), '2 CUPS FLOUR')
  })

  test('turns "lbs" into "lb" for one or less, and leaves short forms alone', () => {
    assert.equal(scaleIngredient('2 lbs chicken', 0.5), '1 lb chicken')
    assert.equal(scaleIngredient('1 lb chicken', 2), '2 lb chicken')
    assert.equal(scaleIngredient('2 tbsp butter', 0.5), '1 tbsp butter')
    assert.equal(scaleIngredient('1 oz cheese', 2), '2 oz cheese')
  })

  test('leaves words it does not know alone', () => {
        assert.equal(scaleIngredient('1 zucchini', 2), '2 zucchini')
  })

  test('does not mistake words starting with "to" for a range', () => {
    assert.equal(scaleIngredient('2 tomatoes', 2), '4 tomatoes')
  })

  test('scales the amount after a bullet and keeps the bullet', () => {
    assert.equal(
      scaleIngredient('• 8 oz (225g) dried pasta (bucatini, rigatoni, or spaghetti work well)', 1.5),
      '• 12 oz (225g) dried pasta (bucatini, rigatoni, or spaghetti work well)',
    )
    assert.equal(scaleIngredient('- 2 cups flour', 0.5), '- 1 cup flour')
    assert.equal(scaleIngredient('* 1 egg', 2), '* 2 eggs')
  })

  test('does not treat a dash stuck to a number as a bullet', () => {
    assert.equal(scaleIngredient('-5 degrees', 2), '-5 degrees')
  })
})
