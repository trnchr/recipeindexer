// The servings adjuster on a recipe page: change the number of servings and
// the amounts at the start of each ingredient line change to match. Simple
// rules, no AI. The saved recipe never changes; this only changes what the
// recipe page shows.
//
//   at 4 servings        at 6 servings
//   "2 cups flour"   ->  "3 cups flour"
//   "1½ tsp salt"    ->  "2¼ tsp salt"
//   "2-3 cloves"     ->  "3-4½ cloves"
//   at 4 -> 2: "2 cups flour" -> "1 cup flour" (word forms follow the amount)
//
// A bullet before the amount is fine: "• 8 oz" -> "• 12 oz".
//
// Left alone: lines with no amount at the start ("Salt to taste"), headings
// ("For the sauce:"), amounts in the middle of a line, and sizes such as
// "1-inch piece of ginger". On purpose, by the owner's choice: units are
// never converted (3 tsp stays 3 tsp), and amounts in the steps are never
// scaled.

// Fraction characters some recipes use, and their values.
const FRACTION_CHARS = {
  '¼': 1 / 4, '½': 1 / 2, '¾': 3 / 4,
  '⅓': 1 / 3, '⅔': 2 / 3,
  '⅕': 1 / 5, '⅖': 2 / 5, '⅗': 3 / 5, '⅘': 4 / 5,
  '⅙': 1 / 6, '⅚': 5 / 6,
  '⅛': 1 / 8, '⅜': 3 / 8, '⅝': 5 / 8, '⅞': 7 / 8,
}
const CHARS = Object.keys(FRACTION_CHARS).join('')

// The fractions results are shown as, like in a cookbook.
const NICE_FRACTIONS = [
  [1 / 8, '⅛'], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'],
]

// Words that change between one and many, after an amount: units, and
// common things counted whole. Only words on this list change, so a word
// the rules don't know is never turned into something odd.
const PLURALS = {
  // Units
  cup: 'cups', tablespoon: 'tablespoons', teaspoon: 'teaspoons',
  pound: 'pounds', ounce: 'ounces', gram: 'grams', kilogram: 'kilograms',
  liter: 'liters', litre: 'litres', milliliter: 'milliliters', millilitre: 'millilitres',
  quart: 'quarts', pint: 'pints', gallon: 'gallons',
  clove: 'cloves', can: 'cans', jar: 'jars', bottle: 'bottles',
  package: 'packages', packet: 'packets', bag: 'bags', box: 'boxes',
  stick: 'sticks', slice: 'slices', piece: 'pieces', pinch: 'pinches',
  dash: 'dashes', sprig: 'sprigs', bunch: 'bunches', head: 'heads',
  stalk: 'stalks', leaf: 'leaves', handful: 'handfuls', sheet: 'sheets',
  // Things counted whole
  egg: 'eggs', onion: 'onions', shallot: 'shallots', scallion: 'scallions',
  carrot: 'carrots', potato: 'potatoes', tomato: 'tomatoes',
  lemon: 'lemons', lime: 'limes', orange: 'oranges', apple: 'apples',
  banana: 'bananas', avocado: 'avocados', cucumber: 'cucumbers',
  jalapeño: 'jalapeños', jalapeno: 'jalapenos',
  fillet: 'fillets', breast: 'breasts', thigh: 'thighs', drumstick: 'drumsticks',
}
const SINGULARS = Object.fromEntries(Object.entries(PLURALS).map(([one, many]) => [many, one]))

// Words that may sit between the amount and the word that changes:
// "2 large eggs", "1 heaping cup", "2 bay leaves", "3 garlic cloves".
const SIZE_WORDS = 'small|medium|large|extra-large|big|whole|heaping|heaped|level|scant|generous|rounded|bay|garlic'

// After the amount: an optional word from SIZE_WORDS, then the word that may change.
const WORD_AFTER = new RegExp(`^(\\s+(?:(?:${SIZE_WORDS})\\s+)?)([a-zA-Zñ]+)\\b`, 'i')

// One amount: "1 1/2", "1½", "1/2", "1.5", "2" or "½".
const AMOUNT = `(?:\\d+\\s+\\d+/\\d+|\\d+\\s*[${CHARS}]|\\d+/\\d+|\\d+(?:\\.\\d+)?|[${CHARS}])`

// A bullet some recipes have before the amount ("• 8 oz pasta"). It is kept
// as it is, and the amount after it is scaled. A dash, star or plus only
// counts when a space follows.
const BULLET = '(?:[•·▪▫◦‣∙●○■□]|[-*+–—](?=\\s))\\s*'

