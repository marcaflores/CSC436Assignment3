import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { clubKey, useFollows } from '../hooks/useFollows'
import Icon from './Icon'

// Follow or unfollow a club, for the My KickoffFC page. Signed out, it links to signing in.
function FollowButton({ club }) {
  const auth = useAuth()
  const { isFollowing, follow, unfollow, loading } = useFollows()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState(null)

  if (!auth.enabled || auth.checking) return null
  if (!auth.user) {
    return (
      <a className="btn btn--outline follow-button" href="#account">
        <Icon name="heart" size={18} /> Sign in to follow
      </a>
    )
  }

  const key = clubKey(club)
  const following = isFollowing(key)
  const name = club.shortName ?? club.name

  async function toggle() {
    setPending(true)
    setError(null)
    const message = following ? await unfollow(key) : await follow(club)
    setPending(false)
    if (message) setError(message)
  }

  return (
    <div className="follow">
      <button
        type="button"
        className={`btn follow-button ${following ? 'btn--primary' : 'btn--outline'}`}
        aria-pressed={following}
        aria-label={following ? `Following ${name}. Unfollow` : `Follow ${name}`}
        disabled={loading || pending}
        onClick={toggle}
      >
        <Icon name={following ? 'check' : 'heart'} size={18} />
        {following ? 'Following' : 'Follow'}
      </button>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

export default FollowButton
