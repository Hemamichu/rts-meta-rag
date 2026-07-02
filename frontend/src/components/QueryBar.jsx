const EXAMPLE_QUERIES = [
  'should I open with liberators against zerg',
  'is fast baneling bust still good in zvt',
  'are adept all-ins good right now',
  'best build order for protoss vs protoss',
]

/**
 * QueryBar -- the main search input, styled like a command console rather
 * than a generic search box, matching the strategic-HUD register.
 */
export default function QueryBar({ value, onChange, onSubmit, isLoading }) {
  const handleSubmit = (e) => {
    e.preventDefault()
    if (value.trim() && !isLoading) onSubmit(value)
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex items-center gap-3 hud-panel rounded-lg px-4 py-3 focus-within:border-[var(--signal-cyan)] transition-colors">
          <span className="font-mono-hud text-[var(--signal-cyan)] text-sm select-none">{'>'}</span>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Ask about a strategy, build, or matchup..."
            className="flex-1 bg-transparent outline-none text-[var(--text-primary)] placeholder:text-[var(--text-dim)] font-mono-hud text-sm"
          />
          <button
            type="submit"
            disabled={isLoading || !value.trim()}
            className="font-mono-hud text-xs uppercase tracking-wide px-3 py-1.5 rounded border border-[var(--signal-cyan)] text-[var(--signal-cyan)] hover:bg-[var(--signal-cyan-bg)] transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            {isLoading ? 'Querying…' : 'Query'}
          </button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2 mt-3">
        {EXAMPLE_QUERIES.map((q) => (
          <button
            key={q}
            onClick={() => onSubmit(q)}
            disabled={isLoading}
            className="font-mono-hud text-[11px] text-[var(--text-dim)] border border-[var(--steel)] rounded-full px-3 py-1 hover:border-[var(--steel-bright)] hover:text-[var(--text-primary)] transition-colors disabled:opacity-40 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  )
}
