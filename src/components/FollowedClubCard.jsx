import { useState } from 'react'
import { useFetch } from '../hooks/useFetch'
import { currentStartYear, fetchMatches, footballDataUrl } from '../api/footballData'
import { ESPN_LEAGUES, espnUrl, fetchNews, fetchTeamSchedule, toMatches } from '../api/espn'
import { COMPETITIONS } from '../data/competitions'
import { normalize } from '../utils/normalize'
import { FetchError, LoadingRows } from './FetchStatus'
import Icon from './Icon'
import MatchList from './MatchList'

const UPCOMING = ['SCHEDULED', 'TIMED', 'IN_PLAY', 'PAUSED']
const HEADLINES = 2

// Words that pick a club out of a headline: its short name, and its name without "FC".
function clubWords(follow) {
  return [follow.short_name, follow.name.replace(/\b(A?FC|CF|SC)\b/g, '').trim()]
    .filter(Boolean)
    .map(normalize)
}

// One followed club: its latest result and next game (each opens the match details), and the
// latest ESPN headlines that mention it. The games use the same urls as its club page and the
// headlines the same as the News page, so anything already opened there comes from the cache.
function FollowedClubCard({ follow, simulateError, onUnfollow }) {
  const [source, id] = follow.club_id.split(':')
  const competition = COMPETITIONS.find((entry) => entry.code === follow.competition)
  const league = ESPN_LEAGUES[follow.competition]
  const broken = { broken: simulateError }
  const [pending, setPending] = useState(false)

  const gamesUrl =
    source === 'espn'
      ? espnUrl(league, `teams/${id}/schedule`, {}, broken)
      : footballDataUrl(`/teams/${id}/matches`, { season: currentStartYear() }, broken)
  const games = useFetch(gamesUrl, source === 'espn' ? fetchTeamSchedule : fetchMatches)
  const news = useFetch(league ? espnUrl(league, 'news', { limit: 30 }, broken) : null, fetchNews)

  const matches = !games.data
    ? []
    : source === 'espn'
      ? toMatches(games.data.events, competition)
      : games.data.matches
  const lastResult = matches.filter((match) => match.status === 'FINISHED').at(-1)
  const nextGame = matches.find((match) => UPCOMING.includes(match.status))

  const words = clubWords(follow)
  const headlines = (news.data?.articles ?? [])
    .filter((article) => {
      const text = normalize(`${article.headline} ${article.description ?? ''}`)
      return words.some((word) => text.includes(word))
    })
    .slice(0, HEADLINES)

  const name = follow.short_name ?? follow.name

  async function handleUnfollow() {
    setPending(true)
    await onUnfollow(follow.club_id)
    setPending(false)
  }

  function renderGames() {
    if (games.loading) return <LoadingRows label={`Loading ${name} games…`} rows={2} />
    if (games.error) return <FetchError title="Couldn't load the games" error={games.error} onRetry={games.retry} />
    return (
      <>
        <h4 className="explore-panel__subtitle">Last result</h4>
        {lastResult ? (
          <MatchList matches={[lastResult]} showCompetition simulateError={simulateError} />
        ) : (
          <p className="empty-state">No games played yet.</p>
        )}
        <h4 className="explore-panel__subtitle">Next up</h4>
        {nextGame ? (
          <MatchList matches={[nextGame]} showCompetition simulateError={simulateError} />
        ) : (
          <p className="empty-state">No games scheduled.</p>
        )}
      </>
    )
  }

  return (
    <li className="explore-panel followed-club">
      <div className="followed-club__top">
        <span className="explore-view__emblem">{follow.crest && <img src={follow.crest} alt="" />}</span>
        <div className="followed-club__title">
          <h3 className="followed-club__name">{name}</h3>
          <p className="followed-club__league">{competition?.name}</p>
        </div>
        <button
          type="button"
          className="icon-button"
          aria-label={`Unfollow ${name}`}
          title="Unfollow"
          disabled={pending}
          onClick={handleUnfollow}
        >
          <Icon name="close" />
        </button>
      </div>

      {renderGames()}

      {headlines.length > 0 && (
        <>
          <h4 className="explore-panel__subtitle">In the news</h4>
          <ul className="followed-club__news">
            {headlines.map((article) => (
              <li key={article.id}>
                <a href={article.links?.web?.href} target="_blank" rel="noopener noreferrer">
                  {article.headline}
                  <span className="visually-hidden"> (opens ESPN in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </li>
  )
}

export default FollowedClubCard
