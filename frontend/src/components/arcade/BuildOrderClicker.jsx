import { useState, useEffect, useRef, useCallback } from 'react'

// Themed "build order" steps -- purely flavor text, no real game data needed
const BUILD_STEPS = [
  'Build Supply Depot',
  'Build Barracks',
  'Train SCV',
  'Build Refinery',
  'Train Marine',
  'Build Factory',
  'Research Stim Pack',
  'Build Engineering Bay',
  'Train Marauder',
  'Expand to Natural',
]

const ROUND_COUNT = 10

export default function BuildOrderClicker() {
  const [status, setStatus] = useState('idle') // idle | playing | finished
  const [currentStep, setCurrentStep] = useState(0)
  const [targetPos, setTargetPos] = useState({ x: 50, y: 50 })
  const [reactionTimes, setReactionTimes] = useState([])
  const [stepStartTime, setStepStartTime] = useState(null)
  const arenaRef = useRef(null)

  const placeNewTarget = useCallback(() => {
    // Keep target within a safe margin so it doesn't clip the arena edges
    setTargetPos({
      x: 10 + Math.random() * 80,
      y: 10 + Math.random() * 80,
    })
    setStepStartTime(performance.now())
  }, [])

  const startGame = () => {
    setStatus('playing')
    setCurrentStep(0)
    setReactionTimes([])
    placeNewTarget()
  }

  const handleTargetClick = () => {
    const reaction = performance.now() - stepStartTime
    const newTimes = [...reactionTimes, reaction]
    setReactionTimes(newTimes)

    if (currentStep + 1 >= ROUND_COUNT) {
      setStatus('finished')
    } else {
      setCurrentStep((s) => s + 1)
      placeNewTarget()
    }
  }

  const avgReaction =
    reactionTimes.length > 0
      ? reactionTimes.reduce((a, b) => a + b, 0) / reactionTimes.length
      : 0

  const getRank = (avgMs) => {
    if (avgMs < 350) return { label: 'PRO MICRO', color: 'var(--signal-cyan)' }
    if (avgMs < 550) return { label: 'SOLID APM', color: 'var(--text-primary)' }
    if (avgMs < 800) return { label: 'LADDER ANXIETY', color: 'var(--alert-amber)' }
    return { label: 'STILL LOADING SCREEN', color: 'var(--danger)' }
  }

  return (
    <div className="hud-panel rounded-lg p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="font-mono-hud text-xs tracking-widest text-[var(--signal-cyan)] uppercase font-semibold">
            Build Order Speed-Click
          </div>
          <div className="font-mono-hud text-[11px] text-[var(--text-dim)] mt-0.5">
            Click each build step the instant it appears
          </div>
        </div>
        {status === 'playing' && (
          <div className="font-mono-hud text-xs text-[var(--text-dim)]">
            STEP <span className="text-[var(--text-primary)]">{currentStep + 1}</span>/{ROUND_COUNT}
          </div>
        )}
      </div>

      {status === 'idle' && (
        <div className="text-center py-10">
          <p className="font-mono-hud text-sm text-[var(--text-dim)] mb-5 max-w-sm mx-auto">
            {ROUND_COUNT} build steps will appear at random spots. Click each one as fast as
            possible -- your average reaction time gets ranked at the end.
          </p>
          <button
            onClick={startGame}
            className="font-mono-hud text-xs uppercase tracking-wide px-5 py-2.5 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors cursor-pointer"
          >
            Start Build Order
          </button>
        </div>
      )}

      {status === 'playing' && (
        <div
          ref={arenaRef}
          className="relative h-72 rounded-md border border-[var(--steel)] bg-[var(--void)] overflow-hidden"
        >
          <button
            onClick={handleTargetClick}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-mono-hud text-xs uppercase px-3 py-2 rounded bg-[var(--signal-cyan-bg)] border-2 border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:scale-105 transition-transform cursor-pointer shadow-[0_0_16px_var(--signal-cyan-dim)] pulse-alert"
            style={{ left: `${targetPos.x}%`, top: `${targetPos.y}%` }}
          >
            {BUILD_STEPS[currentStep % BUILD_STEPS.length]}
          </button>
        </div>
      )}

      {status === 'finished' && (
        <div className="text-center py-8">
          <div className="font-mono-hud text-xs tracking-widest text-[var(--text-dim)] uppercase mb-2">
            Average Reaction Time
          </div>
          <div className="font-mono-hud text-3xl font-bold text-[var(--text-primary)] mb-3">
            {avgReaction.toFixed(0)}ms
          </div>
          <div
            className="font-mono-hud text-sm font-semibold uppercase tracking-wide mb-6"
            style={{ color: getRank(avgReaction).color }}
          >
            {getRank(avgReaction).label}
          </div>
          <button
            onClick={startGame}
            className="font-mono-hud text-xs uppercase tracking-wide px-4 py-2 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors cursor-pointer"
          >
            Run It Again
          </button>
        </div>
      )}
    </div>
  )
}
