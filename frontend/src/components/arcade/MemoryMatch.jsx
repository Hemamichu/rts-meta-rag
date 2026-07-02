import { useState, useEffect, useCallback } from 'react'

// Using emoji as lightweight "unit icons" -- no image assets needed, and it
// keeps this fully self-contained with no external dependencies.
const UNIT_SYMBOLS = ['⚔️', '🛡️', '🏰', '🚀', '⚡', '🔥', '💎', '🎯']

function buildShuffledDeck() {
  const pairs = [...UNIT_SYMBOLS, ...UNIT_SYMBOLS]
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pairs[i], pairs[j]] = [pairs[j], pairs[i]]
  }
  return pairs.map((symbol, index) => ({
    id: index,
    symbol,
    isFlipped: false,
    isMatched: false,
  }))
}

export default function MemoryMatch() {
  const [cards, setCards] = useState(buildShuffledDeck)
  const [flippedIds, setFlippedIds] = useState([])
  const [moves, setMoves] = useState(0)
  const [isLocked, setIsLocked] = useState(false)
  const [startTime, setStartTime] = useState(Date.now())
  const [elapsed, setElapsed] = useState(0)

  const isWon = cards.every((c) => c.isMatched)

  useEffect(() => {
    if (isWon) return
    const interval = setInterval(() => setElapsed(Date.now() - startTime), 250)
    return () => clearInterval(interval)
  }, [startTime, isWon])

  const resetGame = useCallback(() => {
    setCards(buildShuffledDeck())
    setFlippedIds([])
    setMoves(0)
    setStartTime(Date.now())
    setElapsed(0)
    setIsLocked(false)
  }, [])

  const handleCardClick = (clickedCard) => {
    if (isLocked || clickedCard.isFlipped || clickedCard.isMatched) return
    if (flippedIds.length === 2) return

    const newFlippedIds = [...flippedIds, clickedCard.id]
    setCards((prev) =>
      prev.map((c) => (c.id === clickedCard.id ? { ...c, isFlipped: true } : c))
    )
    setFlippedIds(newFlippedIds)

    if (newFlippedIds.length === 2) {
      setIsLocked(true)
      setMoves((m) => m + 1)
      const [firstId, secondId] = newFlippedIds
      const firstCard = cards.find((c) => c.id === firstId)

      setTimeout(() => {
        setCards((prev) => {
          const secondCard = prev.find((c) => c.id === secondId)
          const isMatch = firstCard.symbol === secondCard.symbol
          return prev.map((c) => {
            if (c.id === firstId || c.id === secondId) {
              return isMatch
                ? { ...c, isMatched: true }
                : { ...c, isFlipped: false }
            }
            return c
          })
        })
        setFlippedIds([])
        setIsLocked(false)
      }, 700)
    }
  }

  return (
    <div className="hud-panel rounded-lg p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="font-mono-hud text-xs tracking-widest text-[var(--signal-cyan)] uppercase font-semibold">
            Memory Match
          </div>
          <div className="font-mono-hud text-[11px] text-[var(--text-dim)] mt-0.5">
            Find all matching unit pairs
          </div>
        </div>
        <div className="flex gap-4 font-mono-hud text-xs text-[var(--text-dim)]">
          <span>MOVES: <span className="text-[var(--text-primary)]">{moves}</span></span>
          <span>TIME: <span className="text-[var(--text-primary)]">{(elapsed / 1000).toFixed(1)}s</span></span>
        </div>
      </div>

      {isWon ? (
        <div className="text-center py-12">
          <div className="text-4xl mb-3">🏆</div>
          <div className="font-mono-hud text-lg text-[var(--signal-cyan)] font-bold mb-1">VICTORY</div>
          <div className="font-mono-hud text-sm text-[var(--text-dim)] mb-5">
            Cleared in {moves} moves, {(elapsed / 1000).toFixed(1)}s
          </div>
          <button
            onClick={resetGame}
            className="font-mono-hud text-xs uppercase tracking-wide px-4 py-2 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors cursor-pointer"
          >
            Play Again
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-3 max-w-md mx-auto">
          {cards.map((card) => (
            <button
              key={card.id}
              onClick={() => handleCardClick(card)}
              className={`aspect-square rounded-md flex items-center justify-center text-2xl transition-all duration-200 cursor-pointer ${
                card.isMatched
                  ? 'bg-[var(--signal-cyan-bg)] border-2 border-[var(--signal-cyan)] scale-95'
                  : card.isFlipped
                  ? 'bg-[var(--panel-raised)] border-2 border-[var(--steel-bright)]'
                  : 'bg-[var(--panel)] border-2 border-[var(--steel)] hover:border-[var(--steel-bright)]'
              }`}
            >
              {(card.isFlipped || card.isMatched) ? card.symbol : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
