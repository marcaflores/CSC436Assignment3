import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from './useAuth'

export const MAX_TEAM_PLAYERS = 30

const COLUMNS = 'id, name, players, created_at'

// Only what the app needs from a scouted player, so a saved team stays small.
function toSavedPlayer({ id, name, position, rating, ratingEstimated, photo, club }) {
  return { id, name, position, rating, ratingEstimated: Boolean(ratingEstimated), photo, club }
}

function messageOf(error) {
  if (/relation .* does not exist|could not find the table/i.test(error?.message ?? '')) {
    return 'The teams table is missing: run supabase/schema.sql in the Supabase SQL editor.'
  }
  return error?.message || "Couldn't reach the database. Check your connection and try again."
}

// The signed-in user's saved teams, from the `teams` table in Supabase. Loading follows the same
// three states as every fetch ({ teams, loading, error, retry }). Changes are shown straight away
// and then saved; if a save fails, the list goes back to what's in the database and the action
// resolves with a message for the page to show (null when it worked).
export function useSavedTeams() {
  const { client, user } = useAuth()
  const userId = user?.id ?? null

  const [result, setResult] = useState({ userId: null, teams: [], error: null })
  const [attempt, setAttempt] = useState(0)

  // The latest list, for changes that build on it (two quick "Add" clicks both see the first).
  const teamsRef = useRef([])
  const commit = useCallback((userKey, teams) => {
    teamsRef.current = teams
    setResult({ userId: userKey, teams, error: null })
  }, [])

  useEffect(() => {
    if (!client || !userId) return undefined
    let cancelled = false

    client
      .from('teams')
      .select(COLUMNS)
      .order('created_at')
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setResult({ userId, teams: [], error: new Error(messageOf(error)) })
        else commit(userId, data)
      })

    return () => {
      cancelled = true
    }
  }, [client, userId, attempt, commit])

  // Like useFetch: the result belongs to the user it was loaded for, so switching accounts never
  // shows the previous user's teams, and loading is derived rather than stored.
  const isCurrent = result.userId === userId
  const loading = Boolean(client && userId) && !isCurrent

  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  // Runs one change: apply it locally, send it, and undo it from the database if it fails.
  const save = useCallback(
    async (nextTeams, request) => {
      const before = teamsRef.current
      commit(userId, nextTeams)
      const { data, error } = await request()
      if (error) {
        commit(userId, before)
        retry()
        return messageOf(error)
      }
      return data
    },
    [commit, retry, userId],
  )

  const createTeam = useCallback(
    async (name) => {
      const { data, error } = await client.from('teams').insert({ name }).select(COLUMNS).single()
      if (error) return { error: messageOf(error) }
      commit(userId, [...teamsRef.current, data])
      return { team: data }
    },
    [client, commit, userId],
  )

  const renameTeam = useCallback(
    async (id, name) => {
      const next = teamsRef.current.map((team) => (team.id === id ? { ...team, name } : team))
      const outcome = await save(next, () => client.from('teams').update({ name }).eq('id', id))
      return typeof outcome === 'string' ? outcome : null
    },
    [client, save],
  )

  // change(players) returns the new list; it gets the latest list even mid-save.
  const updatePlayers = useCallback(
    async (id, change) => {
      const team = teamsRef.current.find((entry) => entry.id === id)
      if (!team) return 'That team no longer exists.'
      const players = change(team.players).map(toSavedPlayer)
      if (players.length > MAX_TEAM_PLAYERS) return `A team can have up to ${MAX_TEAM_PLAYERS} players.`
      const next = teamsRef.current.map((entry) => (entry.id === id ? { ...entry, players } : entry))
      const outcome = await save(next, () => client.from('teams').update({ players }).eq('id', id))
      return typeof outcome === 'string' ? outcome : null
    },
    [client, save],
  )

  const deleteTeam = useCallback(
    async (id) => {
      const next = teamsRef.current.filter((team) => team.id !== id)
      const outcome = await save(next, () => client.from('teams').delete().eq('id', id))
      return typeof outcome === 'string' ? outcome : null
    },
    [client, save],
  )

  return {
    teams: isCurrent ? result.teams : [],
    error: isCurrent ? result.error : null,
    loading,
    retry,
    createTeam,
    renameTeam,
    updatePlayers,
    deleteTeam,
  }
}
