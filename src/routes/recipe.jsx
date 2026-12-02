import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import BackToRecipes from '../components/BackToRecipes.jsx'
import GoogleButton from '../components/GoogleButton.jsx'
import RecipeForm from '../components/RecipeForm.jsx'
import { useSession } from '../lib/auth.js'
import { useLibraryAddress } from '../lib/libraryAddress.js'
import { deleteRecipe, getRecipe, siteName } from '../lib/recipes.js'
import { pageMeta, SITE_NAME } from '../lib/site.js'
import { formatAmount, scaleIngredient, servingsNumber } from '../lib/scale.js'
import { simplifyIngredient, simplifySteps } from '../lib/simplify.js'

// One recipe's own page, at /library/<recipe id>.
// Private page: tell search engines not to list it.
export function meta() {
  return pageMeta({
    title: 'Recipe',
    description: 'A recipe from your private library.',
    noindex: true,
  })
}

// "Source: seriouseats.com" as a link to the original recipe, opening in a
// new tab, or "Source: manual" for a recipe typed in by hand.
function SourceTag({ sourceUrl }) {
  if (!sourceUrl) return <p className="source-tag">Source: manual</p>
  return (
    <a className="source-tag source-tag--link" href={sourceUrl} target="_blank" rel="noopener noreferrer">
      Source: {siteName(sourceUrl) ?? 'website'} <span aria-hidden="true">↗</span>
      <span className="visually-hidden"> (opens in a new tab)</span>
    </a>
  )
}

function SignedOut() {
  const [error, setError] = useState(null)
  return (
    <>
      <header className="page-head">
        <h1 className="headline headline--display">Your recipe</h1>
      </header>
      <section className="panel cta-band" aria-label="Sign in">
        <div className="cta-text">
          <p className="lede">Sign in to see this recipe.</p>
        </div>
        <div className="cta-action">
          <GoogleButton onError={setError} />
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
        </div>
      </section>
    </>
  )
}

// "Delete “Chicken Miso Soup”? This can't be undone." with Delete and Keep.
function ConfirmDelete({ recipe, onKeep }) {
  const navigate = useNavigate()
  const libraryAddress = useLibraryAddress()
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState(null)

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await deleteRecipe(recipe.id)
      // Back to the library, which shows "Deleted “...”." at the top.
      navigate(libraryAddress, { state: { deletedTitle: recipe.title } })
    } catch (err) {
      setError(err.message)
      setDeleting(false)
    }
  }

  return (
    <div className="confirm-box" role="group" aria-labelledby="confirm-title">
      <p id="confirm-title">
        Delete “{recipe.title}”? This can’t be undone.
      </p>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="recipe-actions">
        <button className="btn-secondary btn-danger" type="button" onClick={handleDelete} disabled={deleting}>
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
        {/* Starts focused, so pressing Enter by accident keeps the recipe. */}
        <button className="btn-secondary" type="button" onClick={onKeep} disabled={deleting} autoFocus>
          Keep
        </button>
      </div>
    </div>
  )
}

// The recipe being edited: the same form as "Add a recipe", filled in.
function RecipeEdit({ recipe, onSaved, onCancel }) {
  return (
    <>
      <header className="page-head">
        <BackToRecipes />
        <h1 className="headline headline--display">Edit recipe</h1>
      </header>
      <section className="panel" aria-label="Edit recipe">
        <RecipeForm recipe={recipe} onSaved={onSaved} onCancel={onCancel} />
      </section>
    </>
  )
}

// The "Format" on/off switch (shows the Simplified view from
// src/lib/simplify.js). It starts off on every visit.
function SimplifiedToggle({ on, onChange }) {
  return (
    <button className="btn-secondary simplify-toggle" type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span className="simplify-toggle__track" aria-hidden="true" />
      Format
    </button>
  )
}

// Most servings the + button goes up to.
const MAX_SERVINGS = 99

