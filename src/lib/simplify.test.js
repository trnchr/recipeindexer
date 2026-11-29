// Tests for the "Simplified" recipe view. Run with: npm test
// Uses Node's built-in test runner (no extra packages). The sample text is
// made up for these tests, not copied from real recipe sites.
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { simplifyIngredient, simplifySteps } from './simplify.js'

describe('simplifyIngredient', () => {
  test('drops notes in parentheses', () => {
    assert.equal(simplifyIngredient('2 lbs (900g) chicken thighs'), '2 lbs chicken thighs')
    assert.equal(simplifyIngredient('1 cup rice (any long-grain kind)'), '1 cup rice')
  })

  test('drops notes in double or nested parentheses', () => {
    assert.equal(simplifyIngredient('½ yellow onion ((4 oz, 113 g))'), '½ yellow onion')
    assert.equal(simplifyIngredient('1 Tbsp sugar ((to taste))'), '1 Tbsp sugar')
    assert.equal(simplifyIngredient('2 cups cooked rice ((about 1 cup (180 g) per bowl))'), '2 cups cooked rice')
  })

  test('drops preparation notes after a comma', () => {
    assert.equal(simplifyIngredient('1 onion, finely chopped'), '1 onion')
    assert.equal(simplifyIngredient('2 carrots, peeled and cut into coins'), '2 carrots')
    assert.equal(simplifyIngredient('4 tbsp butter, softened, divided'), '4 tbsp butter')
  })

  test('keeps commas that are part of the ingredient', () => {
    assert.equal(
      simplifyIngredient('2 lbs boneless, skinless chicken thighs, trimmed'),
      '2 lbs boneless, skinless chicken thighs',
    )
  })

  test('drops "plus more" and "to taste"', () => {
    assert.equal(simplifyIngredient('Kosher salt, plus more for serving'), 'Kosher salt')
    assert.equal(simplifyIngredient('2 tbsp olive oil plus more for drizzling'), '2 tbsp olive oil')
    assert.equal(simplifyIngredient('Salt and pepper to taste'), 'Salt and pepper')
  })

  test('leaves headings and plain lines alone', () => {
    assert.equal(simplifyIngredient('For the glaze:'), 'For the glaze:')
    assert.equal(simplifyIngredient('3 tbsp white miso'), '3 tbsp white miso')
  })

  test('keeps the line as written if nothing would be left', () => {
    assert.equal(simplifyIngredient('(optional garnish)'), '(optional garnish)')
  })
})

describe('simplifySteps', () => {
  test('makes every sentence its own step', () => {
    assert.deepEqual(simplifySteps(['Stir the sauce together. Coat the fish with it.', 'Bake for 10 minutes.']), [
      'Stir the sauce together.',
      'Coat the fish with it.',
      'Bake for 10 minutes.',
    ])
  })

  test('drops asides in parentheses', () => {
    assert.deepEqual(simplifySteps(['Heat the grill (gas or charcoal) to high.']), ['Heat the grill to high.'])
    assert.deepEqual(simplifySteps(['Simmer ((about 5 minutes (or less))) until soft.']), ['Simmer until soft.'])
  })

  test('drops lines with nothing to do', () => {
    assert.deepEqual(simplifySteps(['Grill until charred, about 5 minutes. Serve immediately.', 'Enjoy!']), [
      'Grill until charred, about 5 minutes.',
    ])
  })

  test('drops tip lines', () => {
    assert.deepEqual(
      simplifySteps([
        'Mix the dough. Note: it will be sticky. You can also use a stand mixer. Alternatively, knead by hand. Rest it for 1 hour.',
      ]),
      ['Mix the dough.', 'Rest it for 1 hour.'],
    )
  })

  test('does not split decimals or lowercase continuations', () => {
    assert.deepEqual(simplifySteps(['Add 1.5 cups of stock to the pan.']), ['Add 1.5 cups of stock to the pan.'])
  })

  test('handles a long step like a real imported one', () => {
    const steps = [
      'Whisk the glaze ingredients together. Brush it over the fish. Move to a covered dish. Cook right away, or for best results, chill for 30 minutes.',
      'Heat the broiler (any oven works) to high. Line a tray with foil. Broil until browned, about 5 minutes. Serve immediately.',
    ]
    assert.deepEqual(simplifySteps(steps), [
      'Whisk the glaze ingredients together.',
      'Brush it over the fish.',
      'Move to a covered dish.',
      'Cook right away, or for best results, chill for 30 minutes.',
      'Heat the broiler to high.',
      'Line a tray with foil.',
      'Broil until browned, about 5 minutes.',
    ])
  })

  test('keeps the steps as written if nothing would be left', () => {
    assert.deepEqual(simplifySteps(['Serve immediately.']), ['Serve immediately.'])
  })
})
