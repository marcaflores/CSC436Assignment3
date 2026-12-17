# KickoffFC

Async React project (Project 3) for CSC 436. Built with [Vite](https://vite.dev) + React, using data from three APIs: [football-data.org](https://www.football-data.org/), [API-Football](https://www.api-football.com/) and ESPN.

**Live site:** [letsplaysoccer.netlify.app](https://letsplaysoccer.netlify.app/)

**AI use:** built with help from Claude. See [AI-LOG.md](AI-LOG.md) for what I asked for, the decisions and what I checked.

KickoffFC has five pages. **Explore** covers the top five European leagues and the Champions League (this season or one of the three before it), plus MLS and Liga MX: tables, matchdays, top scorers, and each club's results, next games and squad. **Schedule** lists every game in those eight competitions on any day, with live scores, and every game opens its timeline, lineups, stats and head-to-head. **News** has the latest ESPN stories. **Team Builder** lets signed-in users save their own teams of the players they like. **Team Battle** sets two lineups from your squad on the field and kicks off a simulated match. The team with the higher average rating wins.

## Features

- **League pages (Explore):** the Premier League, La Liga, Serie A, Bundesliga, Ligue 1 and Champions League, each with its table, the current matchday's games (scores for finished and live games, kick-off times in your time zone for the rest) and the top 10 scorers
- **MLS and Liga MX (Explore):** both from ESPN: MLS's Eastern and Western Conference tables, the current Liga MX tournament table, the latest games, the top scorers with assists, and each club's squad and season games, all with match details. Past seasons aren't offered for these two
- **Past seasons (Explore):** pick 2023–24, 2024–25 or 2025–26 from the season menu for that season's final table, top scorers (with assists), last matchday and winner when the API lists one. For a past Champions League season it shows the final instead. The season stays picked when you switch leagues
- **Club pages (Explore):** click a club in the table for its coach, stadium, founding year and colours, its place in the table, its last 5 results and next 3 games in every competition, and its current squad grouped by position with age and nationality. In a past season, the results are that season's last 5 games
- **Schedule:** every game in all eight competitions, with Yesterday, Today and Tomorrow buttons, previous and next day arrows, and a date picker. Games are grouped by competition, in your time zone, and a menu narrows them to one competition (with how many games each has that day)
- **Match details:** click any game in Explore or Schedule for its timeline (goals, cards and substitutions by minute), both lineups drawn on a pitch in their formations (with goals, cards, and the minute each substitute came on ▲ or went off ▼), match stats (possession, shots, passes and more), head-to-head record, and each club's last five results. Before kick-off it shows the head-to-head and form, and says when lineups and stats will appear
- **News:** the latest ESPN stories for each league and the Champions League, with photos, bylines and how long ago each was published. Filter headlines by any word, such as a club (accents optional). Each card opens the full story on ESPN
- **Accounts:** sign in or create an account with just a username and a password (no email). The header shows who's signed in, and you stay signed in after a reload
- **Follow clubs and My KickoffFC:** signed in, press **Follow** on any club page (every league, MLS and Liga MX included). The account page becomes **My KickoffFC**: each club you follow with its latest result and next game (both open the match details) and recent ESPN headlines that mention it, plus your saved teams and your account
- **Team Builder (saved teams):** signed-in users create named teams, add players they like from any club's squad (with photos and ratings), remove them, rename or delete a team, and see its size and average rating. Teams are saved in Supabase, so they follow you to any device. **Play in Team Battle** adds a team's players to the battle squad
- **Real squads for both builders:** browse the top five European leagues, MLS and Liga MX and see each club's current squad with player photos and club crests
- **Real ratings:** each player's OVR comes from their average match rating in 2024–25. Players who weren't at the club that season, usually new signings, get an estimate marked **est.**: the club's average for their position, a little lower for players under 21. Estimates cost no extra requests
- **Search and filter:** search a club's squad by name on both pages (accents optional, so "odegaard" finds "Ødegaard"), and filter by position when scouting. Both work on the squad already loaded, so typing never sends a request
- **Loading, error and data states:** every request shows a loading skeleton, then either the data or an error message with a **Try again** button. A response that isn't JSON, or is missing what a panel reads, shows that panel's error too instead of blanking the page, and an error boundary around each page catches anything else
- **Custom players:** create your own players with a name, position and rating
- **Team Battle, two teams:** view Team 1, Team 2 or both side by side. A player can only be in one lineup at a time
- **Formations:** 4-3-3, 4-4-2 and 3-5-2, each laid out on the field
- **Position picker:** clicking a slot lists only the available players for that position, best rating first
- **Match simulator:** the higher average rating wins, and a bigger rating gap means a bigger winning margin
- **Navigation:** a sticky top bar on desktop, and a tab bar fixed to the bottom of the screen on phones and tablets. Each page has its own link (`#explore`, `#schedule`, `#news`, `#builder`, `#battle`, `#account`), so the browser's back button works and links can be shared
- **Saved between visits:** the Team Battle squad and both lineups are kept in the browser (localStorage), so a reload doesn't lose them
- **Light and dark mode:** follows your system setting, and the toggle in the header remembers your choice
- **Responsive layout:** mobile-first, stacked on phones, with more columns on tablets and desktops. Tested at 320, 375, 768 and 1280px with no sideways scrolling
- **Accessible:** SVG icons instead of emoji, visible keyboard focus, position badges with 4.5:1 text contrast, and focus moves to the new heading when you open a league or club

## Triggering the error state

Add `?simulate-failure` to the address, before the `#`: for example [letsplaysoccer.netlify.app/?simulate-failure#explore](https://letsplaysoccer.netlify.app/?simulate-failure#explore). Every request then goes to a URL that can't resolve, so each panel that loads data shows its error message with a **Try again** button, on every page. Remove it from the address to load the data again. Going offline and opening something you haven't opened yet shows the same error with an offline message. (This used to be a checkbox at the bottom of each page; it moved to the address to keep the pages clean.)

## The APIs

Each API does what the other can't on its free plan. football-data.org has the current season but no player photos or ratings. API-Football has photos and ratings but only seasons up to 2024–25.

### football-data.org (Explore and Schedule)

[football-data.org](https://docs.football-data.org/) v4, free plan, authenticated with an API key in the `X-Auth-Token` header.

| Endpoint | Used for |
|---|---|
| `/competitions/{code}/standings` | a league's table, and which matchday it's on |
| `/competitions/{code}/matches?matchday=…` | that matchday's games. Waits for the table, which says which matchday it is |
| `/competitions/CL/matches?season=…&stage=FINAL` | a past Champions League final |
| `/competitions/{code}/scorers?limit=10` | a league's top scorers |
| `/matches?dateFrom=…&dateTo=…&competitions=…` | the Schedule page: every game in the six competitions around one day |
| `/matches/{id}/head2head?limit=10` | a match's past meetings, for the head-to-head tab |
| `/teams/{id}` | a club's info and current squad |
| `/teams/{id}/matches?season=…` | a club's games that season, in every competition |

The competition endpoints take `?season=YYYY` for a past season, and leave it off for the current one.

- **No browser requests.** football-data.org doesn't send CORS headers, so the app calls it through a proxy at `/api/football-data/*`, which adds the key. On Netlify that's [`netlify/functions/football-data.mjs`](netlify/functions/football-data.mjs). Locally, it's the dev server proxy in [`vite.config.js`](vite.config.js). Either way, this key never reaches the browser.
- **10 requests a minute, no daily cap.** Responses are cached in the browser for 10 minutes, so scores stay fresh. A league page is 3 requests, and a club page is 2. A day on the Schedule page is 1.
- **Seasons from 2023–24 on.** The current season and the three before it. Older seasons come back "restricted".
- **Schedule dates are UTC.** The API filters by UTC date, and its `dateTo` is exclusive, so the Schedule page asks for the day before through the day after and keeps the games that fall on your local day.
- **Current squads only.** A club page in a past season still shows today's squad, and says so.
- **Old group stages come as one table.** The 2023–24 Champions League groups are returned as one 32-club table, which the page notes.
- **No assists this season.** The current season's top scorers come without assists, so only goals and games show. Past seasons include them.

### ESPN (match details and News)

ESPN's site API (`site.api.espn.com/apis/site/v2/sports/soccer/…`) isn't documented or supported by ESPN, but it's public, needs no key and allows browser requests. It has what football-data.org's free plan doesn't: lineups, formations, a minute-by-minute timeline and match stats.

| Endpoint | Used for |
|---|---|
| `/{league}/scoreboard?dates=YYYYMMDD` | that day's games, to find ESPN's id for the football-data.org match |
| `/{league}/summary?event=…` | the timeline, lineups, formations, stats, venue, attendance and last five results |
| `/{league}/news?limit=30` | the News page's stories |
| `/{league}/scoreboard` | MLS and Liga MX: the latest games, and (with `?dates=`) the Schedule page's games |
| `apis/v2/…/{league}/standings` | MLS and Liga MX tables, one per conference or tournament |
| `site.web.api.espn.com/…/{league}/statistics` | MLS and Liga MX top scorers and assists |
| `/{league}/teams/{id}/roster`, `/teams/{id}/schedule` | an MLS or Liga MX club's squad and season games |

- **Matching the two APIs.** A game is the same game when it kicks off within 3 hours and both clubs match, by three-letter code or by a shared distinctive word in the name ("Wolverhampton Wanderers FC" and "Wolverhampton Wanderers").
- **One date only.** The scoreboard rejects date ranges, and European kick-offs fall on the same calendar day in UTC and in ESPN's US Eastern dates.
- **MLS and Liga MX** aren't on football-data.org's free plan, so their whole Explore section comes from ESPN. ESPN's answers are turned into football-data.org's shapes ([`src/api/espn.js`](src/api/espn.js)), so the same table, match list, scorer and club components show both. ESPN files games under US Eastern dates, so the Schedule page asks for the one or two Eastern dates your local day covers. ESPN has no coach, stadium or past-meetings data for these clubs, so those are left out.
- **Unofficial.** If ESPN changes it, only the match-details tabs show their error card; head-to-head still comes from football-data.org. Responses are cached for 5 minutes and paced at 30 a minute.

### Supabase (accounts, saved teams and followed clubs)

[Supabase](https://supabase.com/) handles sign-in, through its JavaScript client and the project's **publishable** key. That key is meant to be public: on its own it can only do what the database's row-level security rules allow. The secret key is never used by the app.

- **Username only.** Supabase accounts need an email, so the app turns a username into `username@kickoff.app` behind the scenes and only ever shows the username. Email confirmation is turned off in the Supabase project, because those addresses can't receive mail.
- **Usernames** are 3 to 20 lowercase letters, numbers or `_`, and passwords are at least 6 characters. The form checks both before sending anything, and Supabase's errors are reworded for usernames ("That username is taken", "Wrong username or password").
- **Saved teams** live in one table, `teams` (an id, the owner's user id, a name, the players as JSON, and timestamps), created by [`supabase/schema.sql`](supabase/schema.sql). **Row-level security** is what keeps them private: the rules only let a signed-in user read, create, change or delete rows whose owner is them, and signed-out visitors can't read the table at all. The owner is filled in by the database from the session, so the browser never chooses it. A team holds at most 30 players and a name of 1 to 40 characters, checked by the database too.
- **Followed clubs** live in a second table, `follows` (the owner, a club id such as `football-data:57` or `espn:182` because the two sources number clubs differently, the club's name, crest and competition), with the same kind of row-level security: users only see, add and remove their own.
- **Changes show at once.** Adding or removing a player, renaming and deleting update the page straight away and are saved in the background. If a save fails, the team goes back to what's in the database and the page says what went wrong.
- **Loaded separately.** The Supabase library is about 200 kB, so it's downloaded after the first page appears rather than slowing every page down. If that download fails, the account page shows an error with **Try again**.

### API-Football (Team Builder)

[API-Football](https://www.api-football.com/documentation-v3) v3, free plan, authenticated with an API key in the `x-apisports-key` header.

| Endpoint | Used for |
|---|---|
| `/teams?league=…&season=2024` | the clubs in a league |
| `/players/squads?team=…` | a club's current squad, with photos |
| `/players?team=…&season=2024` | the club's 2024–25 match ratings, which become OVR |

- **Seasons 2022 to 2024 only.** Squads are current, but ratings and the league club lists are from 2024–25.
- **100 requests a day.** Successful responses are cached in the browser for 12 hours, so a club you've opened before costs nothing. A club costs up to 4 requests: its squad, plus 1 to 3 pages of stats.
- **10 requests a minute.** The app spaces out its own requests to stay under this. Opening several new clubs quickly makes the next one wait.
- **Stats pages 1 to 3 only.** Players listed after page 3 of a club's stats get an estimated rating.
- **The key is public.** API-Football allows browser requests, so this key ships in the frontend bundle and anyone can see it. That's acceptable for a free-tier key on a class project.

Both APIs share one fetch helper ([`src/api/createFetcher.js`](src/api/createFetcher.js)): a localStorage cache, pacing under the per-minute limit, sharing of identical requests already in flight, and a shape check. Each endpoint has its own fetcher that lists the fields its panel reads (`fetchStandings` needs a `standings` list, for example). A "200 OK" that isn't JSON or doesn't match becomes a readable error and is never cached. Sharing in-flight requests stops React's development double-render from spending two requests.

## Run it locally

Requires [Node.js](https://nodejs.org) 20.19 or newer and two free API keys: one from [football-data.org](https://www.football-data.org/client/register) and one from the [API-Football dashboard](https://dashboard.api-football.com/).

Create a `.env` file in the project root (it's listed in `.gitignore`, so it's never committed):

```bash
VITE_API_FOOTBALL_KEY=your-api-football-key
VITE_API_FOOTBALL_URL=https://v3.football.api-sports.io
FOOTBALL_DATA_KEY=your-football-data-key
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

`FOOTBALL_DATA_KEY` has no `VITE_` prefix on purpose: only the dev server and the Netlify Function read it, so it stays out of the browser bundle.

Create the tables (saved teams and followed clubs) once, and again after pulling a version that adds a table: in the Supabase dashboard, open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql) and run it. In **Authentication → Sign In / Providers → Email**, turn off **Confirm email**.

Then:

```bash
npm install
npm run dev       # start the dev server at http://localhost:5173
npm run build     # production build into dist/
npm run preview   # serve the production build locally (Explore needs the dev server or Netlify)
npm run lint      # run oxlint
```

## Deployment

Deployed on Netlify. The build settings are in [`netlify.toml`](netlify.toml): build command `npm run build`, publish directory `dist`. Netlify picks up the function in `netlify/functions/` on its own. The five variables from `.env` are set under Netlify's environment variables, because `.env` isn't in the repo. Without the two `VITE_SUPABASE_` ones, the site still works but the account page says accounts aren't set up.

## Project structure

```
supabase/
  schema.sql            the teams and follows tables and their row-level security rules
netlify/functions/
  football-data.mjs     proxy that adds the football-data.org key on the server
src/
  App.jsx               shared state: page, explore and schedule position, squad, teams, match result
  api/createFetcher.js  shared fetch helper: cache, rate limiting, in-flight request sharing
  api/footballData.js   football-data.org URLs, errors, squad grouping
  api/apiFootball.js    API-Football URLs, errors, ratings and squad shapes
  api/espn.js           ESPN URLs, match lookup between the APIs, and converters for MLS and Liga MX
  data/competitions.js  every competition, where its data comes from, and its ESPN code
  hooks/useFetch.js     custom hook: data, loading, error and retry for one url
  hooks/useClubSquad.js custom hook: a club's squad with OVRs (two requests combined)
  hooks/useStoredState.js custom hook: useState saved to localStorage, with a validity check
  hooks/useEspnDay.js   custom hook: one ESPN league's games on a local day
  hooks/useFollows.js   custom hook: the signed-in user's followed clubs, with follow and unfollow
  hooks/useSavedTeams.js custom hook: the signed-in user's saved teams, with create, rename, players and delete
  hooks/useAuth.js      the signed-in user and sign in, sign up and sign out, from AuthProvider
  api/accounts.js       username rules and messages; the username-to-email mapping
  api/supabase.js       the Supabase client (loaded on demand)
  components/
    Icon.jsx            the SVG icon set (compass, calendar, shirt, sun, moon…)
    PageHero.jsx        the coloured band at the top of each page
    Header.jsx          title, page nav, account button, light/dark toggle
    ExplorePage.jsx     league tabs, breadcrumbs, and which view to show
    LeagueView.jsx      a league's season picker, table, matchday and top scorers
    StandingsTable.jsx  the current table; each club opens its page
    MatchdayResults.jsx a matchday's games, or a past Champions League final
    TopScorers.jsx      top 10 scorers
    ClubView.jsx        a football-data.org club: fetches its info, squad and games
    ClubPage.jsx        the club page layout: stats strip, games, squad with search
    EspnLeagueView.jsx  an MLS or Liga MX league page from ESPN
    EspnClubView.jsx    an MLS or Liga MX club from ESPN
    SchedulePage.jsx    one day's games in every competition, with day picker and filter
    NewsPage.jsx        ESPN stories per competition, with a headline filter
    MatchDetails.jsx    match dialog: score, venue, and the Timeline / Lineups / Stats / Head-to-head tabs
    MatchTimeline.jsx   goals, cards and substitutions by minute
    MatchLineups.jsx    both lineups as lists, with ▲/▼ substitution minutes
    LineupPitch.jsx     both starting elevens drawn on a pitch in their formations
    playerEvents.js     a player's substitution minute, goals and cards from ESPN
    MatchStats.jsx      side-by-side match stats with share bars
    HeadToHead.jsx      past meetings, win tally and recent form
    MatchList.jsx       games as home · score or kick-off · away
    ErrorBoundary.jsx   safety net around each page: an error card instead of a blank screen
    AuthProvider.jsx    loads Supabase after first paint and keeps the session in step
    AccountPage.jsx     sign in, create an account, or sign out
    TeamsPage.jsx       Team Builder: your saved teams, their players, and the scout panel
    FollowButton.jsx    Follow / Following on a club page
    MyKickoff.jsx       My KickoffFC: your clubs, your saved teams and your account
    FollowedClubCard.jsx one followed club: last result, next game and headlines
    ScoutPlayers.jsx    league picker, then the club grid or a club's squad
    ClubPicker.jsx      grid of clubs in the chosen league
    ClubPlayers.jsx     a club's squad with search and position filter
    ScoutCard.jsx       one scouted player with an Add button
    FetchStatus.jsx     shared loading skeletons and error message
    PlayerAvatar.jsx    player photo, or initials when there isn't one
    PlayerForm.jsx      controlled form for custom players
    PlayerList.jsx      current squad with position filter
    PlayerCard.jsx      one squad row
    TeamSelector.jsx    Team 1 / Team 2 / Both switch
    TeamPanel.jsx       one team's formation, field and summary
    FormationPicker.jsx formation buttons
    Pitch.jsx           the field and the open position picker
    PitchSlot.jsx       one position on the field
    SlotPicker.jsx      list of players for a clicked position
    TeamSummary.jsx     lineup stats, kick off button, match result
  data/formations.js    formation layouts
  data/pages.js         the pages and their #hash links
  utils/dates.js        local "YYYY-MM-DD" days for the Schedule page
  utils/normalize.js    accent-insensitive text for search
  utils/teamStats.js    lineup averages and match scoring
```
