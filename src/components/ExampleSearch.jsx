import { useEffect, useState } from 'react'

// Made-up recipes that show how ingredient search works.
const SAMPLE_RECIPES = [
  { name: 'Miso-glazed chicken thighs', time: '35 min', ingredients: ['chicken', 'miso', 'honey', 'garlic'] },
  { name: 'Lemon garlic roast chicken', time: '1 hr 15 min', ingredients: ['chicken', 'lemon', 'garlic', 'thyme'] },
  { name: 'Chicken miso ramen', time: '50 min', ingredients: ['chicken', 'miso', 'ramen noodles', 'egg', 'scallion'] },
  { name: 'Chicken tikka masala', time: '1 hr', ingredients: ['chicken', 'yogurt', 'garam masala', 'tomato'] },
  { name: 'Miso-ginger chicken stir-fry', time: '25 min', ingredients: ['chicken', 'miso', 'ginger', 'broccoli'] },
  { name: 'Cumin chicken tacos', time: '30 min', ingredients: ['chicken', 'cumin', 'lime', 'tortilla'] },
]

const FIRST_WORD = 'chicken'
const SECOND_WORD = 'miso'

// How long each typed letter takes, in milliseconds.
const LETTER_DELAY = 110

// The animation is a list of steps. Each step says what to show and how long to
// wait (in milliseconds) before moving to the next one. After the last step it
// starts over.
//   words:   finished ingredient chips in the box
//   typing:  letters typed so far for the next word
//   rows:    'none' (no results), 'first' (all chicken recipes),
//            'narrowing' (non-miso recipes fading out), 'both' (chicken AND miso)
//   leaving: everything fades out before the next round
function buildSteps() {
  const steps = []
  const add = (step, wait) => steps.push({ words: [], typing: '', rows: 'none', leaving: false, ...step, wait })

  add({}, 800) // empty box, cursor blinking

  for (let i = 1; i <= FIRST_WORD.length; i++) {
    add({ typing: FIRST_WORD.slice(0, i) }, i === FIRST_WORD.length ? 350 : LETTER_DELAY)
  }
  add({ words: [FIRST_WORD], rows: 'first' }, 2800) // 6 chicken recipes

  for (let i = 1; i <= SECOND_WORD.length; i++) {
    const typing = SECOND_WORD.slice(0, i)
    add({ words: [FIRST_WORD], typing, rows: 'first' }, i === SECOND_WORD.length ? 350 : LETTER_DELAY)
  }
  add({ words: [FIRST_WORD, SECOND_WORD], rows: 'narrowing' }, 450) // non-miso recipes fade out
  add({ words: [FIRST_WORD, SECOND_WORD], rows: 'both' }, 4000) // the pause between rounds
  add({ words: [FIRST_WORD, SECOND_WORD], rows: 'both', leaving: true }, 500)

  return steps
}

const STEPS = buildSteps()

// The finished search. The pre-built page (what search engines read) shows
// this, and so does the page for people who turn off animations.
const FINAL_STEP = STEPS.findIndex((step) => step.rows === 'both')

const hasAll = (recipe, words) => words.every((word) => recipe.ingredients.includes(word))

function countLabel(rows) {
  if (rows === 'none') return ' ' // keeps the line's height while empty
  const words = rows === 'both' ? [FIRST_WORD, SECOND_WORD] : [FIRST_WORD]
  const count = SAMPLE_RECIPES.filter((recipe) => hasAll(recipe, words)).length
  return rows === 'both' ? `${count} recipes have both` : `${count} recipes have ${FIRST_WORD}`
}

function ResultRow({ recipe, words, className, delay }) {
  return (
    <li className={`menu-item ${className}`} style={delay === undefined ? undefined : { animationDelay: `${delay}ms` }}>
      <p className="menu-line">
        <span className="menu-name">{recipe.name}</span>
        <span className="leader" aria-hidden="true" />
        <span className="menu-time">{recipe.time}</span>
      </p>
      <p className="menu-detail">
        {recipe.ingredients.map((item, i) => (
          <span key={item}>
            {i > 0 && ' · '}
            {words.includes(item) ? <mark>{item}</mark> : item}
          </span>
        ))}
      </p>
    </li>
  )
}

function ResultRows({ step }) {
  const { rows, words } = step
  if (rows === 'none') return null

  if (rows === 'both') {
    // New keys, so these 3 rows fade in again in their new places.
    return SAMPLE_RECIPES.filter((recipe) => hasAll(recipe, words)).map((recipe) => (
      <ResultRow key={`both-${recipe.name}`} recipe={recipe} words={words} className="example-row--settle" />
    ))
  }

  // 'first' and 'narrowing': all chicken recipes, appearing one after another.
  return SAMPLE_RECIPES.map((recipe, i) => {
    const fading = rows === 'narrowing' && !hasAll(recipe, words)
    return (
      <ResultRow
        key={recipe.name}
        recipe={recipe}
        words={words}
        className={fading ? 'example-row--in example-row--out' : 'example-row--in'}
        delay={i * 80}
      />
    )
  })
}

export default function ExampleSearch() {
  const [stepIndex, setStepIndex] = useState(FINAL_STEP)
  const step = STEPS[stepIndex]
  const [ready, setReady] = useState(false)

  // Once the page has loaded in the browser, start the animation from the very
  // beginning (empty box, then typing "chicken"). The pre-built page holds the
  // finished search for search engines, but CSS keeps it invisible until now
  // (except for people who turn off animations), so it never flashes on screen.
  useEffect(() => {
    setReady(true)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    setStepIndex(0)
  }, [])

  // Move to the next step after this one's wait. Runs in the browser only.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timer = setTimeout(() => setStepIndex((stepIndex + 1) % STEPS.length), step.wait)
    return () => clearTimeout(timer)
  }, [stepIndex, step.wait])

  return (
    <>
      {/* Screen readers get one plain sentence instead of the moving picture. */}
      <p className="visually-hidden">
        Example: searching for chicken finds 6 sample recipes. Adding miso narrows it to the 3 recipes that have both.
      </p>

      <div
        className={`example-search${ready ? ' is-ready' : ''}${step.leaving ? ' is-leaving' : ''}`}
        aria-hidden="true"
      >
        <div className="search-sample">
          {step.words.map((word) => (
            <span className="chip" key={word}>
              {word}
            </span>
          ))}
          {/* The cursor blinks the whole time, even on the finished result. */}
          <span className="search-sample__typing">
            {step.typing}
            <span className="search-sample__cursor" />
          </span>
        </div>

        <p className="count-label">{countLabel(step.rows)}</p>

        {/* Two copies on top of each other: an invisible full list that holds the
            space for 6 rows, so the page below doesn't jump, and the moving list. */}
        <div className="example-results">
          <ul className="menu menu--results example-results__space">
            {SAMPLE_RECIPES.map((recipe) => (
              <ResultRow key={recipe.name} recipe={recipe} words={[]} className="" />
            ))}
          </ul>
          <ul className="menu menu--results">
            <ResultRows step={step} />
          </ul>
        </div>
      </div>
    </>
  )
}
