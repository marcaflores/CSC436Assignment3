import { useFetch } from '../hooks/useFetch'
import { useEspnDay } from '../hooks/useEspnDay'
import { fetchMatches, footballDataUrl } from '../api/footballData'
import { COMPETITIONS, FOOTBALL_DATA_COMPETITIONS } from '../data/competitions'
import { addDays, formatLongDate, todayKey, toDateKey } from '../utils/dates'
import { FetchError, LoadingRows } from './FetchStatus'
import Icon from './Icon'
import PageHero from './PageHero'
import MatchList from './MatchList'

// football-data.org's codes for its six competitions; MLS and Liga MX come from ESPN below.
const COMPETITION_CODES = FOOTBALL_DATA_COMPETITIONS.map((competition) => competition.code).join(',')
const [MLS, LIGA_MX] = COMPETITIONS.filter((competition) => competition.source === 'espn')

// Every game in all eight competitions on one day, in the user's local time: one football-data.org
// request for Europe, and ESPN for MLS and Liga MX. Each source loads and fails on its own.
// `schedule.date` is null for today; the filter only narrows games already loaded.
function SchedulePage({ schedule, onScheduleChange, simulateError }) {
  const today = todayKey()
  const date = schedule.date ?? today
  const { competition } = schedule

  // The API filters by UTC date, and its dateTo is exclusive. A local day can start or end on a
  // neighbouring UTC date, so this asks for the day either side and keeps only local matches below.
  const url = footballDataUrl(
    '/matches',
    { dateFrom: addDays(date, -1), dateTo: addDays(date, 2), competitions: COMPETITION_CODES },
    { broken: simulateError },
  )
  const europe = useFetch(url, fetchMatches)
  const mls = useEspnDay(MLS, date, simulateError)
  const ligaMx = useEspnDay(LIGA_MX, date, simulateError)

  const sources = [
    { name: 'Europe', loading: europe.loading, error: europe.error, retry: europe.retry },
    { name: MLS.name, ...mls },
    { name: LIGA_MX.name, ...ligaMx },
  ]
  const loading = sources.every((source) => source.loading)
  const anyLoading = sources.some((source) => source.loading)
  const failed = sources.filter((source) => source.error)

  const dayMatches = [...(europe.data?.matches ?? []), ...mls.matches, ...ligaMx.matches].filter(
    (match) => toDateKey(new Date(match.utcDate)) === date,
  )
  const groups = COMPETITIONS.map((entry) => ({
    ...entry,
    matches: dayMatches.filter((match) => match.competition.code === entry.code),
  })).filter((group) => group.matches.length > 0)
  const visibleGroups = groups.filter((group) => competition === 'ALL' || group.code === competition)

  function goTo(nextDate) {
    onScheduleChange({ ...schedule, date: nextDate === today ? null : nextDate })
  }

  const quickDays = [
    { label: 'Yesterday', date: addDays(today, -1) },
    { label: 'Today', date: today },
    { label: 'Tomorrow', date: addDays(today, 1) },
  ]

  function renderGames() {
    if (loading) return <LoadingRows label="Loading games…" rows={6} />

    const errors = failed.map((source) => (
      <FetchError
        key={source.name}
        title={source.name === 'Europe' ? "Couldn't load the European games" : `Couldn't load ${source.name} games`}
        error={source.error}
        onRetry={source.retry}
      />
    ))
    const stillLoading = anyLoading && <LoadingRows key="loading" label="Loading more games…" rows={2} />

    if (dayMatches.length === 0) {
      return [...errors, stillLoading || <p key="none" className="empty-state">No games on this day.</p>]
    }
    if (visibleGroups.length === 0) {
      return [...errors, <p key="none" className="empty-state">No games in this competition on this day.</p>]
    }

    const games = visibleGroups.map((group) => (
      <section key={group.code} className="explore-panel" aria-labelledby={`schedule-${group.code}`}>
        <h3 id={`schedule-${group.code}`} className="explore-panel__title schedule__competition">
          <img className="schedule__emblem" src={group.emblem} alt="" />
          {group.name}
          <span className="explore-panel__count">{group.matches.length}</span>
        </h3>
        <MatchList matches={group.matches} showDate={false} simulateError={simulateError} />
      </section>
    ))
    return [...errors, ...games, stillLoading]
  }

  return (
    <main className="page schedule">
      <PageHero pageId="schedule">
        <div className="schedule__days">
          <ul className="league-tabs" aria-label="Quick days">
            {quickDays.map((day) => (
              <li key={day.label}>
                <button
                  type="button"
                  className="league-tabs__button"
                  aria-pressed={day.date === date}
                  onClick={() => goTo(day.date)}
                >
                  {day.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="schedule__picker">
            <button
              type="button"
              className="icon-button schedule__step"
              aria-label="Previous day"
              onClick={() => goTo(addDays(date, -1))}
            >
              <Icon name="chevronLeft" />
            </button>
            <input
              type="date"
              className="filter-input"
              value={date}
              onChange={(event) => event.target.value && goTo(event.target.value)}
              aria-label="Pick a date"
            />
            <button
              type="button"
              className="icon-button schedule__step"
              aria-label="Next day"
              onClick={() => goTo(addDays(date, 1))}
            >
              <Icon name="chevronRight" />
            </button>
          </div>
        </div>
      </PageHero>

      <div className="page__body">
        <div className="explore-view__intro schedule__intro">
          <div>
            <h2 className="explore-view__title">{formatLongDate(date)}</h2>
            <p className="explore-view__subtitle">
              {loading || failed.length === sources.length
                ? "Games in Europe's top leagues, the Champions League, MLS and Liga MX"
                : `${dayMatches.length} ${dayMatches.length === 1 ? 'game' : 'games'} · times in your time zone`}
            </p>
          </div>
          <select
            className="filter-select"
            value={competition}
            onChange={(event) => onScheduleChange({ ...schedule, competition: event.target.value })}
            aria-label="Competition"
          >
            <option value="ALL">All competitions</option>
            {COMPETITIONS.map((entry) => (
              <option key={entry.code} value={entry.code}>
                {entry.name}
                {!loading ? ` (${groups.find((group) => group.code === entry.code)?.matches.length ?? 0})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="schedule__groups">{renderGames()}</div>
      </div>
    </main>
  )
}

export default SchedulePage
