// Every competition KickoffFC covers. `source` says where its tables, games and clubs come from:
// football-data.org for Europe, ESPN for leagues football-data.org's free plan doesn't include.
// `espn` is ESPN's slug for it, used for match details and news everywhere.
const FOOTBALL_DATA_EMBLEMS = 'https://crests.football-data.org'
const ESPN_LOGOS = 'https://a.espncdn.com/i/leaguelogos/soccer/500'

export const COMPETITIONS = [
  { code: 'PL', name: 'Premier League', source: 'football-data', espn: 'eng.1' },
  { code: 'PD', name: 'La Liga', source: 'football-data', espn: 'esp.1' },
  { code: 'SA', name: 'Serie A', source: 'football-data', espn: 'ita.1' },
  { code: 'BL1', name: 'Bundesliga', source: 'football-data', espn: 'ger.1' },
  { code: 'FL1', name: 'Ligue 1', source: 'football-data', espn: 'fra.1' },
  { code: 'CL', name: 'Champions League', source: 'football-data', espn: 'uefa.champions' },
  { code: 'MLS', name: 'MLS', source: 'espn', espn: 'usa.1', logo: `${ESPN_LOGOS}/19.png` },
  { code: 'LMX', name: 'Liga MX', source: 'espn', espn: 'mex.1', logo: `${ESPN_LOGOS}/22.png` },
].map((competition) => ({
  ...competition,
  emblem: competition.logo ?? `${FOOTBALL_DATA_EMBLEMS}/${competition.code}.png`,
}))

export const FOOTBALL_DATA_COMPETITIONS = COMPETITIONS.filter(
  (competition) => competition.source === 'football-data',
)
