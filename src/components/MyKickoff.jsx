import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { useFollows } from '../hooks/useFollows'
import { useSavedTeams } from '../hooks/useSavedTeams'
import { FetchError, LoadingRows } from './FetchStatus'
import FollowedClubCard from './FollowedClubCard'
import Icon from './Icon'

function averageRating(players) {
  if (players.length === 0) return null
  return Math.round(players.reduce((sum, player) => sum + player.rating, 0) / players.length)
}

// The signed-in user's own page: the clubs they follow, their saved teams, and their account.
function MyKickoff({ simulateError }) {
  const auth = useAuth()
  const follows = useFollows()
  const saved = useSavedTeams()
  const [unfollowError, setUnfollowError] = useState(null)

  async function handleUnfollow(key) {
    setUnfollowError(await follows.unfollow(key))
  }

  function renderClubs() {
    if (follows.loading) return <LoadingRows label="Loading the clubs you follow…" rows={3} />
    if (follows.error) {
      return <FetchError title="Couldn't load the clubs you follow" error={follows.error} onRetry={follows.retry} />
    }
    if (follows.follows.length === 0) {
      return (
        <p className="empty-state">
          You don&apos;t follow any clubs yet. Open a club in <a href="#explore">Explore</a> and press
          Follow.
        </p>
      )
    }
    return (
      <ul className="followed-clubs">
        {follows.follows.map((follow) => (
          <FollowedClubCard
            key={follow.club_id}
            follow={follow}
            simulateError={simulateError}
            onUnfollow={handleUnfollow}
          />
        ))}
      </ul>
    )
  }

  function renderTeams() {
    if (saved.loading) return <LoadingRows label="Loading your teams…" rows={2} />
    if (saved.error) return <FetchError title="Couldn't load your teams" error={saved.error} onRetry={saved.retry} />
    if (saved.teams.length === 0) {
      return (
        <p className="empty-state">
          No saved teams yet. Build one in the <a href="#builder">Team Builder</a>.
        </p>
      )
    }
    return (
      <ul className="teams-list">
        {saved.teams.map((team) => (
          <li key={team.id}>
            <a className="teams-list__item" href="#builder">
              <span className="teams-list__name">{team.name}</span>
              <span className="teams-list__meta">
                {team.players.length} {team.players.length === 1 ? 'player' : 'players'}
                {averageRating(team.players) !== null && ` · avg ${averageRating(team.players)}`}
              </span>
            </a>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className="my-page">
      <section className="my-page__clubs" aria-labelledby="my-clubs-title">
        <h2 id="my-clubs-title" className="panel-title">
          Your clubs
        </h2>
        {unfollowError && (
          <p className="fetch-error account-form__error" role="alert">
            <Icon name="alert" size={18} /> {unfollowError}
          </p>
        )}
        {renderClubs()}
      </section>

      <aside className="my-page__side">
        <div className="account-card my-page__account">
          <span className="account-card__avatar" aria-hidden="true">
            {auth.username.slice(0, 2).toUpperCase()}
          </span>
          <p className="account-card__name">
            Signed in as <strong>{auth.username}</strong>
          </p>
          <button type="button" className="btn btn--outline" onClick={auth.signOut}>
            Sign out
          </button>
        </div>

        <section className="teams-sidebar" aria-labelledby="my-teams-title">
          <h2 id="my-teams-title" className="panel-title">
            Your teams
          </h2>
          {renderTeams()}
        </section>
      </aside>
    </div>
  )
}

export default MyKickoff
