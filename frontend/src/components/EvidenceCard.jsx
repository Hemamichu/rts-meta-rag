const TYPE_LABELS = {
  patch_note: 'Patch Note',
  guide: 'Guide',
  forum: 'Forum',
}

const TYPE_COLORS = {
  patch_note: 'text-[var(--signal-cyan)] border-[var(--signal-cyan)]',
  guide: 'text-[var(--text-primary)] border-[var(--steel-bright)]',
  forum: 'text-[var(--text-dim)] border-[var(--steel)]',
}

/**
 * EvidenceCard -- a single retrieved chunk, shown with its patch/date
 * metadata up front so the user can see WHEN this claim is from before
 * reading WHAT it says. Recency-first display is the whole point.
 */
export default function EvidenceCard({ chunk, isStale }) {
  return (
    <div
      className={`hud-panel rounded-md p-4 transition-colors ${
        isStale ? 'opacity-60' : ''
      }`}
    >
      <div className="flex items-center justify-between mb-2 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`font-mono-hud text-[10px] uppercase tracking-wide border rounded px-1.5 py-0.5 ${
              TYPE_COLORS[chunk.type] || TYPE_COLORS.forum
            }`}
          >
            {TYPE_LABELS[chunk.type] || chunk.type}
          </span>
          <span className="font-mono-hud text-xs text-[var(--text-dim)]">
            {chunk.civ_or_race}
          </span>
        </div>
        <div className="font-mono-hud text-xs text-[var(--text-dim)] flex items-center gap-2">
          <span>patch {chunk.patch}</span>
          <span className="text-[var(--steel-bright)]">·</span>
          <span>{chunk.date}</span>
        </div>
      </div>

      <p className="text-sm text-[var(--text-primary)] leading-relaxed">{chunk.text}</p>

      <div className="mt-2 flex items-center gap-1.5">
        <div className="h-1 flex-1 rounded-full bg-[var(--steel)] overflow-hidden max-w-[100px]">
          <div
            className="h-full bg-[var(--signal-cyan)]"
            style={{ width: `${Math.min(chunk.similarity * 100 * 3, 100)}%` }}
          />
        </div>
        <span className="font-mono-hud text-[10px] text-[var(--text-dim)]">
          {chunk.similarity.toFixed(3)} sim
        </span>
      </div>
    </div>
  )
}
