import { useState } from 'react'
import { Link } from 'react-router'
import ExampleSearch from '../components/ExampleSearch.jsx'
import GoogleButton from '../components/GoogleButton.jsx'
import { useSession } from '../lib/auth.js'
import { pageMeta } from '../lib/site.js'

export function meta() {
  return pageMeta({
    description:
      'Save recipes from any website or type in your own, then find them by the ingredients you have. A private recipe library, free to use.',
    path: '/',
  })
}

const STEPS = [
  { name: 'Save from any recipe site', detail: 'Paste a link and keep just the ingredients and steps.' },
  { name: 'Type in your own', detail: 'Family recipes and notes, in the same place.' },
  { name: 'Search by what you have', detail: 'List your ingredients and see every recipe that uses them all.' },
]

function StartCta() {
  const [error, setError] = useState(null)
  return (
    <div className="cta-action">
      <GoogleButton onError={setError} />
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default function Home() {
  // Signed-in users already have a library, so they don't need the sign-up box.
  const session = useSession()

  return (
    <>
      <header className="hero">
        <h1 className="hero-title">All your favorite recipes, searchable by ingredient.</h1>
        <p className="hero-lede">
          Save recipes from any site or type in your own, all in one private library. Then list the ingredients you have and see which specific recipes contain them.
        </p>
      </header>

      <div className="home-stack">
        <section className="panel" aria-labelledby="steps-title">
          <h2 className="section-label" id="steps-title">
            How it works
          </h2>
          <ul className="menu menu--steps">
            {STEPS.map((step) => (
              <li className="menu-item" key={step.name}>
                <p className="menu-name menu-name--quiet">{step.name}</p>
                <p className="menu-detail">{step.detail}</p>
              </li>
            ))}
          </ul>
          <p className="more-link">
            <Link to="/how-it-works">More about how it works</Link>
          </p>
        </section>

        <section className="panel panel--example" aria-labelledby="example-title">
          <h2 className="section-label" id="example-title">
            Example search
          </h2>

          <ExampleSearch />

          <p className="sample-note">Sample recipes, shown to explain how search works.</p>
        </section>
      </div>

      {!session && (
        <section className="panel cta-band" aria-labelledby="start-title">
          <div className="cta-text">
            <h2 className="headline" id="start-title">
              Start your own library
            </h2>
            <p className="lede">Sign in with your Google account. It’s free, and your recipes stay private.</p>
          </div>
          <StartCta />
        </section>
      )}
    </>
  )
}