// "( Servings:  −  4  + )" in one pill, in the details line under the title.
// The pill turns amber while the number differs from the recipe's own;
// − and + take it back. Turned off (greyed out) when the recipe's Servings
// has no number in it. A short hint sits right under the pill: what it
// changes when it works, or why it's off.
function ServingsAdjuster({ saved, value, onChange }) {
  const off = saved === null
  const changed = !off && value !== saved
  return (
    // The pill, and a hint right under it.
    <div className="servings-field">
      <div
        className="servings-adjuster"
        role="group"
        aria-labelledby="servings-adjuster-label"
        aria-describedby="servings-adjuster-hint"
        data-changed={changed}
        data-off={off}
      >
        <span className="servings-adjuster__label" id="servings-adjuster-label">
          Servings:
        </span>
        <button
          className="servings-adjuster__step"
          type="button"
          aria-label="Fewer servings"
          disabled={off || value - 1 < 1}
          onClick={() => onChange(value - 1)}
        >
          −
        </button>
        {/* Screen readers announce the new number after each press. */}
        <output className="servings-adjuster__value" aria-live="polite">
          {off ? '–' : formatAmount(value)}
          {/* The amber tint can't be seen by everyone, so say it in words too. */}
          {changed && <span className="visually-hidden"> (recipe makes {formatAmount(saved)})</span>}
        </output>
        <button
          className="servings-adjuster__step"
          type="button"
          aria-label="More servings"
          disabled={off || value + 1 > MAX_SERVINGS}
          onClick={() => onChange(value + 1)}
        >
          +
        </button>
      </div>
      <p className="servings-field__hint" id="servings-adjuster-hint">
        {off ? 'Add a number with Edit to scale.' : 'Scales ingredients only, not steps.'}
      </p>
    </div>
  )
}

