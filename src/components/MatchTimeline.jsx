import Icon from './Icon'

// ESPN event types worth showing. Goals come as "goal", "goal---header", "penalty---scored" and so
// on, so they're matched by what the type contains.
function kindOf(type = '') {
  if (type.includes('own-goal')) return 'own-goal'
  if (type.includes('goal') || type === 'penalty---scored') return 'goal'
  if (type === 'yellow-card') return 'yellow'
  if (type.includes('red-card')) return 'red'
  if (type === 'substitution') return 'sub'
  if (type === 'halftime') return 'break'
  return null
}

const LABELS = { goal: 'Goal', 'own-goal': 'Own goal', yellow: 'Yellow card', red: 'Red card', sub: 'Substitution' }

// The player names an event is about, written for this list rather than ESPN's long sentences.
function describe(kind, event) {
  const [first, second] = (event.participants ?? []).map((participant) => participant.athlete?.displayName)
  if (kind === 'sub') {
    // "Substitution, Arsenal. Viktor Gyökeres replaces Kai Havertz." → "Viktor Gyökeres replaces Kai Havertz"
    return (event.text ?? '').replace(/^Substitution, [^.]+\.\s*/, '').replace(/\.$/, '')
  }
  if (kind === 'goal' && second) return `${first} (assist ${second})`
  return first ?? event.shortText ?? ''
}

function TimelineIcon({ kind }) {
  if (kind === 'yellow' || kind === 'red') return <span className={`timeline__card timeline__card--${kind}`} aria-hidden="true" />
  if (kind === 'sub') return <Icon name="swap" size={16} />
  return <Icon name="ball" size={16} />
}

function MatchTimeline({ summary }) {
  const homeId = summary.header.competitions[0].competitors.find((team) => team.homeAway === 'home')?.id
  const events = (summary.keyEvents ?? [])
    .map((event) => ({ event, kind: kindOf(event.type?.type) }))
    .filter(({ kind }) => kind)

  if (events.length === 0) {
    return <p className="empty-state">The timeline starts at kick-off: goals, cards and substitutions appear here.</p>
  }

  return (
    <ol className="timeline">
      {events.map(({ event, kind }) =>
        kind === 'break' ? (
          <li key={event.id} className="timeline__break">
            Half-time
          </li>
        ) : (
          <li
            key={event.id}
            className={`timeline__event timeline__event--${event.team?.id === homeId ? 'home' : 'away'}`}
          >
            <span className="timeline__minute">{event.clock?.displayValue}</span>
            <span className={`timeline__icon timeline__icon--${kind}`}>
              <TimelineIcon kind={kind} />
            </span>
            <span className="timeline__text">
              <span className="visually-hidden">{LABELS[kind]}, {event.team?.displayName}: </span>
              {describe(kind, event)}
            </span>
          </li>
        ),
      )}
    </ol>
  )
}

export default MatchTimeline
