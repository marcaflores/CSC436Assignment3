import { useState } from 'react'
import { USERNAME_RULE } from '../api/accounts'
import { useAuth } from '../hooks/useAuth'
import { FetchError } from './FetchStatus'
import Icon from './Icon'
import PageHero from './PageHero'

const MIN_PASSWORD = 6

// Checks the form before anything is sent, so mistakes show next to the field they're about.
function validate(mode, { username, password, confirm }) {
  const errors = {}
  if (!USERNAME_RULE.test(username)) {
    errors.username = '3 to 20 characters: lowercase letters, numbers or _'
  }
  if (password.length < MIN_PASSWORD) errors.password = `At least ${MIN_PASSWORD} characters`
  if (mode === 'signup' && confirm !== password) errors.confirm = "Passwords don't match"
  return errors
}

// Sign in, create an account, or (once signed in) sign out. Accounts are just a username and a
// password; they're what saved teams on the Team Builder belong to.
function AccountPage() {
  const auth = useAuth()
  const [mode, setMode] = useState('signin')
  const [form, setForm] = useState({ username: '', password: '', confirm: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState(null)
  const [pending, setPending] = useState(false)

  function update(field) {
    return (event) => {
      // Usernames are stored lowercase, so typing "Marc" signs in as "marc".
      const value = field === 'username' ? event.target.value.toLowerCase() : event.target.value
      setForm((prev) => ({ ...prev, [field]: value }))
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    }
  }

  function switchMode(next) {
    setMode(next)
    setFieldErrors({})
    setFormError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const errors = validate(mode, form)
    setFieldErrors(errors)
    setFormError(null)
    if (Object.keys(errors).length > 0) return

    setPending(true)
    const action = mode === 'signup' ? auth.signUp : auth.signIn
    const message = await action(form.username, form.password)
    setPending(false)
    if (message) setFormError(message)
    else setForm({ username: '', password: '', confirm: '' })
  }

  function renderBody() {
    if (!auth.enabled) {
      return (
        <p className="fetch-error" role="alert">
          Accounts aren&apos;t set up on this site yet: the Supabase settings are missing.
        </p>
      )
    }
    if (auth.checking) return <p className="empty-state">Checking your account…</p>
    if (auth.loadError) {
      return <FetchError title="Accounts unavailable" error={auth.loadError} onRetry={auth.retryLoad} />
    }

    if (auth.user) {
      return (
        <div className="account-card">
          <span className="account-card__avatar" aria-hidden="true">
            {auth.username.slice(0, 2).toUpperCase()}
          </span>
          <p className="account-card__name">
            Signed in as <strong>{auth.username}</strong>
          </p>
          <div className="account-card__actions">
            <a className="btn btn--primary account-card__link" href="#builder">
              <Icon name="shirt" size={18} /> My teams
            </a>
            <button type="button" className="btn btn--outline" onClick={auth.signOut}>
              Sign out
            </button>
          </div>
        </div>
      )
    }

    const isSignup = mode === 'signup'
    const fieldProps = (field) => ({
      id: `account-${field}`,
      value: form[field],
      onChange: update(field),
      'aria-invalid': Boolean(fieldErrors[field]),
      'aria-describedby': fieldErrors[field] ? `account-${field}-error` : undefined,
    })

    return (
      <form className="account-card account-form" onSubmit={handleSubmit} noValidate>
        <div className="team-selector" role="radiogroup" aria-label="Sign in or create an account">
          {[
            ['signin', 'Sign in'],
            ['signup', 'Create account'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={mode === id}
              className={`chip ${mode === id ? 'chip--active' : ''}`}
              onClick={() => switchMode(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="account-username">
            Username
          </label>
          <input
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            {...fieldProps('username')}
          />
          {fieldErrors.username && (
            <p id="account-username-error" className="field__error">
              {fieldErrors.username}
            </p>
          )}
        </div>

        <div className="field">
          <label className="field__label" htmlFor="account-password">
            Password
          </label>
          <input
            type="password"
            autoComplete={isSignup ? 'new-password' : 'current-password'}
            {...fieldProps('password')}
          />
          {fieldErrors.password && (
            <p id="account-password-error" className="field__error">
              {fieldErrors.password}
            </p>
          )}
        </div>

        {isSignup && (
          <div className="field">
            <label className="field__label" htmlFor="account-confirm">
              Confirm password
            </label>
            <input type="password" autoComplete="new-password" {...fieldProps('confirm')} />
            {fieldErrors.confirm && (
              <p id="account-confirm-error" className="field__error">
                {fieldErrors.confirm}
              </p>
            )}
          </div>
        )}

        {formError && (
          <p className="fetch-error account-form__error" role="alert">
            <Icon name="alert" size={18} /> {formError}
          </p>
        )}

        <button type="submit" className="btn btn--primary" disabled={pending}>
          {pending ? (isSignup ? 'Creating account…' : 'Signing in…') : isSignup ? 'Create account' : 'Sign in'}
        </button>
      </form>
    )
  }

  return (
    <main className="page">
      <PageHero pageId="account" />
      <div className="page__body account-page">{renderBody()}</div>
    </main>
  )
}

export default AccountPage
