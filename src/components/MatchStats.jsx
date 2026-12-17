// The match stats worth comparing side by side, by ESPN's stat name. Pass completion comes as a
// fraction (0.9), so it's turned into a percentage.
const SHOWN = [
  { name: 'possessionPct', label: 'Possession', percent: true },
  { name: 'totalShots', label: 'Shots' },
  { name: 'shotsOnTarget', label: 'Shots on target' },
  { name: 'wonCorners', label: 'Corners' },
  { name: 'totalPasses', label: 'Passes' },
  { name: 'passPct', label: 'Pass accuracy', fraction: true },
  { name: 'foulsCommitted', label: 'Fouls' },
  { name: 'yellowCards', label: 'Yellow cards' },
  { name: 'redCards', label: 'Red cards' },
  { name: 'offsides', label: 'Offsides' },
  { name: 'saves', label: 'Saves' },
]

function readStat(team, name) {
  const value = Number(team?.statistics?.find((stat) => stat.name === name)?.displayValue)
  return Number.isFinite(value) ? value : null
}

function format(value, { percent, fraction }) {
  if (fraction) return `${Math.round(value * 100)}%`
  if (percent) return `${Math.round(value)}%`
  return String(value)
}

// Each row shows both numbers and a bar split by their share, so the comparison isn't made by
// colour alone.
function MatchStats({ summary }) {
  const teams = summary.boxscore?.teams ?? []
  const home = teams.find((team) => team.homeAway === 'home')
  const away = teams.find((team) => team.homeAway === 'away')

  const rows = SHOWN.map((stat) => ({ ...stat, home: readStat(home, stat.name), away: readStat(away, stat.name) })).filter(
    (row) => row.home !== null && row.away !== null,
  )

  // Before kick-off ESPN only sends a few season numbers, without possession.
  if (!rows.some((row) => row.name === 'possessionPct')) {
    return <p className="empty-state">Match stats appear once the game kicks off.</p>
  }

  return (
    <dl className="match-stats">
      {rows.map((row) => {
        const total = row.home + row.away
        const homeShare = total === 0 ? 50 : (row.home / total) * 100
        return (
          <div key={row.name} className="match-stats__row">
            <dt className="match-stats__label">{row.label}</dt>
            <dd className="match-stats__values">
              <span>{format(row.home, row)}</span>
              <span className="match-stats__bar" aria-hidden="true">
                <span className="match-stats__home" style={{ width: `${homeShare}%` }} />
              </span>
              <span>{format(row.away, row)}</span>
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

export default MatchStats
