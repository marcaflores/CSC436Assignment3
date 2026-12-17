import { useFetch } from './useFetch'
import { ESPN_LEAGUES, easternDatesFor, espnUrl, fetchScoreboard, toMatches } from '../api/espn'

// One ESPN league's games on a local day, as football-data.org-style matches. ESPN files games
// under US Eastern dates, and a local day can cover two of them, so this always asks for both
// (they're the same url, and so one request, when the day only covers one).
export function useEspnDay(competition, date, simulateError) {
  const league = ESPN_LEAGUES[competition.code]
  const [first, second = first] = easternDatesFor(date)
  const broken = { broken: simulateError }

  const firstDay = useFetch(espnUrl(league, 'scoreboard', { dates: first }, broken), fetchScoreboard)
  const secondDay = useFetch(espnUrl(league, 'scoreboard', { dates: second }, broken), fetchScoreboard)

  const events = [...(firstDay.data?.events ?? []), ...(secondDay.data?.events ?? [])]
  const unique = [...new Map(events.map((event) => [event.id, event])).values()]

  return {
    competition,
    matches: firstDay.data && secondDay.data ? toMatches(unique, competition) : [],
    loading: firstDay.loading || secondDay.loading,
    error: firstDay.error || secondDay.error,
    retry: () => {
      firstDay.retry()
      secondDay.retry()
    },
  }
}
