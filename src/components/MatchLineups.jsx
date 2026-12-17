// Both teams' starting elevens with their formation, then the bench.
function MatchLineups({ summary }) {
  const teams = (summary.rosters ?? []).filter((team) => Array.isArray(team.roster))
  if (teams.length === 0) {
    return <p className="empty-state">Lineups usually appear about an hour before kick-off.</p>
  }

  // Home team first, whatever order ESPN sends them in.
  const ordered = [...teams].sort((a, b) => Number(b.homeAway === 'home') - Number(a.homeAway === 'home'))

  return (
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
                <li key={player.athlete.id} className="lineups__player">
                  <span className="lineups__number">{player.jersey}</span>
                  <span className="lineups__name">{player.athlete.displayName}</span>
                  <span className="lineups__position">{player.position?.abbreviation}</span>
                </li>
              ))}
            </ul>
            {bench.length > 0 && (
              <>
                <h4 className="explore-panel__subtitle">Bench</h4>
                <ul className="lineups__list lineups__list--bench">
                  {bench.map((player) => (
                    <li key={player.athlete.id} className="lineups__player">
                      <span className="lineups__number">{player.jersey}</span>
                      <span className="lineups__name">{player.athlete.displayName}</span>
                      {player.subbedIn && <span className="lineups__on">Came on</span>}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}

export default MatchLineups
