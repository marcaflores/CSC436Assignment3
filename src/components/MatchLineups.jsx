import Icon from './Icon'
import LineupPitch from './LineupPitch'
import { playerEvents } from './playerEvents'

// "▲ 69'" for a substitute who came on, "▼ 61'" for a player who went off. The arrow and colour
// are backed up by hidden text, so the meaning doesn't rest on colour alone.
function SubMarker({ player }) {
  const { subMinute } = playerEvents(player)
  if (!subMinute) return null
  const cameOn = !player.starter

  return (
    <span className={`lineups__sub lineups__sub--${cameOn ? 'on' : 'off'}`}>
      <Icon name={cameOn ? 'arrowUp' : 'arrowDown'} size={14} />
      {subMinute}
      <span className="visually-hidden">{cameOn ? ' came on' : ' went off'}</span>
    </span>
  )
}

function PlayerRow({ player, showPosition }) {
  return (
    <li className="lineups__player">
      <span className="lineups__number">{player.jersey}</span>
      <span className="lineups__name">{player.athlete.displayName}</span>
      <SubMarker player={player} />
      {showPosition && <span className="lineups__position">{player.position?.abbreviation}</span>}
    </li>
  )
}

// Both teams on a pitch in their formations, then each team's starting eleven and bench as lists.
function MatchLineups({ summary }) {
  const teams = (summary.rosters ?? []).filter((team) => Array.isArray(team.roster))
  if (teams.length === 0) {
    return <p className="empty-state">Lineups usually appear about an hour before kick-off.</p>
  }

  // Home team first, whatever order ESPN sends them in.
  const ordered = [...teams].sort((a, b) => Number(b.homeAway === 'home') - Number(a.homeAway === 'home'))
  const colors = Object.fromEntries(
    summary.header.competitions[0].competitors.map((competitor) => [competitor.team.id, competitor.team.color]),
  )

  return (
    <div className="lineups-view">
      <LineupPitch teams={ordered} colors={colors} />

      <div className="lineups">
        {ordered.map((team) => {
          const starters = team.roster
            .filter((player) => player.starter)
            .sort((a, b) => Number(a.formationPlace) - Number(b.formationPlace))
          const bench = team.roster.filter((player) => !player.starter)

          return (
            <section key={team.team.id} className="lineups__team" aria-label={`${team.team.displayName} lineup`}>
              <h3 className="lineups__title">
                {team.team.displayName}
                {team.formation && <span className="lineups__formation">{team.formation}</span>}
              </h3>
              <ul className="lineups__list">
                {starters.map((player) => (
                  <PlayerRow key={player.athlete.id} player={player} showPosition />
                ))}
              </ul>
              {bench.length > 0 && (
                <>
                  <h4 className="explore-panel__subtitle">Bench</h4>
                  <ul className="lineups__list lineups__list--bench">
                    {bench.map((player) => (
                      <PlayerRow key={player.athlete.id} player={player} />
                    ))}
                  </ul>
                </>
              )}
            </section>
          )
        })}
      </div>
    </div>
  )
}

export default MatchLineups
