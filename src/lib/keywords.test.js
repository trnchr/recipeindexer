// Tests for turning ingredient lines into search keywords. Run with: npm test
// Uses Node's built-in test runner (no extra packages).
import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import { makeKeywords, normalizeWord } from './keywords.js'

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

  test('ignores anything after the first comma', () => {
    assert.deepEqual(makeKeywords(['1 onion, finely chopped']), ['onion'])
  })

  test('ignores anything in parentheses', () => {
    assert.deepEqual(makeKeywords(['2 cups rice (about 400 g)']), ['rice'])
  })

  test('skips section headings', () => {
    assert.deepEqual(makeKeywords(['For the sauce:', '3 tbsp soy sauce']), ['soy', 'sauce'])
  })

  test('lists each keyword once across all lines', () => {
    assert.deepEqual(makeKeywords(['1 chicken breast', '2 chicken thighs']), ['chicken', 'breast', 'thigh'])
  })

  test('returns nothing for blank or number-only lines', () => {
    assert.deepEqual(makeKeywords(['', '   ', '2 1/2']), [])
  })
})
