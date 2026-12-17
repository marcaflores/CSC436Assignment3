// What one player did in a match, from the `plays` ESPN attaches to each roster entry: the minute
// they came on or went off, goals and cards.
export function playerEvents(player) {
  const plays = player.plays ?? []
  return {
    subMinute: plays.find((play) => play.substitution)?.clock?.displayValue ?? null,
    // A scoring play is on both the scorer (didScore) and the assister (didAssist), so count didScore.
    goals: plays.filter((play) => play.didScore && !play.ownGoal).length,
    yellow: plays.some((play) => play.yellowCard),
    red: plays.some((play) => play.redCard),
  }
}
