/**
 * AnswerPanel -- shows the LLM-generated answer, prominently labeled with
 * the patch it's grounded in. If generation failed (e.g. no GROQ_API_KEY
 * set), shows a clear, actionable error instead of hiding the problem --
 * the retrieval/conflict data above is still useful even without this.
 */
export default function AnswerPanel({ answer, answerError, mostRecentPatch }) {
  if (!answer && !answerError) return null

  if (answerError) {
    return (
      <div className="hud-panel rounded-lg p-5 border-[var(--danger)]">
        <div className="font-mono-hud text-xs tracking-widest text-[var(--danger)] uppercase font-semibold mb-2">
          Generation Unavailable
        </div>
        <p className="text-sm text-[var(--text-dim)] leading-relaxed font-mono-hud">{answerError}</p>
        <p className="text-xs text-[var(--text-dim)] mt-2">
          Retrieval and conflict-detection results above are still valid -- this only affects the
          generated natural-language answer.
        </p>
      </div>
    )
  }

  return (
    <div className="hud-panel rounded-lg p-5 border-[var(--signal-cyan)]">
      <div className="flex items-center justify-between mb-3">
        <span className="font-mono-hud text-xs tracking-widest text-[var(--signal-cyan)] uppercase font-semibold">
          Synthesized Answer
        </span>
        {mostRecentPatch && (
          <span className="font-mono-hud text-[10px] text-[var(--text-dim)]">
            grounded in patch {mostRecentPatch}
          </span>
        )}
      </div>
      <p className="text-sm text-[var(--text-primary)] leading-relaxed whitespace-pre-wrap">{answer}</p>
    </div>
  )
}
