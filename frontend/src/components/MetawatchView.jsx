import { useState, useCallback } from 'react'
import QueryBar from './QueryBar'
import PatchTimeline from './PatchTimeline'
import ConflictAlert from './ConflictAlert'
import EvidenceCard from './EvidenceCard'
import AnswerPanel from './AnswerPanel'

export default function MetawatchView() {
  const [queryText, setQueryText] = useState('')
  const [result, setResult] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)

  const runQuery = useCallback(async (q) => {
    setIsLoading(true)
    setError(null)
    setQueryText(q)

    try {
      const res = await fetch('/api/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, top_k: 6, generate: true }),
      })

      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.detail || `Request failed with status ${res.status}`)
      }

      const data = await res.json()
      setResult(data)
    } catch (err) {
      setError(
        err.message?.includes('fetch')
          ? 'Could not reach the backend. Is the FastAPI server running on port 8000?'
          : err.message
      )
      setResult(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  // A chunk counts as "stale" for dimming purposes if there's a flagged
  // conflict AND this chunk's patch isn't the most recent one.
  const isStaleChunk = (chunk) => {
    if (!result?.has_temporal_conflict) return false
    return chunk.patch !== result.most_recent_patch
  }

  return (
    <div>
      <p className="text-sm text-[var(--text-dim)] max-w-xl mb-6">
        Strategy advice that knows it has an expiration date. Ask a question and this system
        flags when retrieved guidance spans contradicting balance-patch eras, instead of
        silently blending outdated advice into the answer.
      </p>

      <div className="space-y-6">
        <QueryBar
          value={queryText}
          onChange={setQueryText}
          onSubmit={runQuery}
          isLoading={isLoading}
        />

        {error && (
          <div className="hud-panel rounded-lg p-4 border-[var(--danger)]">
            <p className="font-mono-hud text-sm text-[var(--danger)]">{error}</p>
          </div>
        )}

        {isLoading && (
          <div className="hud-panel rounded-lg p-8 text-center">
            <span className="font-mono-hud text-sm text-[var(--text-dim)] animate-pulse">
              Scanning patch archives…
            </span>
          </div>
        )}

        {result && !isLoading && (
          <div className="space-y-6">
            <PatchTimeline chunks={result.chunks} mostRecentDate={result.most_recent_date} />

            {result.has_temporal_conflict && (
              <ConflictAlert explanation={result.conflict_explanation} />
            )}

            <AnswerPanel
              answer={result.answer}
              answerError={result.answer_error}
              mostRecentPatch={result.most_recent_patch}
            />

            <div>
              <div className="font-mono-hud text-xs tracking-widest text-[var(--text-dim)] uppercase mb-3">
                Retrieved Evidence ({result.chunks.length})
              </div>
              <div className="grid gap-3">
                {result.chunks.map((chunk) => (
                  <EvidenceCard key={chunk.id} chunk={chunk} isStale={isStaleChunk(chunk)} />
                ))}
              </div>
            </div>
          </div>
        )}

        {!result && !isLoading && !error && (
          <div className="hud-panel rounded-lg p-10 text-center">
            <p className="font-mono-hud text-sm text-[var(--text-dim)]">
              Enter a question above, or try one of the example queries.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
