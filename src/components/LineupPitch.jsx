import Icon from './Icon'
import { playerEvents } from './playerEvents'

// How far up the pitch a position code sits, from ESPN's abbreviations: G, RB, CD-L, DM, LM, AM-R, F…
function depthOf(code = '') {
  if (code === 'G') return 0
  if (/^(L|R)?(B|WB)$|^CD|^SW/.test(code)) return 1
  if (/^DM/.test(code)) return 2
  if (/^(LM|RM|CM|M)/.test(code)) return 3
  if (/^AM|^(LW|RW)$/.test(code)) return 4
  return 5
}

// Left to right, from the team's own point of view.
function sideOf(code = '') {
  if (/^L/.test(code) && !/-/.test(code)) return -2
  if (/-L$/.test(code)) return -1
  if (/-R$/.test(code)) return 1
  if (/^R/.test(code) && !/-/.test(code)) return 2
  return 0
}

// Splits a team's starters into rows of its formation ("4-2-3-1" → GK, then 4, 2, 3 and 1),
// deepest first. Returns null when the formation and the players don't line up, so the
// dialog shows just the lists rather than a wrong picture.
function formationRows(team) {
  const counts = (team.formation ?? '').split('-').map(Number)
  const starters = (team.roster ?? []).filter((player) => player.starter)
  if (counts.length < 2 || counts.some((count) => !count) || starters.length !== 11) return null
  if (counts.reduce((sum, count) => sum + count, 0) !== 10) return null

  const keeper = starters.filter((player) => player.position?.abbreviation === 'G')
  if (keeper.length !== 1) return null

  const outfield = starters
    .filter((player) => player !== keeper[0])
    .sort((a, b) => depthOf(a.position?.abbreviation) - depthOf(b.position?.abbreviation))

  const rows = [keeper]
  let start = 0
  for (const count of counts) {
    rows.push(
      outfield
        .slice(start, start + count)
        .sort((a, b) => sideOf(a.position?.abbreviation) - sideOf(b.position?.abbreviation)),
    )
    start += count
  }
  return rows
}

// Shirt numbers in the team's colour, with text that stays readable on it.
function shirtColors(hex) {
  const value = /^[0-9a-f]{6}$/i.test(hex ?? '') ? hex : '15803d'
  const [r, g, b] = value.match(/../g).map((part) => parseInt(part, 16) / 255)
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55
  return { background: `#${value}`, color: light ? '#0b1f14' : '#fff' }
}

function surname(name) {
  const parts = name.split(' ')
  return parts.length > 1 ? parts.slice(1).join(' ') : name
}

// Both starting elevens on one pitch: home in the bottom half attacking up, away in the top
// half attacking down (so the away team's left is on the right). The lists below the pitch
// carry the same information for screen readers, so the picture itself is labelled as one image.
function LineupPitch({ teams, colors }) {
  const placed = teams
    .map((team) => ({ team, rows: formationRows(team) }))
    .filter((entry) => entry.rows)
  if (placed.length === 0) return null

  const label = placed.map(({ team }) => `${team.team.displayName} ${team.formation}`).join(' and ')

  return (
    <div className="lineup-pitch" role="img" aria-label={`Starting lineups on the pitch: ${label}`}>
      <div className="lineup-pitch__markings" aria-hidden="true">
        <span className="lineup-pitch__halfway" />
        <span className="lineup-pitch__circle" />
        <span className="lineup-pitch__box lineup-pitch__box--top" />
        <span className="lineup-pitch__box lineup-pitch__box--bottom" />
      </div>

      {placed.map(({ team, rows }) => {
        const isHome = team.homeAway === 'home'
        const shirt = shirtColors(colors[team.team.id])

        return rows.map((row, rowIndex) =>
          row.map((player, index) => {
            // Rows run from the goal line (6%) to just short of halfway (44%) in each half.
            const depth = 6 + (rowIndex / (rows.length - 1)) * 38
            const across = ((index + 1) / (row.length + 1)) * 100
            const { subMinute, goals, yellow, red } = playerEvents(player)

            return (
              <div
                key={player.athlete.id}
                className="lineup-pitch__player"
                style={{
                  top: `${isHome ? 100 - depth : depth}%`,
                  left: `${isHome ? across : 100 - across}%`,
                }}
                aria-hidden="true"
              >
                <span className="lineup-pitch__shirt" style={shirt}>
                  {player.jersey}
                  {goals > 0 && (
                    <span className="lineup-pitch__badge lineup-pitch__badge--goal">
                      <Icon name="ball" size={10} />
                      {goals > 1 && goals}
                    </span>
                  )}
                  {(yellow || red) && (
                    <span className={`lineup-pitch__card lineup-pitch__card--${red ? 'red' : 'yellow'}`} />
                  )}
                </span>
                <span className="lineup-pitch__name">{surname(player.athlete.displayName)}</span>
                {subMinute && (
                  <span className="lineup-pitch__sub">
                    <Icon name="arrowDown" size={10} />
                    {subMinute}
                  </span>
                )}
              </div>
            )
          }),
        )
      })}
    </div>
  )
}

export default LineupPitch
