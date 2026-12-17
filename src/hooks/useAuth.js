import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)

// { enabled, checking, loadError, retryLoad, user, username, client, signIn, signUp, signOut }
// from AuthProvider.
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth must be used inside <AuthProvider>')
  return auth
}
