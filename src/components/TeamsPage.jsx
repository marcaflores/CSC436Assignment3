import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { MAX_TEAM_PLAYERS, useSavedTeams } from '../hooks/useSavedTeams'
import { FetchError, LoadingRows } from './FetchStatus'
import Icon from './Icon'
import PageHero from './PageHero'
import PlayerList from './PlayerList'
import ScoutPlayers from './ScoutPlayers'

const MAX_NAME = 40

function averageRating(players) {
  if (players.length === 0) return null
  return Math.round(players.reduce((sum, player) => sum + player.rating, 0) / players.length)
}

// Team Builder: each signed-in user's own saved teams of players they like. Teams are stored in
// Supabase (useSavedTeams) and players come from the same scout panel as Team Battle.
function TeamsPage({ simulateError, onSimulateErrorChange, onSendToBattle }) {
  const auth = useAuth()

  function renderSignedOut(message) {
    return (
      <div className="account-card teams-signin">
        <Icon name="shirt" size={32} />
        <p className="account-card__name">{message}</p>
        <a className="btn btn--primary account-card__link" href="#account">
          <Icon name="user" size={18} /> Sign in or create an account
        </a>
      </div>
    )
  }

  function renderBody() {
    if (!auth.enabled) {
      return <p className="fetch-error">Accounts aren&apos;t set up on this site yet.</p>
    }
    if (auth.checking) return <LoadingRows label="Checking your account…" rows={3} />
    if (auth.loadError) {
      return <FetchError title="Accounts unavailable" error={auth.loadError} onRetry={auth.retryLoad} />
    }
    if (!auth.user) {
      return renderSignedOut('Sign in to build and save your own teams of players you like.')
    }
    // Keyed by user, so signing in as someone else starts with a fresh selection.
    return (
      <SavedTeams
        key={auth.user.id}
        simulateError={simulateError}
        onSimulateErrorChange={onSimulateErrorChange}
        onSendToBattle={onSendToBattle}
      />
    )
  }

  return (
    <main className="page page--wide">
      <PageHero pageId="builder" />
      <div className="page__body">{renderBody()}</div>
    </main>
  )
}

