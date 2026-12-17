import { useEffect, useState } from 'react'
import Header from './components/Header'
import ExplorePage from './components/ExplorePage'
import SchedulePage from './components/SchedulePage'
import NewsPage from './components/NewsPage'
import AccountPage from './components/AccountPage'
import TeamsPage from './components/TeamsPage'
import PageHero from './components/PageHero'
import ErrorBoundary from './components/ErrorBoundary'
import ScoutPlayers from './components/ScoutPlayers'
import PlayerForm from './components/PlayerForm'
import PlayerList from './components/PlayerList'
import TeamSelector from './components/TeamSelector'
import TeamPanel from './components/TeamPanel'
import { getLineupStats, simulateMatch } from './utils/teamStats'
import { COMPETITIONS } from './api/footballData'
import { pageFromHash } from './data/pages'
import { FORMATIONS } from './data/formations'
import { useStoredState } from './hooks/useStoredState'
import './App.css'

const INITIAL_EXPLORE = { code: COMPETITIONS[0].code, season: null, club: null }
// date: null means today
const INITIAL_SCHEDULE = { date: null, competition: 'ALL' }

const INITIAL_TEAMS = {
  team1: { label: 'Team 1', formationKey: '4-3-3', assignments: {} },
  team2: { label: 'Team 2', formationKey: '4-4-2', assignments: {} },
}

// A saved lineup is only used if both teams are there with a formation this version knows.
function isValidTeams(saved) {
  return ['team1', 'team2'].every(
    (teamId) => FORMATIONS[saved[teamId]?.formationKey] && typeof saved[teamId].assignments === 'object',
  )
}

function App() {
  // The page lives in the URL hash (#explore, #schedule, #builder), so the back button and
  // shared links work. Clicking a nav link changes the hash, and this listener follows it.
  const [page, setPage] = useState(pageFromHash)

  useEffect(() => {
    function handleHashChange() {
      setPage(pageFromHash())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  const [explore, setExplore] = useState(INITIAL_EXPLORE)
  const [schedule, setSchedule] = useState(INITIAL_SCHEDULE)
  const [newsCode, setNewsCode] = useState(COMPETITIONS[0].code)
  // One switch for every page, so the error state is on or off everywhere.
  const [simulateError, setSimulateError] = useState(false)
  // The squad and both lineups are saved, so a reload doesn't throw away the user's work.
  const [squad, setSquad] = useStoredState('kickoff-fc:squad', [], Array.isArray)
  const [teams, setTeams] = useStoredState('kickoff-fc:teams', INITIAL_TEAMS, isValidTeams)
  const [viewMode, setViewMode] = useState('team1')
  const [matchResult, setMatchResult] = useState(null)

  function handleAddPlayer(player) {
    setSquad((prev) => [...prev, player])
  }

  // "Play in Team Battle" on a saved team: add its players to the battle squad (skipping any
  // already there) and go to Team Battle.
  function handleSendToBattle(players) {
    setSquad((prev) => [
      ...prev,
      ...players.filter((player) => !prev.some((existing) => existing.id === player.id)),
    ])
    window.location.hash = 'battle'
  }

  function handleRemovePlayer(playerId) {
    setSquad((prev) => prev.filter((player) => player.id !== playerId))
    setTeams((prev) => {
      const next = {}
      for (const [teamId, team] of Object.entries(prev)) {
        const assignments = { ...team.assignments }
        for (const slotId of Object.keys(assignments)) {
          if (assignments[slotId] === playerId) delete assignments[slotId]
        }
        next[teamId] = { ...team, assignments }
      }
      return next
    })
    setMatchResult(null)
  }

  function handleFormationChange(teamId, nextFormationKey) {
    setTeams((prev) => ({
      ...prev,
      [teamId]: { ...prev[teamId], formationKey: nextFormationKey, assignments: {} },
    }))
    setMatchResult(null)
  }

  function handleAssign(teamId, slotId, playerId) {
    setTeams((prev) => {
      const assignments = { ...prev[teamId].assignments }
      if (!playerId) {
        delete assignments[slotId]
      } else {
        assignments[slotId] = playerId
      }
      return { ...prev, [teamId]: { ...prev[teamId], assignments } }
    })
    setMatchResult(null)
  }

  const otherTeamId = { team1: 'team2', team2: 'team1' }

  const stats = {
    team1: getLineupStats(squad, teams.team1.formationKey, teams.team1.assignments),
    team2: getLineupStats(squad, teams.team2.formationKey, teams.team2.assignments),
  }

  function handleSimulate() {
    const { goalsA, goalsB } = simulateMatch(stats.team1.averageRating, stats.team2.averageRating)
    setMatchResult({ team1: goalsA, team2: goalsB })
  }

  function renderTeamPanel(teamId) {
    const opponentId = otherTeamId[teamId]
    return (
      <TeamPanel
        key={teamId}
        teamId={teamId}
        team={teams[teamId]}
        squad={squad}
        stats={stats[teamId]}
        otherTeamAssignments={teams[opponentId].assignments}
        opponent={{ label: teams[opponentId].label, isComplete: stats[opponentId].isComplete }}
        matchResult={
          matchResult && { goalsFor: matchResult[teamId], goalsAgainst: matchResult[opponentId] }
        }
        onFormationChange={handleFormationChange}
        onAssign={handleAssign}
        onSimulate={handleSimulate}
      />
    )
  }

  return (
    <div className="app">
      <Header squadSize={squad.length} page={page} />

      {/* key gives each page a fresh boundary, so switching pages clears a crash */}
      <ErrorBoundary key={page}>
        {page === 'explore' && (
          <ExplorePage
            explore={explore}
            onNavigate={setExplore}
            simulateError={simulateError}
            onSimulateErrorChange={setSimulateError}
          />
        )}

        {page === 'schedule' && (
          <SchedulePage
            schedule={schedule}
            onScheduleChange={setSchedule}
            simulateError={simulateError}
            onSimulateErrorChange={setSimulateError}
          />
        )}

        {page === 'news' && (
          <NewsPage
            code={newsCode}
            onCodeChange={setNewsCode}
            simulateError={simulateError}
            onSimulateErrorChange={setSimulateError}
          />
        )}

        {page === 'account' && <AccountPage />}

        {page === 'builder' && (
          <TeamsPage
            simulateError={simulateError}
            onSimulateErrorChange={setSimulateError}
            onSendToBattle={handleSendToBattle}
          />
        )}

        {page === 'battle' && (
          <main className="page page--wide">
            <PageHero pageId="battle" />
            <div className="app-layout">
              <section className="app-layout__sidebar">
                <ScoutPlayers
                  squad={squad}
                  onAddPlayer={handleAddPlayer}
                  simulateError={simulateError}
                  onSimulateErrorChange={setSimulateError}
                />
                <PlayerForm onAddPlayer={handleAddPlayer} />
              </section>

              <section className="app-layout__main">
                <TeamSelector viewMode={viewMode} onChange={setViewMode} />

                {viewMode === 'both' ? (
                  <div className="teams-grid">
                    {['team1', 'team2'].map(renderTeamPanel)}
                  </div>
                ) : (
                  renderTeamPanel(viewMode)
                )}
              </section>

              <section className="app-layout__squad">
                <PlayerList players={squad} onRemovePlayer={handleRemovePlayer} />
              </section>
            </div>
          </main>
        )}
      </ErrorBoundary>
    </div>
  )
}

export default App
