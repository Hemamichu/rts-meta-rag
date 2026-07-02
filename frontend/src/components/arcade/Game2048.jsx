import { useState, useEffect, useCallback, useRef } from 'react'

const GRID_SIZE = 4

function createEmptyGrid() {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0))
}

function addRandomTile(grid) {
  const empty = []
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      if (grid[r][c] === 0) empty.push([r, c])
    }
  }
  if (empty.length === 0) return grid
  const [r, c] = empty[Math.floor(Math.random() * empty.length)]
  const newGrid = grid.map((row) => [...row])
  newGrid[r][c] = Math.random() < 0.9 ? 2 : 4
  return newGrid
}

function slideRowLeft(row) {
  const filtered = row.filter((v) => v !== 0)
  const merged = []
  let scoreGain = 0
  let i = 0
  while (i < filtered.length) {
    if (filtered[i] === filtered[i + 1]) {
      merged.push(filtered[i] * 2)
      scoreGain += filtered[i] * 2
      i += 2
    } else {
      merged.push(filtered[i])
      i += 1
    }
  }
  while (merged.length < GRID_SIZE) merged.push(0)
  return { row: merged, scoreGain }
}

function rotateGrid(grid) {
  // Rotate 90 degrees clockwise -- lets us implement only "move left" and
  // reuse it for all four directions by rotating before/after.
  const size = grid.length
  const rotated = createEmptyGrid()
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      rotated[c][size - 1 - r] = grid[r][c]
    }
  }
  return rotated
}

function moveGrid(grid, direction) {
  let working = grid.map((row) => [...row])
  let rotations = { left: 0, up: 1, right: 2, down: 3 }[direction]

  for (let i = 0; i < rotations; i++) working = rotateGrid(working)

  let totalScoreGain = 0
  let moved = false
  const result = working.map((row) => {
    const before = row.join(',')
    const { row: newRow, scoreGain } = slideRowLeft(row)
    if (newRow.join(',') !== before) moved = true
    totalScoreGain += scoreGain
    return newRow
  })

  let final = result
  for (let i = 0; i < (4 - rotations) % 4; i++) final = rotateGrid(final)

  return { grid: final, scoreGain: totalScoreGain, moved }
}

function isGameOver(grid) {
  for (const dir of ['left', 'right', 'up', 'down']) {
    if (moveGrid(grid, dir).moved) return false
  }
  return true
}

const TILE_COLORS = {
  2: 'bg-[var(--steel)] text-[var(--text-primary)]',
  4: 'bg-[var(--steel-bright)] text-[var(--text-primary)]',
  8: 'bg-[#3a5a6e] text-white',
  16: 'bg-[#2d7a8a] text-white',
  32: 'bg-[#1f9aae] text-white',
  64: 'bg-[var(--signal-cyan)] text-[var(--void)]',
  128: 'bg-[#f0a830] text-[var(--void)]',
  256: 'bg-[#f0a830] text-[var(--void)]',
  512: 'bg-[#f08830] text-[var(--void)]',
  1024: 'bg-[#f06830] text-white',
  2048: 'bg-[#e85d5d] text-white shadow-[0_0_16px_#e85d5d]',
}

export default function Game2048() {
  const [grid, setGrid] = useState(() => addRandomTile(addRandomTile(createEmptyGrid())))
  const [score, setScore] = useState(0)
  const [gameOver, setGameOver] = useState(false)
  const containerRef = useRef(null)

  const handleMove = useCallback(
    (direction) => {
      if (gameOver) return
      setGrid((prevGrid) => {
        const { grid: movedGrid, scoreGain, moved } = moveGrid(prevGrid, direction)
        if (!moved) return prevGrid
        setScore((s) => s + scoreGain)
        const withNewTile = addRandomTile(movedGrid)
        if (isGameOver(withNewTile)) setGameOver(true)
        return withNewTile
      })
    },
    [gameOver]
  )

  useEffect(() => {
    const handleKeyDown = (e) => {
      const map = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' }
      if (map[e.key]) {
        e.preventDefault()
        handleMove(map[e.key])
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleMove])

  const resetGame = () => {
    setGrid(addRandomTile(addRandomTile(createEmptyGrid())))
    setScore(0)
    setGameOver(false)
  }

  // Basic touch swipe support for mobile
  const touchStart = useRef(null)
  const handleTouchStart = (e) => {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }
  const handleTouchEnd = (e) => {
    if (!touchStart.current) return
    const dx = e.changedTouches[0].clientX - touchStart.current.x
    const dy = e.changedTouches[0].clientY - touchStart.current.y
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 30) return
    if (Math.abs(dx) > Math.abs(dy)) {
      handleMove(dx > 0 ? 'right' : 'left')
    } else {
      handleMove(dy > 0 ? 'down' : 'up')
    }
    touchStart.current = null
  }

  return (
    <div className="hud-panel rounded-lg p-6" ref={containerRef} tabIndex={0}>
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="font-mono-hud text-xs tracking-widest text-[var(--signal-cyan)] uppercase font-semibold">
            2048
          </div>
          <div className="font-mono-hud text-[11px] text-[var(--text-dim)] mt-0.5">
            Arrow keys to move · merge tiles to 2048
          </div>
        </div>
        <div className="font-mono-hud text-xs text-[var(--text-dim)]">
          SCORE: <span className="text-[var(--text-primary)] font-semibold">{score}</span>
        </div>
      </div>

      <div
        className="grid grid-cols-4 gap-2 max-w-sm mx-auto bg-[var(--void)] p-2 rounded-md border border-[var(--steel)]"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {grid.flat().map((value, i) => (
          <div
            key={i}
            className={`aspect-square rounded flex items-center justify-center font-mono-hud font-bold text-lg transition-all duration-150 ${
              value === 0 ? 'bg-[var(--panel)]' : TILE_COLORS[value] || 'bg-[var(--danger)] text-white'
            }`}
          >
            {value !== 0 && value}
          </div>
        ))}
      </div>

      {gameOver && (
        <div className="text-center mt-4">
          <div className="font-mono-hud text-sm text-[var(--alert-amber)] font-bold mb-2">
            NO MOVES REMAINING — FINAL SCORE: {score}
          </div>
          <button
            onClick={resetGame}
            className="font-mono-hud text-xs uppercase tracking-wide px-4 py-2 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors cursor-pointer"
          >
            Try Again
          </button>
        </div>
      )}

      {/* On-screen controls for mobile/no-keyboard use */}
      <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto mt-5">
        <div />
        <button onClick={() => handleMove('up')} className="font-mono-hud text-[var(--text-dim)] border border-[var(--steel)] rounded py-2 hover:border-[var(--steel-bright)] cursor-pointer">↑</button>
        <div />
        <button onClick={() => handleMove('left')} className="font-mono-hud text-[var(--text-dim)] border border-[var(--steel)] rounded py-2 hover:border-[var(--steel-bright)] cursor-pointer">←</button>
        <button onClick={() => handleMove('down')} className="font-mono-hud text-[var(--text-dim)] border border-[var(--steel)] rounded py-2 hover:border-[var(--steel-bright)] cursor-pointer">↓</button>
        <button onClick={() => handleMove('right')} className="font-mono-hud text-[var(--text-dim)] border border-[var(--steel)] rounded py-2 hover:border-[var(--steel-bright)] cursor-pointer">→</button>
      </div>
    </div>
  )
}
