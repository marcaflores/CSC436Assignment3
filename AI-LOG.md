# AI Log

I built Project 3 with help from Claude (Claude Code, in VS Code). This log records what I asked for, the decisions we made and why, what went wrong, and what I checked myself. The commit history shows the same work in order.

## How I used it

I described what I wanted (features, fixes, design changes), and Claude read the code, proposed an approach, wrote the changes and tested them in the browser. Claude gave me commit commands, but I ran every commit and push myself. When I disagreed with an approach, I changed it. For example, I rejected a "Get rating" button and a hardcoded API URL (see below).

## Session 1: Oct 29, API-Football and the Team Builder

**Asked for:** clone my Project 2 (Matchday Builder) as the base, keep the API key in a gitignored `.env`, and replace the fake preset players with real players and photos.

**Decisions**
- **API-Football** for real squads, photos and ratings. Its free plan only has stats up to the 2024–25 season, so squads are current but OVR comes from 2024–25 match ratings (rating × 10 + 10, kept between 40 and 99).
- **A custom `useFetch(url, fetcher)` hook** for the Three States Pattern. Each result is tagged with its URL, so a new club never briefly shows the old club's data, and an `AbortController` cancels stale requests.
- **12-hour localStorage cache**, because the free plan allows only 100 requests a day.
- **"Simulate API failure" toggle:** it points requests at a `.invalid` domain, which can never resolve, so the grader can trigger the error state on purpose.

**Problems we hit and fixed**
- **Some clubs failed (Man City):** the free plan rejects stats pages past 3. We cap at page 3.
- **Other clubs showed "Couldn't reach API-Football" (Wolves):** the 10-requests-a-minute limit returns a 429 without CORS headers, so the browser reports it as a network error. React's development double-render was also sending every request twice. Fixed with request pacing (a sliding one-minute window) and by sharing identical requests that are already in flight.
- **New signings had no rating:** first we looked up their old club's ratings, but that cost extra requests. I didn't want a manual "Get rating" button or extra API usage, so they get an estimate instead: the club's average for their position, lower for players under 21, marked **est.**
- **Search for "odegaard" didn't find "Ødegaard":** accent stripping (NFD) doesn't handle letters like ø, so `normalize()` maps those separately.

## Session 2: Oct 30, Explore, a second API, Schedule and the redesign

**Asked for:** a main page to explore leagues, teams and players, then more current data, a schedule page, past seasons, the Champions League and a better-looking design.

**Decisions**
- **football-data.org as a second API** for Explore and Schedule. It has the current season (tables, results, fixtures, top scorers, squads) with no daily cap, but no photos or ratings. That's why the Team Builder stays on API-Football. Claude checked the free plans first: TheSportsDB's free key caps tables at 5 rows, and current-season API-Football costs money.
- **A Netlify Function as a proxy** (`netlify/functions/football-data.mjs`, plus the same thing in `vite.config.js` for local development). football-data.org blocks browser requests (no CORS), and the proxy keeps that key out of the browser bundle.
- **`createFetcher()`:** caching, rate pacing and request sharing moved into one module that both APIs use, instead of copying the code.
- **Dependent request:** the matchday panel waits for the league table, which tells it the current matchday. Its URL is `null` until then, so `useFetch` doesn't fetch.
- **Past seasons:** we tested the free plan. 2023–24 onward works, and 2022 and older come back "restricted", so the menu offers the current season plus three.
- **Schedule dates:** the API filters by UTC date and its `dateTo` is exclusive, so the page fetches the day before through the day after and keeps the games on the user's local day.
- **Design:** used the ui-ux-pro-max design skill. Kept my red, navy and Barlow theme. Added a sticky nav, a bottom tab bar on phones and pages as `#hash` links so the back button works. Replaced emoji with SVG icons and fixed the position-badge contrast from my Project 2 feedback.

**Problems we hit and fixed**
- **Wrong top scorer:** API-Football listed Matheus Cunha as the 2024–25 top scorer with 66 appearances in a 38-game league, because it merged two clubs' games. This went away when Explore moved to football-data.org.
- **Assists showed as "0":** the free plan returns `null` for this season's assists, so they're hidden instead.
- **Live site broken twice by Netlify settings:** first the Explore key wasn't set. Then `VITE_API_FOOTBALL_URL` had the wrong value, so the Team Builder got 404s. Claude found it by reading the live JavaScript bundle. It suggested hardcoding the URL, but I chose to keep it as an environment variable and fix the value in Netlify.

## Session 3: Nov 1, Project 2 feedback and final checks

**Asked for:** fix the items from my Project 2 feedback that were still open.
- **Focus:** after the position picker closes, focus goes back to the slot that opened it.
- **Stats calculated twice:** lineup stats are now calculated once, in App, and passed down.
- **Squad lost on reload:** the squad and both lineups are saved to localStorage with a new `useStoredState` hook. It checks the saved data first, so old or corrupted data falls back to defaults instead of crashing.

## Session 4: Dec 17, Project 3 feedback

**Asked for:** fix what the Project 3 review found.

- **Broken JSON blanked the whole app.** If football-data.org answered "200 OK" with something that wasn't JSON, `createFetcher` caught the parse error, left `body` as `null` and returned it as success. `StandingsTable` then read `null.standings`, and React unmounted everything. Now a successful response that can't be parsed throws a readable error.
- **JSON in the wrong shape did the same.** Each endpoint now has its own fetcher that names the fields its panel reads, made with `fetcher.expecting(what, check)`. For example, `fetchStandings` requires a `standings` list and a season start date. A body that fails the check becomes that panel's error card. The check runs before caching, so a bad response is never saved and served again, and cached data is checked too.
- **Safety net:** an `ErrorBoundary` around each page. If something still throws while rendering, that page shows an error card with Try again, instead of a blank screen, and the header keeps working.
- **Tested** by faking each case locally (a non-JSON 200, a 200 of `{"message": …}`, and a body that passes the check but crashes a component): each one showed an error card, the rest of the page kept working, and Try again with a real response brought the data back.
- **This log:** the README linked to it, but it was never committed. Now it is.

## What I checked myself

- Clicked through all three pages on the live Netlify site, including in an incognito window.
- Turned "Simulate API failure" on and off on each page to see the error and retry states.
- Read each change before committing, and ran `npm run lint` and `npm run build`.
- Claude also tested every page at 320, 375, 768 and 1280px for sideways scrolling, in light and dark mode, and checked the browser console for errors.

## What I'd do with more time

- A match detail panel: half-time score, referee and head-to-head are free on football-data.org. Goals, lineups and match stats need a paid plan, which is why there's no match timeline.
- Make the match simulator less predictable. Right now the higher-rated team always wins.
