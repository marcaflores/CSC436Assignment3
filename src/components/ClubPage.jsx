import { useState } from 'react'
import { ageFrom, groupSquad } from '../api/footballData'
import { normalize } from '../utils/normalize'
import { FetchError, LoadingRows } from './FetchStatus'
import FollowButton from './FollowButton'
import MatchList from './MatchList'
import PlayerAvatar from './PlayerAvatar'

const RECENT_COUNT = 5
const UPCOMING_COUNT = 3

function ordinal(number) {
  const suffixes = { one: 'st', two: 'nd', few: 'rd', other: 'th' }
  return `${number}${suffixes[new Intl.PluralRules('en', { type: 'ordinal' }).select(number)]}`
}

// One club: its place in the table (already loaded, so free), its games and its current squad.
// The requests live in ClubView (football-data.org) or EspnClubView, which pass `team`
// ({ data: { coach, venue, founded, clubColors, squad }, … }) and `matches` ({ data: { matches }, … })
// in football-data.org's shapes. club.seasonText says which table the position is from.
function ClubPage({ club, team, matches, simulateError, headingRef }) {
  const [search, setSearch] = useState('')
  const { standing, seasonText, isPastSeason } = club

  function renderInfo() {
    if (team.loading) return <LoadingRows label="Loading club info…" rows={2} />
    if (team.error) return null // The squad panel below shows the error and the retry.

    const facts = [
      ['Coach', team.data.coach?.name],
      ['Stadium', team.data.venue],
      ['Founded', team.data.founded],
      ['Colours', team.data.clubColors],
    ].filter(([, value]) => value)

    return (
      <dl className="club-facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    )
  }

  function renderMatches() {
    if (matches.loading) return <LoadingRows label="Loading games…" rows={4} />
    if (matches.error) {
      return <FetchError title="Couldn't load games" error={matches.error} onRetry={matches.retry} />
    }

    const played = matches.data.matches.filter((match) => match.status === 'FINISHED')
    const upcoming = matches.data.matches.filter((match) =>
      ['SCHEDULED', 'TIMED', 'IN_PLAY', 'PAUSED'].includes(match.status),
    )

    return (
      <>
        <h4 className="explore-panel__subtitle">
          {isPastSeason ? `Last games of ${seasonText}` : 'Recent results'}
        </h4>
        {played.length === 0 ? (
          <p className="empty-state">No games played yet.</p>
        ) : (
          <MatchList
            matches={played.slice(-RECENT_COUNT).reverse()}
            showCompetition
            simulateError={simulateError}
          />
        )}
        {!isPastSeason && (
          <>
            <h4 className="explore-panel__subtitle">Next up</h4>
            {upcoming.length === 0 ? (
              <p className="empty-state">No games scheduled.</p>
            ) : (
              <MatchList
                matches={upcoming.slice(0, UPCOMING_COUNT)}
                showCompetition
                simulateError={simulateError}
              />
            )}
          </>
        )}
      </>
    )
  }

  function renderSquad() {
    if (team.loading) return <LoadingRows label="Loading squad…" rows={8} />
    if (team.error) {
      return <FetchError title="Couldn't load the club" error={team.error} onRetry={team.retry} />
    }

    const squad = team.data.squad ?? []
    if (squad.length === 0) return <p className="empty-state">No squad listed for {club.name}.</p>

    // Filters the squad already loaded, so typing never sends a request.
    const query = normalize(search.trim())
    const groups = groupSquad(squad.filter((player) => normalize(player.name).includes(query)))

    return (
      <>
        <input
          type="search"
          className="filter-input"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search squad"
          aria-label={`Search ${club.shortName ?? club.name} players`}
        />
        {groups.length === 0 ? (
          <p className="empty-state">No players match your search.</p>
        ) : (
          <div className="club-squad">
            {groups.map((group) => (
              <div key={group.code} className="explore-panel">
                <h3 className="explore-panel__title">
                  {group.title} <span className="explore-panel__count">{group.players.length}</span>
                </h3>
                <ul className="club-squad__list">
                  {group.players.map((player) => {
                    const age = ageFrom(player.dateOfBirth)
                    return (
                      <li key={player.id} className="club-squad__row">
                        {/* No photos on football-data.org, so this shows initials. */}
                        <PlayerAvatar player={player} size="sm" />
                        <div className="club-squad__info">
                          <p className="club-squad__name">{player.name}</p>
                          <p className="club-squad__meta">
                            {[age && `${age} yrs`, player.nationality]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </div>
            ))}
          </div>
        )}
      </>
    )
  }

  const name = club.shortName ?? club.name

  return (
    <section className="explore-view" aria-labelledby="explore-heading">
      <div className="club-hero">
        <div className="club-hero__top">
          <div className="explore-view__heading">
            <span className="explore-view__emblem explore-view__emblem--club">
              <img src={club.crest} alt="" />
            </span>
            <div>
              <h2 id="explore-heading" className="explore-view__title" ref={headingRef} tabIndex={-1}>
                {name}
              </h2>
              <p className="explore-view__subtitle">
                {isPastSeason ? 'Finished ' : ''}
                {ordinal(standing.position)} in {seasonText}
              </p>
            </div>
          </div>
          {/* Past seasons are a look back, so following is only offered for this season. */}
          {!isPastSeason && <FollowButton club={club} />}
        </div>

        <dl className="stat-strip">
          <div>
            <dt>Position</dt>
            <dd>{ordinal(standing.position)}</dd>
          </div>
          <div>
            <dt>Points</dt>
            <dd>{standing.points}</dd>
          </div>
          <div>
            <dt>Record</dt>
            <dd>
              {standing.won}-{standing.draw}-{standing.lost}
            </dd>
          </div>
          <div>
            <dt>Goals</dt>
            <dd>
              {standing.goalsFor}:{standing.goalsAgainst}
            </dd>
          </div>
        </dl>

        {renderInfo()}
      </div>

      <div className="club-view">
        <div className="explore-panel">
          <h3 className="explore-panel__title">Games</h3>
          {renderMatches()}
        </div>
        <div className="club-view__squad">
          <h3 className="explore-view__section-title">Squad</h3>
          {/* football-data.org only has the current squad, not past seasons' squads. */}
          {isPastSeason && <p className="scout-note">This is {name}'s current squad.</p>}
          {renderSquad()}
          <p className="scout-note">
            To add {name} players to your squad, scout them in the Team Builder, which has their
            photos and ratings.
          </p>
        </div>
      </div>
    </section>
  )
}

export default ClubPage
