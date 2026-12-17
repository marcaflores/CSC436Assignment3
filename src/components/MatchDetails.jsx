import { useEffect, useRef, useState } from 'react'
import { useFetch } from '../hooks/useFetch'
import {
  ESPN_LEAGUES,
  espnUrl,
  fetchScoreboard,
  fetchSummary,
  findEspnEventId,
  scoreboardDate,
} from '../api/espn'
import { FetchError, LoadingRows } from './FetchStatus'
import HeadToHead from './HeadToHead'
import Icon from './Icon'
import MatchLineups from './MatchLineups'
import MatchStats from './MatchStats'
import MatchTimeline from './MatchTimeline'

const kickoffFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

const TABS = [
  { id: 'timeline', label: 'Timeline' },
  { id: 'lineups', label: 'Lineups' },
  { id: 'stats', label: 'Stats' },
  { id: 'h2h', label: 'Head-to-head' },
]

function teamName(team) {
  return team.shortName ?? team.name
}

// One match in a dialog. The score, date and competition come from the football-data.org match
// already on screen, so they show at once. ESPN supplies the timeline, lineups and stats in two
// requests: its scoreboard, to find ESPN's id for this match, and then that match's summary.
// The summary url is null until the id is known, the same dependent-request pattern as the
// matchday panel. Head-to-head comes from football-data.org.
function MatchDetails({ match, simulateError, onClose }) {
  const dialogRef = useRef(null)
  const [tab, setTab] = useState('timeline')

  // showModal() gives the dialog its focus trap, Escape to close and a backdrop. The browser
  // puts focus back on the match that opened it when it closes.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog.open) dialog.showModal()
  }, [])

  const close = () => dialogRef.current.close()

  const league = ESPN_LEAGUES[match.competition?.code]
  // Matches from ESPN (MLS, Liga MX) already know their ESPN id, so they skip the lookup.
  const scoreboardUrl = league && !match.espnId
    ? espnUrl(league, 'scoreboard', { dates: scoreboardDate(match.utcDate) }, { broken: simulateError })
    : null
  const scoreboard = useFetch(scoreboardUrl, fetchScoreboard)
  const eventId = match.espnId ?? (scoreboard.data ? findEspnEventId(match, scoreboard.data.events) : null)
  const summaryUrl = eventId
    ? espnUrl(league, 'summary', { event: eventId }, { broken: simulateError })
    : null
  const summary = useFetch(summaryUrl, fetchSummary)

  const { fullTime, halfTime } = match.score
  const hasScore = fullTime.home !== null && fullTime.away !== null
  const venue = summary.data?.gameInfo?.venue?.fullName
  const attendance = summary.data?.gameInfo?.attendance

  function renderEspnTab(render) {
    if (!league) return <p className="empty-state">ESPN doesn't cover this competition.</p>
    if (scoreboard.loading || summary.loading) return <LoadingRows label="Loading match details…" rows={4} />
    if (scoreboard.error) {
      return <FetchError title="Couldn't find this match on ESPN" error={scoreboard.error} onRetry={scoreboard.retry} />
    }
    if (!eventId) return <p className="empty-state">ESPN doesn't list this match, so there are no details yet.</p>
    if (summary.error) {
      return <FetchError title="Couldn't load the match details" error={summary.error} onRetry={summary.retry} />
    }
    return render(summary.data)
  }

  return (
    // A click on the dark backdrop lands on the dialog element itself, so that closes it too.
    <dialog
      ref={dialogRef}
      className="match-dialog"
      aria-labelledby="match-dialog-title"
      onClose={onClose}
      onClick={(event) => event.target === dialogRef.current && close()}
    >
      <div className="match-dialog__panel">
        <div className="match-dialog__top">
          <p className="match-dialog__competition">
            {match.competition?.name}
            {match.matchday ? ` · Matchday ${match.matchday}` : ''}
          </p>
          <button type="button" className="icon-button" aria-label="Close match details" onClick={close}>
            <Icon name="close" />
          </button>
        </div>

        <div className="match-dialog__scoreline">
          <div className="match-dialog__team">
            <img src={match.homeTeam.crest} alt="" />
            <span>{teamName(match.homeTeam)}</span>
          </div>
          <div className="match-dialog__score">
            <h2 id="match-dialog-title" className="visually-hidden">
              {teamName(match.homeTeam)} versus {teamName(match.awayTeam)}
            </h2>
            <span className="match-dialog__goals">
              {hasScore ? `${fullTime.home} – ${fullTime.away}` : 'vs'}
            </span>
            {halfTime?.home !== null && halfTime?.home !== undefined && (
              <span className="match-dialog__half">
                Half-time {halfTime.home} – {halfTime.away}
              </span>
            )}
          </div>
          <div className="match-dialog__team">
            <img src={match.awayTeam.crest} alt="" />
            <span>{teamName(match.awayTeam)}</span>
          </div>
        </div>

        <p className="match-dialog__meta">
          {kickoffFormat.format(new Date(match.utcDate))}
          {venue && ` · ${venue}`}
          {attendance ? ` · ${attendance.toLocaleString()} fans` : ''}
          {match.referees?.[0]?.name && ` · Referee ${match.referees[0].name}`}
        </p>

        <div className="match-dialog__tabs" role="tablist" aria-label="Match details">
          {TABS.map((entry) => (
            <button
              key={entry.id}
              type="button"
              role="tab"
              id={`match-tab-${entry.id}`}
              aria-selected={tab === entry.id}
              aria-controls="match-tab-panel"
              className="chip"
              onClick={() => setTab(entry.id)}
            >
              {entry.label}
            </button>
          ))}
        </div>

        <div id="match-tab-panel" role="tabpanel" aria-labelledby={`match-tab-${tab}`} className="match-dialog__body">
          {tab === 'timeline' && renderEspnTab((data) => <MatchTimeline summary={data} />)}
          {tab === 'lineups' && renderEspnTab((data) => <MatchLineups summary={data} />)}
          {tab === 'stats' && renderEspnTab((data) => <MatchStats summary={data} />)}
          {tab === 'h2h' && <HeadToHead match={match} summary={summary.data} simulateError={simulateError} />}
        </div>
      </div>
    </dialog>
  )
}

export default MatchDetails
