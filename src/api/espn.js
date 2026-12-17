// ESPN's site API. ESPN doesn't document or support it, but it's public, needs no key and allows
// browser requests. It has what football-data.org's free plan doesn't: lineups, formations, a
// minute-by-minute timeline, match stats and news. If ESPN ever changes it, only the panels that
// use it show their error card; everything else keeps working.
import { createFetcher } from './createFetcher'
import { normalize } from '../utils/normalize'
import { COMPETITIONS } from '../data/competitions'

const BASE_URL = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
const BROKEN_BASE_URL = 'https://site.api.espn.invalid'

// Competition codes → ESPN league slugs, for every competition (see data/competitions.js).
export const ESPN_LEAGUES = Object.fromEntries(
  COMPETITIONS.map((competition) => [competition.code, competition.espn]),
)

export function espnUrl(league, path, params = {}, { broken = false } = {}) {
  const query = new URLSearchParams(params).toString()
  return `${broken ? BROKEN_BASE_URL : BASE_URL}/${league}/${path}${query ? `?${query}` : ''}`
}

// No published limit, so this stays polite at 30 a minute. Live scores and news change often,
// so responses are only reused for 5 minutes.
const fetchEspn = createFetcher({
  name: 'ESPN',
  cachePrefix: 'espn:',
  cacheTtlMs: 5 * 60 * 1000,
  rateLimit: 30,
  networkError: "Couldn't reach ESPN. Check your connection and try again.",
  getError(response) {
    return response.ok ? null : `ESPN responded with an error (HTTP ${response.status}).`
  },
})

export const fetchScoreboard = fetchEspn.expecting('the fixtures', (body) => Array.isArray(body.events))
export const fetchSummary = fetchEspn.expecting('the match details', (body) =>
  Array.isArray(body.header?.competitions?.[0]?.competitors),
)
export const fetchNews = fetchEspn.expecting('the news', (body) => Array.isArray(body.articles))

function compactDate(date) {
  return date.toISOString().slice(0, 10).replaceAll('-', '')
}

// ESPN's scoreboard takes one date (a range is rejected with a 400) and groups games by US
// Eastern dates. European games kick off between about 11:00 and 21:00 UTC, which is the same
// calendar day in both, so the kick-off's UTC date finds the game.
export function scoreboardDate(utcDate) {
  return compactDate(new Date(utcDate))
}

// Words that appear in lots of club names and say nothing about which club it is.
const COMMON_WORDS = new Set(['fc', 'afc', 'cf', 'sc', 'ac', 'club', 'the', 'and', 'united', 'city'])

function nameWords(name = '') {
  return normalize(name)
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter((word) => word.length > 2 && !COMMON_WORDS.has(word))
}

// The two APIs name clubs differently ("Wolverhampton Wanderers FC" / "Wolverhampton
// Wanderers"), so a club matches on its three-letter code or on a shared distinctive word.
function sameClub(footballDataTeam, espnTeam) {
  if (footballDataTeam.tla && footballDataTeam.tla === espnTeam.abbreviation) return true
  const espnWords = new Set(nameWords(espnTeam.displayName))
  return [...nameWords(footballDataTeam.name), ...nameWords(footballDataTeam.shortName)].some((word) =>
    espnWords.has(word),
  )
}

const MATCH_WINDOW_MS = 3 * 60 * 60 * 1000

// ESPN's id for a football-data.org match: kick-off within 3 hours, and both clubs match.
export function findEspnEventId(match, events) {
  const kickoff = new Date(match.utcDate).getTime()

  const event = events.find((candidate) => {
    const competitors = candidate.competitions?.[0]?.competitors ?? []
    const home = competitors.find((competitor) => competitor.homeAway === 'home')?.team
    const away = competitors.find((competitor) => competitor.homeAway === 'away')?.team
    return (
      home &&
      away &&
      Math.abs(new Date(candidate.date).getTime() - kickoff) <= MATCH_WINDOW_MS &&
      sameClub(match.homeTeam, home) &&
      sameClub(match.awayTeam, away)
    )
  })

  return event?.id ?? null
}

// ------------------------------------------------------------------------------------------
// Leagues football-data.org doesn't have (MLS, Liga MX) come entirely from ESPN. The functions
// below turn ESPN's answers into the same shapes the football-data.org panels already read, so
// the table, games, scorers and club page work for both.
// ------------------------------------------------------------------------------------------

// Tables and scorer stats live under other ESPN paths than the scoreboard and news.
const STANDINGS_BASE = 'https://site.api.espn.com/apis/v2/sports/soccer'
const STATS_BASE = 'https://site.web.api.espn.com/apis/site/v2/sports/soccer'

export function espnStandingsUrl(league, { broken = false } = {}) {
  return `${broken ? BROKEN_BASE_URL : STANDINGS_BASE}/${league}/standings`
}

export function espnStatsUrl(league, { broken = false } = {}) {
  return `${broken ? BROKEN_BASE_URL : STATS_BASE}/${league}/statistics`
}

export const fetchEspnStandings = fetchEspn.expecting(
  'the table',
  (body) =>
    Array.isArray(body.children) &&
    body.children.every((group) => Array.isArray(group.standings?.entries)),
)
export const fetchLeaders = fetchEspn.expecting('the top scorers', (body) => Array.isArray(body.stats))
export const fetchRoster = fetchEspn.expecting('the squad', (body) => Array.isArray(body.athletes))
export const fetchTeamSchedule = fetchEspn.expecting('the games', (body) => Array.isArray(body.events))

