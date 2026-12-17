import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from './useAuth'
import { describeDatabaseError } from '../api/accounts'

const COLUMNS = 'club_id, name, short_name, crest, competition, created_at'

// A club's id across both sources: "football-data:57" or "espn:182".
export function clubKey(club) {
  return `${club.source === 'espn' ? 'espn' : 'football-data'}:${club.id}`
}

// The clubs the signed-in user follows, from the `follows` table in Supabase, in the order they
// were followed. Loading has the usual three states; following and unfollowing show at once and
// are undone if the save fails, resolving with a message (or null when it worked).
export function useFollows() {
  const { client, user } = useAuth()
  const userId = user?.id ?? null

  const [result, setResult] = useState({ userId: null, follows: [], error: null })
  const [attempt, setAttempt] = useState(0)
  const followsRef = useRef([])

  const commit = useCallback((userKey, follows) => {
    followsRef.current = follows
    setResult({ userId: userKey, follows, error: null })
  }, [])

  useEffect(() => {
    if (!client || !userId) return undefined
    let cancelled = false

    client
      .from('follows')
      .select(COLUMNS)
      .order('created_at')
      .then(({ data, error }) => {
        if (cancelled) return
        if (error) setResult({ userId, follows: [], error: new Error(describeDatabaseError(error)) })
        else commit(userId, data)
      })

    return () => {
      cancelled = true
    }
  }, [client, userId, attempt, commit])

  // The result belongs to the user it was loaded for, as in useSavedTeams.
  const isCurrent = result.userId === userId
  const loading = Boolean(client && userId) && !isCurrent
  const retry = useCallback(() => setAttempt((count) => count + 1), [])

  const change = useCallback(
    async (next, request) => {
      const before = followsRef.current
      commit(userId, next)
      const { error } = await request()
      if (!error) return null
      commit(userId, before)
      return describeDatabaseError(error)
    },
    [commit, userId],
  )

  // `club` is a table row's team plus its source and competition code, as the club page has it.
  const follow = useCallback(
    (club) => {
      const row = {
        club_id: clubKey(club),
        name: club.name,
        short_name: club.shortName ?? null,
        crest: club.crest ?? null,
        competition: club.competitionCode,
      }
      return change([...followsRef.current, { ...row, created_at: new Date().toISOString() }], () =>
        client.from('follows').insert(row),
      )
    },
    [change, client],
  )

  const unfollow = useCallback(
    (key) =>
      change(
        followsRef.current.filter((entry) => entry.club_id !== key),
        () => client.from('follows').delete().eq('club_id', key),
      ),
    [change, client],
  )

  const follows = isCurrent ? result.follows : []
  return {
    follows,
    isFollowing: (key) => follows.some((entry) => entry.club_id === key),
    error: isCurrent ? result.error : null,
    loading,
    retry,
    follow,
    unfollow,
  }
}
