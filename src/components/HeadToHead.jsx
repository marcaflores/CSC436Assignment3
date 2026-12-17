import { useFetch } from '../hooks/useFetch'
import { fetchHeadToHead, footballDataUrl } from '../api/footballData'
import { FetchError, LoadingRows } from './FetchStatus'

const dateFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

const RESULT_LABELS = { W: 'Won', D: 'Drew', L: 'Lost' }

// Past meetings from football-data.org (free on its plan), plus each club's last five results
// from the ESPN summary the dialog already loaded, when it has arrived.
function HeadToHead({ match, summary, simulateError }) {
  // Past meetings come from football-data.org, so ESPN-only leagues (MLS, Liga MX) just show form.
  const url = match.espnId
    ? null
    : footballDataUrl(`/matches/${match.id}/head2head`, { limit: 10 }, { broken: simulateError })
  const { data, loading, error, retry } = useFetch(url, fetchHeadToHead)

  const form = summary?.lastFiveGames ?? []

  function renderMeetings() {
    if (match.espnId) {
      return <p className="empty-state">Past meetings aren't available for {match.competition?.name}.</p>
    }
    if (loading) return <LoadingRows label="Loading head-to-head…" rows={4} />
    if (error) return <FetchError title="Couldn't load the head-to-head" error={error} onRetry={retry} />

    // The list includes this match itself; only finished meetings count as history.
    const meetings = data.matches.filter((meeting) => meeting.id !== match.id && meeting.status === 'FINISHED')
    if (meetings.length === 0) return <p className="empty-state">These clubs haven't met recently.</p>

    // Count wins by club id, so it doesn't matter who was at home in each meeting.
    const tally = { home: 0, draws: 0, away: 0 }
    for (const meeting of meetings) {
      const { home, away } = meeting.score.fullTime
      if (home === away) tally.draws += 1
      else {
        const winnerId = home > away ? meeting.homeTeam.id : meeting.awayTeam.id
        tally[winnerId === match.homeTeam.id ? 'home' : 'away'] += 1
      }
    }

    return (
      <>
        <dl className="stat-strip h2h__tally">
          <div>
            <dt>{match.homeTeam.shortName ?? match.homeTeam.name} wins</dt>
            <dd>{tally.home}</dd>
          </div>
          <div>
            <dt>Draws</dt>
            <dd>{tally.draws}</dd>
          </div>
          <div>
            <dt>{match.awayTeam.shortName ?? match.awayTeam.name} wins</dt>
            <dd>{tally.away}</dd>
          </div>
        </dl>
        <h3 className="explore-panel__subtitle">Last {meetings.length} meetings</h3>
        <ul className="h2h__list">
          {meetings.map((meeting) => (
            <li key={meeting.id} className="h2h__meeting">
              <span className="h2h__date">{dateFormat.format(new Date(meeting.utcDate))}</span>
              <span className="h2h__result">
                {meeting.homeTeam.shortName ?? meeting.homeTeam.name}{' '}
                <strong>
                  {meeting.score.fullTime.home}–{meeting.score.fullTime.away}
                </strong>{' '}
                {meeting.awayTeam.shortName ?? meeting.awayTeam.name}
              </span>
              <span className="h2h__competition">{meeting.competition?.name}</span>
            </li>
          ))}
        </ul>
      </>
    )
  }

  return (
    <div className="h2h">
      {renderMeetings()}

      {form.length > 0 && (
        <>
          <h3 className="explore-panel__subtitle">Recent form</h3>
          <ul className="h2h__form">
            {form.map((team) => (
              <li key={team.team?.id} className="h2h__form-team">
                <span className="h2h__form-name">{team.team?.displayName}</span>
                <span className="h2h__form-results">
                  {(team.events ?? []).map((event) => (
                    <span
                      key={event.id}
                      className={`form-chip form-chip--${event.gameResult}`}
                      title={`${RESULT_LABELS[event.gameResult] ?? event.gameResult} ${event.score}`}
                    >
                      {event.gameResult}
                      <span className="visually-hidden"> ({event.score})</span>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

export default HeadToHead
