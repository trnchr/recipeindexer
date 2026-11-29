// The "Simplified" view of a recipe: shorter ingredients and steps for quick
// reading, using simple rules (no AI). The saved recipe never changes; these
// functions only change what the recipe page shows while the toggle is on.
//
// Ingredients:
//   "2 lbs (900g) chicken thighs"       ->  "2 lbs chicken thighs"
//   "1 onion, finely chopped"           ->  "1 onion"
//   "Kosher salt, plus more for serving" -> "Kosher salt"
// Steps:
//   - Every sentence becomes its own step.
//   - Asides in (parentheses) are dropped.
//   - Lines with nothing to do ("Serve immediately.") are dropped.
//   - Tip lines ("Note: ...", "You can also ...") are dropped.

// Words that start a preparation note after a comma, as in
// "1 onion, finely chopped". Only notes that start with one of these are
// dropped, so "boneless, skinless chicken thighs" is left whole.
const NOTE_STARTS = new Set([
  'finely', 'roughly', 'coarsely', 'thinly', 'thickly', 'lightly', 'very',
  'chopped', 'minced', 'diced', 'sliced', 'cubed', 'grated', 'shredded',
  'crushed', 'peeled', 'seeded', 'cored', 'stemmed', 'trimmed', 'halved',
  'quartered', 'julienned', 'torn', 'mashed', 'beaten', 'whisked', 'melted',
  'softened', 'warmed', 'cooled', 'chilled', 'thawed', 'drained', 'rinsed',
  'patted', 'packed', 'sifted', 'zested', 'juiced', 'deveined', 'separated',
  'cut', 'divided', 'plus', 'to', 'at', 'for', 'optional', 'preferably',
  'about', 'such', 'if', 'from', 'see', 'room',
])

// Lines in a step that give no instruction.
const NOTHING_TO_DO = /^(serve (immediately|right away|at once)|enjoy)[.!]*$/i

// Lines in a step that are tips rather than instructions.
const TIP_START = /^(tip|tips|note|notes)\s*:|^(you can also|alternatively|if you prefer)\b/i

// Removes (asides), including the space before them, and tidies the spacing
// left behind. Some sites wrap notes twice, "((4 oz))", or put one aside
// inside another, so it keeps removing the innermost ( ) until none are left.
function dropAsides(text) {
  let result = text
  let previous
  do {
    previous = result
    result = result.replace(/\s*\([^()]*\)/g, '')
  } while (result !== previous)
  return result
    .replace(/\s+([.,;:!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

// One ingredient line, simplified. Headings like "For the sauce:" stay as
// they are. If the rules would leave nothing, the line is kept as written.
export function simplifyIngredient(line) {
  if (line.trim().endsWith(':')) return line

  const [first, ...rest] = dropAsides(line).split(',')
  const kept = [first]
  for (const part of rest) {
    const firstWord = part.trim().split(/\s+/)[0].toLowerCase()
    // The first preparation note ends the line; everything after it goes too.
    if (NOTE_STARTS.has(firstWord)) break
    kept.push(part)
  }

  const simple = kept
    .join(',')
    .replace(/\s+(plus|or) more\b.*$/i, '') // "salt plus more for serving"
    .replace(/,?\s+to taste$/i, '') // "salt and pepper to taste"
    .replace(/[\s,;]+$/, '')
    .trim()
  return simple || line
}

// Splits text into sentences. A sentence ends at ". ", "! " or "? " when the
// next one starts with a capital letter, so "about 5 min. or so" and
// "1.5 cups" stay whole.
function toSentences(text) {
  return text.split(/(?<=[.!?])\s+(?=["“‘']?[A-Z])/)
}

// A recipe's steps, simplified: one short instruction per step. If the rules
// would leave nothing, the steps are kept as written.
export function simplifySteps(steps) {
  const simple = steps
    .flatMap((step) => toSentences(dropAsides(step)))
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence && !NOTHING_TO_DO.test(sentence) && !TIP_START.test(sentence))
  return simple.length > 0 ? simple : steps
}
