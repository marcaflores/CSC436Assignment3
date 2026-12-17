import { useFetch } from '../hooks/useFetch'
import { ESPN_LEAGUES, espnUrl, fetchRoster, fetchTeamSchedule, toClub, toMatches } from '../api/espn'
import ClubPage from './ClubPage'

// An MLS or Liga MX club, from ESPN: its squad and its league games this season. Two requests,
// turned into football-data.org's shapes so the same club page shows them. ESPN has no coach,
// stadium or founding year, so those facts are left out.
function EspnClubView({ club, competition, simulateError, headingRef }) {
  const league = ESPN_LEAGUES[competition.code]
  const broken = { broken: simulateError }

  const roster = useFetch(espnUrl(league, `teams/${club.id}/roster`, {}, broken), fetchRoster)
  const schedule = useFetch(espnUrl(league, `teams/${club.id}/schedule`, {}, broken), fetchTeamSchedule)

  const team = { ...roster, data: roster.data ? toClub(roster.data) : null }
  const matches = {
    ...schedule,
    data: schedule.data ? { matches: toMatches(schedule.data.events, competition) } : null,
  }

  return (
    <ClubPage club={club} team={team} matches={matches} simulateError={simulateError} headingRef={headingRef} />
  )
}

export default EspnClubView
