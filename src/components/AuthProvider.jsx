import { useEffect, useMemo, useState } from 'react'
import { AuthContext } from '../hooks/useAuth'
import { accountsConfigured, describeAuthError, usernameOf, usernameToEmail } from '../api/accounts'

// Keeps the signed-in user in one place for the whole app. The Supabase library is imported
// after the first render, so it doesn't slow down every page; until it's ready `checking` is
// true, so pages don't flash "signed out". Supabase keeps the session in localStorage, so a
// reload stays signed in, and onAuthStateChange keeps the app in step.
function AuthProvider({ children }) {
  const [client, setClient] = useState(null)
  const [user, setUser] = useState(null)
  const [checking, setChecking] = useState(accountsConfigured)
  const [loadError, setLoadError] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!accountsConfigured) return undefined

    let cancelled = false
    let subscription = null

    import('../api/supabase')
      .then(async ({ supabase }) => {
        const { data } = await supabase.auth.getSession()
        if (cancelled) return
        setClient(supabase)
        setUser(data.session?.user ?? null)
        setChecking(false)
        subscription = supabase.auth.onAuthStateChange((_event, session) => {
          setUser(session?.user ?? null)
        }).data.subscription
      })
      .catch(() => {
        // The library didn't download (offline, or a deploy changed its file name).
        if (cancelled) return
        setLoadError(new Error("Couldn't load the account service. Check your connection and try again."))
        setChecking(false)
      })

    // Unmounting (or React's development double effect) stops listening.
    return () => {
      cancelled = true
      subscription?.unsubscribe()
    }
  }, [attempt])

  const value = useMemo(() => {
    // Each action resolves with null on success or a human-readable message, for the form to show.
    async function run(request) {
      if (!client) return "Accounts aren't set up on this site yet."
      try {
        const { error } = await request()
        return error ? describeAuthError(error) : null
      } catch (error) {
        return describeAuthError(error)
      }
    }

    return {
      enabled: accountsConfigured,
      checking,
      loadError,
      // Clears the error and loads again; the effect re-runs because attempt changed.
      retryLoad: () => {
        setLoadError(null)
        setChecking(true)
        setAttempt((count) => count + 1)
      },
      client,
      user,
      username: usernameOf(user),
      signIn: (username, password) =>
        run(() => client.auth.signInWithPassword({ email: usernameToEmail(username), password })),
      signUp: (username, password) =>
        run(() =>
          client.auth.signUp({
            email: usernameToEmail(username),
            password,
            options: { data: { username } },
          }),
        ),
      signOut: () => run(() => client.auth.signOut()),
    }
  }, [checking, loadError, client, user])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export default AuthProvider
