import { useRef, useState } from 'react'
import PitchSlot from './PitchSlot'
import SlotPicker from './SlotPicker'
import { FORMATIONS } from '../data/formations'

function Pitch({ formationKey, squad, assignments, otherTeamAssignments, onAssign }) {
  const [activeSlotId, setActiveSlotId] = useState(null)
  // Each slot's button by slot id, so focus can go back to the slot when the picker closes.
  const slotButtons = useRef(new Map())

  const formation = FORMATIONS[formationKey]
  const assignedIds = new Set(Object.values(assignments))
  const otherTeamIds = new Set(Object.values(otherTeamAssignments ?? {}))
  const playersById = new Map(squad.map((player) => [player.id, player]))

  const activeSlot = formation.slots.find((slot) => slot.id === activeSlotId)
  const activePlayerId = activeSlot ? assignments[activeSlot.id] : null
  const candidates = activeSlot
    ? squad
        .filter(
          (player) =>
            player.position === activeSlot.role &&
            !assignedIds.has(player.id) &&
            !otherTeamIds.has(player.id),
        )
        .sort((a, b) => b.rating - a.rating)
    : []

  // Closing the picker sends keyboard focus back to the slot that opened it, instead of
  // dropping it to the top of the page.
  function closePicker() {
    slotButtons.current.get(activeSlotId)?.focus()
    setActiveSlotId(null)
  }

  function assignAndClose(playerId) {
    onAssign(activeSlot.id, playerId)
    closePicker()
  }

  return (
    <div className="pitch">
      <div className="pitch__stripes" aria-hidden="true" />
      {formation.slots.map((slot) => {
        const assignedPlayerId = assignments[slot.id]
        const assignedPlayer = assignedPlayerId ? playersById.get(assignedPlayerId) : null

        return (
          <PitchSlot
            key={slot.id}
            slot={slot}
            assignedPlayer={assignedPlayer}
            isActive={slot.id === activeSlotId}
            buttonRef={(button) => {
              if (button) slotButtons.current.set(slot.id, button)
              else slotButtons.current.delete(slot.id)
            }}
            onSelect={setActiveSlotId}
          />
        )
      })}

      {activeSlot && (
        <SlotPicker
          slot={activeSlot}
          assignedPlayer={activePlayerId ? playersById.get(activePlayerId) : null}
          candidates={candidates}
          onPick={assignAndClose}
          onClear={() => assignAndClose('')}
          onClose={closePicker}
        />
      )}
    </div>
  )
}

export default Pitch
