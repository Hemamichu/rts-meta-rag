import { useState, useEffect, useCallback } from 'react'

/**
 * PatchTrivia -- the one Arcade game that's a direct callback to the main
 * project: questions are generated from the actual corpus data (via
 * /api/trivia), not hardcoded, so as the corpus grows with real patch
 * notes, the trivia pool grows with it for free.
 */
export default function PatchTrivia() {
  const [questions, setQuestions] = useState(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [selectedChoice, setSelectedChoice] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchQuestions = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/trivia')
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Request failed (${res.status})`)
      }
      const data = await res.json()
      setQuestions(data.questions)
      setCurrentIndex(0)
      setScore(0)
      setSelectedChoice(null)
    } catch (err) {
      setError(
        err.message?.includes('fetch')
          ? 'Could not reach the backend. Is the FastAPI server running on port 8000?'
          : err.message
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchQuestions()
  }, [fetchQuestions])

  const handleChoice = (choice) => {
    if (selectedChoice) return // already answered this question
    setSelectedChoice(choice)
    if (choice === questions[currentIndex].correct_answer) {
      setScore((s) => s + 1)
    }
  }

  const handleNext = () => {
    setSelectedChoice(null)
    setCurrentIndex((i) => i + 1)
  }

  const isFinished = questions && currentIndex >= questions.length
  const currentQuestion = questions && !isFinished ? questions[currentIndex] : null

  return (
    <div className="hud-panel rounded-lg p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <div className="font-mono-hud text-xs tracking-widest text-[var(--signal-cyan)] uppercase font-semibold">
            Patch Trivia
          </div>
          <div className="font-mono-hud text-[11px] text-[var(--text-dim)] mt-0.5">
            Questions generated live from the corpus data
          </div>
        </div>
        {questions && !isFinished && (
          <div className="font-mono-hud text-xs text-[var(--text-dim)]">
            Q<span className="text-[var(--text-primary)]">{currentIndex + 1}</span>/{questions.length}
          </div>
        )}
      </div>

      {isLoading && (
        <p className="font-mono-hud text-sm text-[var(--text-dim)] text-center py-10">Loading questions…</p>
      )}

      {error && (
        <div className="text-center py-8">
          <p className="font-mono-hud text-sm text-[var(--danger)] mb-3">{error}</p>
          <button
            onClick={fetchQuestions}
            className="font-mono-hud text-xs uppercase px-3 py-1.5 rounded border border-[var(--steel-bright)] text-[var(--text-dim)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {currentQuestion && (
        <div>
          <span className="font-mono-hud text-[10px] uppercase tracking-wide border border-[var(--steel-bright)] rounded px-1.5 py-0.5 text-[var(--text-dim)]">
            {currentQuestion.civ_or_race}
          </span>
          <p className="text-sm text-[var(--text-primary)] leading-relaxed mt-3 mb-5">
            {currentQuestion.question}
          </p>

          <div className="grid grid-cols-2 gap-3">
            {currentQuestion.choices.map((choice) => {
              const isCorrectChoice = choice === currentQuestion.correct_answer
              const isSelected = choice === selectedChoice
              let styles = 'border-[var(--steel)] text-[var(--text-primary)] hover:border-[var(--steel-bright)]'
              if (selectedChoice) {
                if (isCorrectChoice) {
                  styles = 'border-[var(--signal-cyan)] bg-[var(--signal-cyan-bg)] text-[var(--signal-cyan)]'
                } else if (isSelected) {
                  styles = 'border-[var(--danger)] bg-[rgba(232,93,93,0.1)] text-[var(--danger)]'
                } else {
                  styles = 'border-[var(--steel)] text-[var(--text-dim)] opacity-50'
                }
              }
              return (
                <button
                  key={choice}
                  onClick={() => handleChoice(choice)}
                  disabled={!!selectedChoice}
                  className={`font-mono-hud text-sm font-semibold rounded-md border-2 py-3 transition-colors cursor-pointer ${styles}`}
                >
                  patch {choice}
                </button>
              )
            })}
          </div>

          {selectedChoice && (
            <div className="mt-5 text-center">
              <button
                onClick={handleNext}
                className="font-mono-hud text-xs uppercase tracking-wide px-4 py-2 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors cursor-pointer"
              >
                {currentIndex + 1 >= questions.length ? 'See Results' : 'Next Question'}
              </button>
            </div>
          )}
        </div>
      )}

      {isFinished && (
        <div className="text-center py-8">
          <div className="font-mono-hud text-xs tracking-widest text-[var(--text-dim)] uppercase mb-2">
            Final Score
          </div>
          <div className="font-mono-hud text-3xl font-bold text-[var(--signal-cyan)] mb-5">
            {score} / {questions.length}
          </div>
          <button
            onClick={fetchQuestions}
            className="font-mono-hud text-xs uppercase tracking-wide px-4 py-2 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors cursor-pointer"
          >
            Play Again
          </button>
        </div>
      )}
    </div>
  )
}
