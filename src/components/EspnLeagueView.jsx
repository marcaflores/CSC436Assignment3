import { useFetch } from '../hooks/useFetch'
import {
  ESPN_LEAGUES,
  espnStandingsUrl,
  espnStatsUrl,
  espnUrl,
  fetchEspnStandings,
  fetchLeaders,
  fetchScoreboard,
  toMatches,
  toScorers,
  toTableRows,
} from '../api/espn'
import { FetchError, LoadingRows } from './FetchStatus'
import MatchList from './MatchList'
import StandingsTable from './StandingsTable'
import TopScorers from './TopScorers'

// A league football-data.org doesn't cover (MLS, Liga MX), from ESPN: its table (one per group,
// like MLS's two conferences), the latest games and the top scorers. Three requests. Each one is
// turned into football-data.org's shape, so the same table, list and scorer panels show it.
function EspnLeagueView({ competition, simulateError, onOpenClub, headingRef }) {
  const league = ESPN_LEAGUES[competition.code]
  const broken = { broken: simulateError }

  const standings = useFetch(espnStandingsUrl(league, broken), fetchEspnStandings)
  const games = useFetch(espnUrl(league, 'scoreboard', {}, broken), fetchScoreboard)
  const leaders = useFetch(espnStatsUrl(league, broken), fetchLeaders)

  const groups = standings.data?.children ?? []
  const scorers = { ...leaders, data: leaders.data ? toScorers(leaders.data) : null }

  function renderTables() {
    if (standings.loading || standings.error) {
      return <StandingsTable competition={competition} standings={standings} onOpenClub={onOpenClub} />
    }
    if (groups.length === 0) return <p className="empty-state">No table yet for {competition.name}.</p>

    return groups.map((group) => (
      <StandingsTable
        key={group.id ?? group.name}
        competition={competition}
        title={group.name}
        standings={{ ...standings, data: { standings: [{ type: 'TOTAL', table: toTableRows(group) }] } }}
        onOpenClub={(club) =>
          onOpenClub({ ...club, source: 'espn', seasonText: group.name, isPastSeason: false })
        }
      />
    ))
  }

  function renderGames() {
    if (games.loading) return <LoadingRows label="Loading games…" rows={4} />
    if (games.error) return <FetchError title="Couldn't load the games" error={games.error} onRetry={games.retry} />
    const matches = toMatches(games.data.events, competition)
    if (matches.length === 0) return <p className="empty-state">No games listed right now.</p>
    return <MatchList matches={matches} simulateError={simulateError} />
  }

  return (
    <section className="explore-view" aria-labelledby="explore-heading">
      <div className="explore-view__intro explore-view__intro--league">
        <div className="explore-view__heading">
          <span className="explore-view__emblem">
            <img src={competition.emblem} alt="" />
          </span>
          <div>
            <h2 id="explore-heading" className="explore-view__title" ref={headingRef} tabIndex={-1}>
              {competition.name}
            </h2>
            <p className="explore-view__subtitle">
              {groups.length > 0 ? groups.map((group) => group.name).join(' · ') : 'This season'} · from
              ESPN · pick a club to see more
            </p>
          </div>
        </div>
      </div>

      <div className="league-view">
        <div className="league-view__side">{renderTables()}</div>
        <div className="league-view__side">
          <div className="explore-panel">
            <h3 className="explore-panel__title">Latest games</h3>
            {renderGames()}
          </div>
          <TopScorers request={scorers} />
        </div>
      </div>
    </section>
  )
}

export default EspnLeagueView
