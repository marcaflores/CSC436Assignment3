import { useFetch } from '../hooks/useFetch'
import { fetchMatches, fetchTeam, footballDataUrl, seasonLabel } from '../api/footballData'
import ClubPage from './ClubPage'

// A football-data.org club: its info and squad, and its games in every competition that season.
// Two requests.
function ClubView({ club, simulateError, headingRef }) {
  const teamUrl = footballDataUrl(`/teams/${club.id}`, {}, { broken: simulateError })
  const matchesUrl = footballDataUrl(
    `/teams/${club.id}/matches`,
    { season: club.season.startDate.slice(0, 4) },
    { broken: simulateError },
  )
  const team = useFetch(teamUrl, fetchTeam)
  const matches = useFetch(matchesUrl, fetchMatches)

  return (
    <ClubPage
      club={{ ...club, seasonText: seasonLabel(club.season) }}
      team={team}
      matches={matches}
      simulateError={simulateError}
      headingRef={headingRef}
    />
  )
}

export default ClubView
