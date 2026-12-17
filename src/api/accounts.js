// Account helpers that don't need the Supabase library, so they load with the page. The client
// itself lives in supabase.js and is loaded separately (see AuthProvider).

// Both values are public by design; without them the account features say they aren't set up.
export const accountsConfigured = Boolean(
  import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
)

// Supabase accounts need an email, but KickoffFC only asks for a username. This address is
// built from the username and never shown or emailed (email confirmation is off).
const EMAIL_DOMAIN = 'kickoff.app'

export const USERNAME_RULE = /^[a-z0-9_]{3,20}$/

export function usernameToEmail(username) {
  return `${username}@${EMAIL_DOMAIN}`
}

export function usernameOf(user) {
  return user?.user_metadata?.username ?? user?.email?.split('@')[0] ?? ''
}

// Supabase's messages talk about emails; these talk about usernames.
export function describeAuthError(error) {
  const message = error?.message ?? ''
  if (/invalid login credentials/i.test(message)) return 'Wrong username or password.'
  if (/already registered|already exists/i.test(message)) return 'That username is taken. Try another.'
  if (/rate limit|too many/i.test(message)) return 'Too many attempts. Wait a minute and try again.'
  if (/password/i.test(message)) return message
  if (/fetch|network/i.test(message)) return "Couldn't reach the account server. Check your connection."
  return message || 'Something went wrong. Try again.'
}

// Database errors in words a user can act on. A missing table means the setup script hasn't been
// run (or re-run since a table was added).
export function describeDatabaseError(error) {
  if (/relation .* does not exist|could not find the table/i.test(error?.message ?? '')) {
    return 'The database tables are missing: run supabase/schema.sql in the Supabase SQL editor.'
  }
  return error?.message || "Couldn't reach the database. Check your connection and try again."
}