function crestOf(team) {
  return team.logo ?? team.logos?.[0]?.href ?? ''
}

function toTeam(team) {
  return {
    id: team.id,
    name: team.displayName,
    shortName: team.shortDisplayName ?? team.displayName,
    tla: team.abbreviation,
    crest: crestOf(team),
  }
}

// The scoreboard sends scores as strings, a club's schedule as { value }.
function scoreOf(competitor) {
  const raw = typeof competitor.score === 'object' ? competitor.score?.value : competitor.score
  return raw === undefined || raw === null || raw === '' ? null : Number(raw)
}

// ESPN's status → the football-data.org status names the match list reads.
function statusOf(type = {}) {
  if (/POSTPONED|CANCELED/.test(type.name ?? '')) return 'POSTPONED'
  if (type.state === 'in') return 'IN_PLAY'
  if (type.state === 'post' || type.completed) return 'FINISHED'
  return 'TIMED'
}

// One ESPN event as a football-data.org-style match. `espnId` lets the match dialog skip
// looking the game up on ESPN's scoreboard, and the "espn-" id never collides with a
// football-data.org id in the same list.
export function toMatch(event, competition) {
  const details = event.competitions?.[0] ?? {}
  const competitors = details.competitors ?? []
  const home = competitors.find((competitor) => competitor.homeAway === 'home')
  const away = competitors.find((competitor) => competitor.homeAway === 'away')
  const status = statusOf(details.status?.type ?? event.status?.type)
  const started = status === 'FINISHED' || status === 'IN_PLAY'

  return {
    id: `espn-${event.id}`,
    espnId: event.id,
    utcDate: event.date,
    status,
    matchday: null,
    homeTeam: toTeam(home.team),
    awayTeam: toTeam(away.team),
    score: {
      fullTime: { home: started ? scoreOf(home) : null, away: started ? scoreOf(away) : null },
      halfTime: { home: null, away: null },
    },
    competition: { code: competition.code, name: competition.name },
  }
}

// Oldest first, like football-data.org (a club's ESPN schedule comes newest first). An event can
// be missing its teams for a game that isn't drawn yet, like a cup final, so those are skipped.
export function toMatches(events, competition) {
  return events
    .filter((event) => (event.competitions?.[0]?.competitors ?? []).length === 2)
    .map((event) => toMatch(event, competition))
    .sort((a, b) => a.utcDate.localeCompare(b.utcDate))
}

function statValue(entry, name) {
  return Number(entry.stats?.find((stat) => stat.name === name)?.value ?? 0)
}

// One ESPN standings group (an MLS conference, a Liga MX tournament) as football-data.org
// table rows, best first.
export function toTableRows(group) {
  return group.standings.entries
    .map((entry) => ({
      position: statValue(entry, 'rank'),
      team: toTeam(entry.team),
      playedGames: statValue(entry, 'gamesPlayed'),
      won: statValue(entry, 'wins'),
      draw: statValue(entry, 'ties'),
      lost: statValue(entry, 'losses'),
      points: statValue(entry, 'points'),
      goalsFor: statValue(entry, 'pointsFor'),
      goalsAgainst: statValue(entry, 'pointsAgainst'),
      goalDifference: statValue(entry, 'pointDifferential'),
    }))
    .sort((a, b) => a.position - b.position)
}

// ESPN's goal and assist leaders as football-data.org top scorers. Games come from the
// leader's text, "Matches: 31, Goals: 26".
export function toScorers(body, limit = 10) {
  const goals = body.stats.find((category) => category.name === 'goalsLeaders')?.leaders ?? []
  const assists = body.stats.find((category) => category.name === 'assistsLeaders')?.leaders ?? []
  const assistsById = new Map(assists.map((leader) => [leader.athlete.id, leader.value]))

  return {
    scorers: goals.slice(0, limit).map((leader) => ({
      player: { id: leader.athlete.id, name: leader.athlete.displayName },
      team: leader.athlete.team ? toTeam(leader.athlete.team) : { name: '', crest: '' },
      goals: leader.value,
      // Only the top 50 assisters are listed, so anyone else's count is unknown (hidden), not 0.
      assists: assistsById.get(leader.athlete.id) ?? null,
      playedMatches: Number(/Matches: (\d+)/.exec(leader.displayValue ?? '')?.[1] ?? 0) || null,
    })),
  }
}

// ESPN's roster as a football-data.org team: the squad the club page groups by position.
export function toClub(roster) {
  return {
    squad: roster.athletes.map((athlete) => ({
      id: athlete.id,
      name: athlete.displayName,
      position: athlete.position?.name ?? '',
      dateOfBirth: athlete.dateOfBirth?.slice(0, 10) ?? null,
      nationality: athlete.citizenship ?? null,
    })),
  }
}

// The US Eastern dates a local day covers, as ESPN's "YYYYMMDD". ESPN files games under
// Eastern dates, so a late Pacific kick-off or an early-morning one in Europe can belong to the
// next or previous Eastern day. Usually it's one date; it's never more than two.
const easternDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/New_York',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function easternDatesFor(localDateKey) {
  const [year, month, day] = localDateKey.split('-').map(Number)
  const start = new Date(year, month - 1, day, 0, 0, 0)
  const end = new Date(year, month - 1, day, 23, 59, 59)
  return [...new Set([start, end].map((date) => easternDate.format(date).replaceAll('-', '')))]
}
