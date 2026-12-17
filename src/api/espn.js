// ESPN's site API. ESPN doesn't document or support it, but it's public, needs no key and allows
// browser requests. It has what football-data.org's free plan doesn't: lineups, formations, a
// minute-by-minute timeline, match stats and news. If ESPN ever changes it, only the panels that
// use it show their error card; everything else keeps working.
import { createFetcher } from './createFetcher'
import { normalize } from '../utils/normalize'

const BASE_URL = 'https://site.api.espn.com/apis/site/v2/sports/soccer'
const BROKEN_BASE_URL = 'https://site.api.espn.invalid'

// football-data.org competition codes → ESPN league slugs.
export const ESPN_LEAGUES = {
  PL: 'eng.1',
  PD: 'esp.1',
  SA: 'ita.1',
  BL1: 'ger.1',
  FL1: 'fra.1',
  CL: 'uefa.champions',
}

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