function SavedTeams({ simulateError, onSimulateErrorChange, onSendToBattle }) {
  const { teams, loading, error, retry, createTeam, renameTeam, updatePlayers, deleteTeam } =
    useSavedTeams()
  const [selectedId, setSelectedId] = useState(null)
  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  // The last change that failed, shown near the team until the next action.
  const [actionError, setActionError] = useState(null)

  // The chosen team, or the first one when nothing (or a deleted team) is chosen.
  const selected = teams.find((team) => team.id === selectedId) ?? teams[0] ?? null

  async function handleCreate(event) {
    event.preventDefault()
    const name = newName.trim()
    if (!name) return
    setCreating(true)
    setActionError(null)
    const { team, error: message } = await createTeam(name.slice(0, MAX_NAME))
    setCreating(false)
    if (message) setActionError(message)
    else {
      setNewName('')
      setSelectedId(team.id)
    }
  }

  async function run(action) {
    setActionError(null)
    const message = await action()
    if (message) setActionError(message)
  }

  if (loading) return <LoadingRows label="Loading your teams…" rows={4} />
  if (error) return <FetchError title="Couldn't load your teams" error={error} onRetry={retry} />

  return (
    <div className="teams-layout">
      <section className="teams-sidebar" aria-labelledby="my-teams-title">
        <h2 id="my-teams-title" className="panel-title">
          My teams ({teams.length})
        </h2>

        {teams.length === 0 ? (
          <p className="empty-state">No teams yet. Name your first one below.</p>
        ) : (
          <ul className="teams-list">
            {teams.map((team) => (
              <li key={team.id}>
                <button
                  type="button"
                  className="teams-list__item"
                  aria-pressed={team.id === selected?.id}
                  onClick={() => {
                    setSelectedId(team.id)
                    setActionError(null)
                  }}
                >
                  <span className="teams-list__name">{team.name}</span>
                  <span className="teams-list__meta">
                    {team.players.length} {team.players.length === 1 ? 'player' : 'players'}
                    {averageRating(team.players) !== null && ` · avg ${averageRating(team.players)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <form className="teams-new" onSubmit={handleCreate}>
          <label className="field__label" htmlFor="new-team-name">
            New team
          </label>
          <div className="teams-new__row">
            <input
              id="new-team-name"
              type="text"
              className="filter-input"
              value={newName}
              maxLength={MAX_NAME}
              onChange={(event) => setNewName(event.target.value)}
              placeholder="e.g. My dream XI"
            />
            <button
              type="submit"
              className="btn btn--primary teams-new__button"
              disabled={creating || !newName.trim()}
            >
              <Icon name="plus" size={18} />
              {creating ? 'Creating…' : 'Create'}
            </button>
          </div>
        </form>
      </section>

      {selected ? (
        <TeamEditor
          key={selected.id}
          team={selected}
          actionError={actionError}
          simulateError={simulateError}
          onSimulateErrorChange={onSimulateErrorChange}
          onRename={(name) => run(() => renameTeam(selected.id, name))}
          onAddPlayer={(player) =>
            run(() =>
              updatePlayers(selected.id, (players) =>
                players.some((existing) => existing.id === player.id) ? players : [...players, player],
              ),
            )
          }
          onRemovePlayer={(playerId) =>
            run(() =>
              updatePlayers(selected.id, (players) => players.filter((player) => player.id !== playerId)),
            )
          }
          onDelete={() => run(() => deleteTeam(selected.id))}
          onSendToBattle={() => onSendToBattle(selected.players)}
        />
      ) : (
        <p className="empty-state teams-placeholder">Create a team to start adding players.</p>
      )}
    </div>
  )
}

function TeamEditor({
  team,
  actionError,
  simulateError,
  onSimulateErrorChange,
  onRename,
  onAddPlayer,
  onRemovePlayer,
  onDelete,
  onSendToBattle,
}) {
  const [name, setName] = useState(team.name)
  // Deleting takes two clicks, so a slip of the mouse can't throw a team away.
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const full = team.players.length >= MAX_TEAM_PLAYERS
  const average = averageRating(team.players)

  function handleRename(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (trimmed && trimmed !== team.name) onRename(trimmed.slice(0, MAX_NAME))
  }

  return (
    <section className="teams-editor" aria-labelledby="team-editor-title">
      <div className="club-hero teams-editor__header">
        <form className="teams-rename" onSubmit={handleRename}>
          <label className="field__label" htmlFor="team-name">
            Team name
          </label>
          <div className="teams-new__row">
            <input
              id="team-name"
              type="text"
              className="filter-input teams-rename__input"
              value={name}
              maxLength={MAX_NAME}
              onChange={(event) => setName(event.target.value)}
              onBlur={handleRename}
            />
            <button
              type="submit"
              className="btn btn--outline"
              disabled={!name.trim() || name.trim() === team.name}
            >
              Rename
            </button>
          </div>
        </form>
        <h2 id="team-editor-title" className="visually-hidden">
          {team.name}
        </h2>

        <dl className="stat-strip">
          <div>
            <dt>Players</dt>
            <dd>
              {team.players.length}/{MAX_TEAM_PLAYERS}
            </dd>
          </div>
          <div>
            <dt>Avg rating</dt>
            <dd>{average ?? '–'}</dd>
          </div>
        </dl>

        <div className="teams-editor__actions">
          <button
            type="button"
            className="btn btn--primary teams-editor__send"
            disabled={team.players.length === 0}
            onClick={onSendToBattle}
          >
            <Icon name="swords" size={18} /> Play in Team Battle
          </button>
          {confirmingDelete ? (
            <>
              <button type="button" className="btn btn--danger" onClick={onDelete}>
                <Icon name="trash" size={18} /> Delete “{team.name}”
              </button>
              <button type="button" className="btn btn--outline" onClick={() => setConfirmingDelete(false)}>
                Keep it
              </button>
            </>
          ) : (
            <button type="button" className="btn btn--outline" onClick={() => setConfirmingDelete(true)}>
              <Icon name="trash" size={18} /> Delete team
            </button>
          )}
        </div>

        {actionError && (
          <p className="fetch-error account-form__error" role="alert">
            <Icon name="alert" size={18} /> {actionError}
          </p>
        )}
      </div>

      <div className="teams-editor__grid">
        <PlayerList
          players={team.players}
          onRemovePlayer={onRemovePlayer}
          title="Players"
          emptyText="No players yet. Scout a club and add the ones you like."
        />
        {full ? (
          <p className="empty-state">
            This team is full ({MAX_TEAM_PLAYERS} players). Remove one to add another.
          </p>
        ) : (
          <ScoutPlayers
            squad={team.players}
            onAddPlayer={onAddPlayer}
            simulateError={simulateError}
            onSimulateErrorChange={onSimulateErrorChange}
          />
        )}
      </div>
    </section>
  )
}

export default TeamsPage
