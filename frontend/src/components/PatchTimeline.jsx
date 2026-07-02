import { useMemo } from 'react'

/**
 * PatchTimeline -- the signature element of this UI.
 *
 * Plots retrieved evidence chunks along a horizontal date axis, grouped by
 * patch era. This directly visualizes the core mechanic of the project:
 * strategy advice isn't timeless, it's tied to a patch era, and eras can
 * contradict each other. The most recent era is highlighted in cyan
 * ("current truth"); older eras are dimmed ("superseded").
 */
export default function PatchTimeline({ chunks, mostRecentDate }) {
  const eras = useMemo(() => {
    if (!chunks?.length) return []

    // Group chunks by patch version, since multiple chunks can share a patch
    const byPatch = {}
    for (const chunk of chunks) {
      if (!byPatch[chunk.patch]) {
        byPatch[chunk.patch] = { patch: chunk.patch, date: chunk.date, chunks: [] }
      }
      byPatch[chunk.patch].chunks.push(chunk)
      // Keep the earliest date seen for this patch as its anchor date
      if (chunk.date < byPatch[chunk.patch].date) {
        byPatch[chunk.patch].date = chunk.date
      }
    }

    return Object.values(byPatch)
      .filter((e) => e.patch !== 'all')
      .sort((a, b) => (a.date < b.date ? -1 : 1))
  }, [chunks])

  if (eras.length === 0) return null

  return (
    <div className="hud-panel rounded-lg p-5">
      <div className="flex items-center justify-between mb-4">
        <span className="font-mono-hud text-xs tracking-widest text-[var(--text-dim)] uppercase">
          Patch Era Timeline
        </span>
        <span className="font-mono-hud text-xs text-[var(--text-dim)]">
          {eras.length} era{eras.length !== 1 ? 's' : ''} retrieved
        </span>
      </div>

      <div className="relative">
        {/* The timeline spine */}
        <div className="absolute left-0 right-0 top-[18px] h-px bg-[var(--steel)]" />

        <div className="flex justify-between relative">
          {eras.map((era, i) => {
            const isCurrent = era.date === mostRecentDate || era.patch === eras[eras.length - 1].patch
            const isLast = i === eras.length - 1

            return (
              <div key={era.patch} className="flex flex-col items-center gap-3 flex-1 min-w-0 px-1">
                {/* Node on the spine */}
                <div
                  className={`w-3 h-3 rounded-full border-2 z-10 mt-[12px] ${
                    isLast
                      ? 'bg-[var(--signal-cyan)] border-[var(--signal-cyan)] shadow-[0_0_12px_var(--signal-cyan-dim)]'
                      : 'bg-[var(--steel)] border-[var(--steel-bright)]'
                  }`}
                />

                <div className="text-center w-full">
                  <div
                    className={`font-mono-hud text-sm font-semibold ${
                      isLast ? 'text-[var(--signal-cyan)]' : 'text-[var(--text-dim)]'
                    }`}
                  >
                    {era.patch}
                  </div>
                  <div className="font-mono-hud text-[10px] text-[var(--text-dim)] mt-0.5">
                    {era.date}
                  </div>
                  <div
                    className={`text-[10px] mt-1 uppercase tracking-wide font-medium ${
                      isLast ? 'text-[var(--signal-cyan)]' : 'text-[var(--text-dim)]'
                    }`}
                  >
                    {isLast ? 'Current' : 'Superseded'}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
