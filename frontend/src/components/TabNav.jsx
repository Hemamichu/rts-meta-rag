/**
 * TabNav -- top-level switcher between the main strategy tool and the
 * Arcade. Styled like a game's main-menu tab strip rather than a generic
 * nav bar, to match the bolder gaming-site direction.
 */
export default function TabNav({ active, onChange }) {
  const tabs = [
    { id: 'metawatch', label: 'METAWATCH', sub: 'Strategy Intel' },
    { id: 'arcade', label: 'ARCADE', sub: '4 Games' },
  ]

  return (
    <div className="flex gap-2 mb-8 border-b border-[var(--steel)]">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={`relative px-5 py-3 font-mono-hud text-sm uppercase tracking-wider transition-colors cursor-pointer ${
            active === tab.id
              ? 'text-[var(--signal-cyan)]'
              : 'text-[var(--text-dim)] hover:text-[var(--text-primary)]'
          }`}
        >
          <div className="flex items-baseline gap-2">
            <span className="font-bold">{tab.label}</span>
            <span className="text-[10px] opacity-70 normal-case">{tab.sub}</span>
          </div>
          {active === tab.id && (
            <div className="absolute bottom-0 left-0 right-0 h-[2px] bg-[var(--signal-cyan)] shadow-[0_0_8px_var(--signal-cyan)]" />
          )}
        </button>
      ))}
    </div>
  )
}