// An amount at the start of a line (after an optional bullet), optionally a
// range ("2-3", "2 to 3").
const LEADING_AMOUNT = new RegExp(`^(\\s*(?:${BULLET})?)(${AMOUNT})(?:(\\s*(?:-|–|—|to)\\s*)(${AMOUNT}))?`)

// After the amount: a size rather than a quantity ("1-inch", '2"', "1 inch").
const SIZE_AFTER = /^(?:-?\s*(?:inch|in\b|cm\b)|")/i

// "1 1/2" -> 1.5, "1½" -> 1.5, "1/2" -> 0.5, "2" -> 2.
export function amountValue(text) {
  const t = text.trim()
  const char = t.slice(-1)
  if (FRACTION_CHARS[char] !== undefined) {
    const whole = t.slice(0, -1).trim()
    return (whole ? Number(whole) : 0) + FRACTION_CHARS[char]
  }
  return t.split(/\s+/).reduce((sum, part) => {
    const [top, bottom] = part.split('/')
    return sum + (bottom ? Number(top) / Number(bottom) : Number(top))
  }, 0)
}

// 2.25 -> "2¼", 0.5 -> "½", 3 -> "3", 1.4 -> "1.4" (no nice fraction fits).
export function formatAmount(value) {
  const whole = Math.floor(value)
  const rest = value - whole
  if (rest < 0.02) return whole > 0 ? String(whole) : roundedDecimal(value)
  if (rest > 0.98) return String(whole + 1)
  const nice = NICE_FRACTIONS.find(([fraction]) => Math.abs(rest - fraction) < 0.02)
  if (nice) return `${whole > 0 ? whole : ''}${nice[1]}`
  return roundedDecimal(value)
}

// Up to 2 decimals, without trailing zeros: 1.40 -> "1.4".
function roundedDecimal(value) {
  return String(Math.round(value * 100) / 100)
}

// The number of servings in the Servings text: "4 servings" -> 4,
// "Makes 12 cookies" -> 12, "4-6" -> 4. No number -> null.
export function servingsNumber(text) {
  const match = String(text ?? '')
    .replace(/⁄/g, '/')
    .match(/\d+(?:\.\d+)?/)
  if (!match) return null
  const value = Number(match[0])
  return value > 0 ? value : null
}

// One ingredient line with its starting amount multiplied by `factor`.
export function scaleIngredient(line, factor) {
  if (factor === 1 || line.trim().endsWith(':')) return line

  // Some sites write fractions with a special slash: "1⁄2".
  const text = line.replace(/⁄/g, '/')
  const match = text.match(LEADING_AMOUNT)
  if (!match) return line

  const [whole, space, first, joiner, second] = match
  const after = text.slice(whole.length)
  if (SIZE_AFTER.test(after)) return line

  const scaled = (amount) => formatAmount(amountValue(amount) * factor)
  const amount = second ? `${scaled(first)}${joiner}${scaled(second)}` : scaled(first)
  // A range ("1-2 cups") takes its word form from its last number.
  const last = amountValue(second ?? first) * factor
  return `${space}${amount}${matchWordForm(after, last)}`
}

// More than one takes the plural: "½ cup", "1 cup", "1½ cups", "2 cups".
// A number that shows as "1" after rounding counts as one.
function isPlural(value) {
  return value > 1 && formatAmount(value) !== '1'
}

// The text after the amount, with its first word (after an optional size
// word) switched to match the amount: "cups flour" -> "cup flour" for 1.
function matchWordForm(after, value) {
  const match = after.match(WORD_AFTER)
  if (!match) return after
  const [whole, before, word] = match
  const lower = word.toLowerCase()
  const plural = isPlural(value)

  let changed = null
  if (lower === 'lbs' && !plural) changed = 'lb' // "lbs" -> "lb"; "lb" stays for many
  else if (plural && PLURALS[lower]) changed = PLURALS[lower]
  else if (!plural && SINGULARS[lower]) changed = SINGULARS[lower]
  if (!changed) return after

  return `${before}${keepCase(word, changed)}${after.slice(whole.length)}`
}

// "Cups" -> "Cup", "CUPS" -> "CUP", "cups" -> "cup": same capitals as before.
function keepCase(original, word) {
  if (original === original.toUpperCase() && original.length > 1) return word.toUpperCase()
  if (original[0] === original[0].toUpperCase()) return word[0].toUpperCase() + word.slice(1)
  return word
}
