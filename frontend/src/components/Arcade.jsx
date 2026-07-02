import { useState } from 'react'
import MemoryMatch from './arcade/MemoryMatch'
import Game2048 from './arcade/Game2048'
import BuildOrderClicker from './arcade/BuildOrderClicker'
import PatchTrivia from './arcade/PatchTrivia'

const GAMES = [
  { id: 'memory', label: 'Memory Match', icon: '🧠', tag: 'Classic', component: MemoryMatch },
  { id: '2048', label: '2048', icon: '🔢', tag: 'Classic', component: Game2048 },
  { id: 'speedclick', label: 'Build Order Speed-Click', icon: '⚡', tag: 'RTS', component: BuildOrderClicker },
  { id: 'trivia', label: 'Patch Trivia', icon: '📋', tag: 'RTS', component: PatchTrivia },
]

const TAG_COLOR = {
  Classic: 'text-[var(--text-dim)] border-[var(--steel-bright)]',
  RTS: 'text-[var(--signal-cyan)] border-[var(--signal-cyan)]',
}

export default function Arcade() {
  const [activeGameId, setActiveGameId] = useState(null)
  const activeGame = GAMES.find((g) => g.id === activeGameId)

  if (activeGame) {
    const GameComponent = activeGame.component
    return (
      <div>
        <button
          onClick={() => setActiveGameId(null)}
          className="font-mono-hud text-xs text-[var(--text-dim)] hover:text-[var(--signal-cyan)] mb-4 cursor-pointer transition-colors flex items-center gap-1.5"
        >
          ← Back to Arcade
        </button>
        <GameComponent />
      </div>
    )
  }

  return (
    <div>
      <p className="font-mono-hud text-sm text-[var(--text-dim)] mb-6 max-w-xl">
        A few quick diversions while you wait for the next patch. Two classics, two pulled
        straight from RTS muscle memory.
      </p>

      <div className="grid grid-cols-2 gap-4">
        {GAMES.map((game) => (
          <button
            key={game.id}
            onClick={() => setActiveGameId(game.id)}
            className="hud-panel rounded-lg p-5 text-left hover:border-[var(--signal-cyan)] transition-colors group cursor-pointer"
          >
            <div className="flex items-start justify-between mb-3">
              <span className="text-3xl">{game.icon}</span>
              <span
                className={`font-mono-hud text-[10px] uppercase tracking-wide border rounded px-1.5 py-0.5 ${TAG_COLOR[game.tag]}`}
              >
                {game.tag}
              </span>
            </div>
            <div className="font-mono-hud text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--signal-cyan)] transition-colors">
              {game.label}
            </div>
            <div className="font-mono-hud text-[11px] text-[var(--text-dim)] mt-1">
              Play now →
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