function RecipeView({ recipe, note, confirming, onEdit, onDelete, onKeep }) {
  // While on, ingredients and steps are shown trimmed (see src/lib/simplify.js).
  // The saved recipe isn't changed.
  const [simplified, setSimplified] = useState(false)
  // The servings adjuster starts at the recipe's own servings on every visit.
  // Changing it scales the ingredient amounts on screen (see src/lib/scale.js).
  const savedServings = servingsNumber(recipe.servings)
  const [servings, setServings] = useState(savedServings)
  const factor = savedServings === null ? 1 : servings / savedServings

  const shown = simplified ? recipe.ingredients.map(simplifyIngredient) : recipe.ingredients
  const ingredients = shown.map((line) => scaleIngredient(line, factor))
  const steps = simplified ? simplifySteps(recipe.steps) : recipe.steps

  return (
    <>
      {/* Less space under this header than other pages (8px, not 40px), so
          Edit / Delete sit right on top of the Ingredients / Steps boxes. */}
      <header className="page-head page-head--tight">
        <BackToRecipes />
        <h1 className="headline headline--display">{recipe.title}</h1>
        {/* Three matching pills on the left: "( Servings: − 4 + )",
            "( Total time: 45 minutes )" and the Format switch; the source
            bubble on the right. The servings pill takes the place of the
            plain "Servings: 4" shown in the recipe list. */}
        <div className="menu-detail menu-detail--split">
          <div className="recipe-details">
            <ServingsAdjuster saved={savedServings} value={servings} onChange={setServings} />
            <p className="recipe-details__time">{`Total time: ${recipe.total_time ?? ''}`.trim()}</p>
            <SimplifiedToggle on={simplified} onChange={setSimplified} />
          </div>
          <SourceTag sourceUrl={recipe.source_url} />
        </div>
        {/* Small Edit and Delete pills (or the delete check) on the right. */}
        <div className="recipe-toolbar">
          <div className="recipe-toolbar__end">
            {confirming ? (
              <ConfirmDelete recipe={recipe} onKeep={onKeep} />
            ) : (
              <div className="recipe-actions">
                <button className="btn-secondary btn-small" type="button" onClick={onEdit}>
                  Edit
                </button>
                <button className="btn-secondary btn-small" type="button" onClick={onDelete}>
                  Delete
                </button>
              </div>
            )}
          </div>
        </div>
        {note && (
          <p className="status-note" role="status">
            {note}
          </p>
        )}
      </header>

      <div className="recipe-grid">
        <section className="panel" aria-labelledby="ingredients-title">
          <h2 className="section-label" id="ingredients-title">
            Ingredients
          </h2>
          <ul className="ingredient-list">
            {ingredients.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </section>

        <div className="recipe-column">
          <section className="panel" aria-labelledby="steps-title">
            <h2 className="section-label" id="steps-title">
              Steps
            </h2>
            {steps.length > 0 ? (
              <ol className="step-list">
                {steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            ) : (
              <p className="lede">No steps saved for this recipe.</p>
            )}
          </section>

          {recipe.notes && (
            <section className="panel" aria-labelledby="notes-title">
              <h2 className="section-label" id="notes-title">
                Notes
              </h2>
              <p className="recipe-notes">{recipe.notes}</p>
            </section>
          )}
        </div>
      </div>

      {/* A second way back at the end, so there's no need to scroll up. */}
      <BackToRecipes bottom />
    </>
  )
}

function SignedIn({ id, userId }) {
  // undefined while loading, null if not found, otherwise the recipe.
  const [recipe, setRecipe] = useState(undefined)
  const [loadError, setLoadError] = useState(null)
  // 'view', 'edit', or 'confirm' (asking "Delete ...?").
  const [mode, setMode] = useState('view')
  // A short message after an action, like "Saved your changes."
  const [note, setNote] = useState(null)
  const { state } = useLocation()
  const justImported = state?.imported === true

  useEffect(() => {
    let current = true
    setRecipe(undefined)
    setLoadError(null)
    setMode('view')
    // Just imported? Say so, and suggest checking it over.
    setNote(justImported ? 'Imported and saved. Check it over, and use Edit to fix anything.' : null)
    getRecipe(id)
      .then((found) => current && setRecipe(found))
      .catch((err) => current && setLoadError(err.message))
    return () => {
      current = false
    }
  }, [id, userId, justImported])

  // Show the recipe's name in the browser tab.
  useEffect(() => {
    if (recipe) document.title = `${recipe.title} · ${SITE_NAME}`
  }, [recipe])

  if (loadError) {
    return (
      <header className="page-head">
        <BackToRecipes />
        <p className="form-error" role="alert">
          {loadError}
        </p>
      </header>
    )
  }
  if (recipe === undefined) {
    return (
      <header className="page-head" aria-busy="true">
        <BackToRecipes />
        <p className="lede">Loading the recipe…</p>
      </header>
    )
  }
  if (recipe === null) {
    return (
      <header className="page-head">
        <BackToRecipes />
        <h1 className="headline headline--display">Recipe not found</h1>
        <p className="lede">This recipe isn’t in your library. It may have been removed, or the link may be wrong.</p>
      </header>
    )
  }

  function handleSaved(updated) {
    setRecipe(updated)
    setMode('view')
    setNote('Saved your changes.')
    window.scrollTo(0, 0)
  }

  if (mode === 'edit') {
    return <RecipeEdit recipe={recipe} onSaved={handleSaved} onCancel={() => setMode('view')} />
  }
  return (
    <RecipeView
      key={recipe.id}
      recipe={recipe}
      note={note}
      confirming={mode === 'confirm'}
      onEdit={() => {
        setNote(null)
        setMode('edit')
      }}
      onDelete={() => {
        setNote(null)
        setMode('confirm')
      }}
      onKeep={() => setMode('view')}
    />
  )
}

export default function Recipe() {
  const { id } = useParams()
  const session = useSession()

  if (session === undefined) {
    return (
      <header className="page-head" aria-busy="true">
        <p className="lede">Checking your sign-in…</p>
      </header>
    )
  }
  if (!session) return <SignedOut />
  return <SignedIn id={id} userId={session.user.id} />
}
