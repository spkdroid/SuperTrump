// Seats stay fixed even when the leaderboard changes.
export function roundOrder(players, roundNumber, bidAmount, bidderId) {
  const seats = [...players].sort((a, b) => a.seat_number - b.seat_number)
  if (!seats.length) return null

  const dealerIndex = (roundNumber - 1) % seats.length
  const rotate = index => [...seats.slice(index), ...seats.slice(0, index)]
  const deal = rotate(dealerIndex + 1)
  const honors = bidAmount >= 40 && seats.some(player => player.id === bidderId)
  const play = honors ? rotate(seats.findIndex(player => player.id === bidderId)) : deal
  return { dealer: seats[dealerIndex], deal, play, honors }
}
