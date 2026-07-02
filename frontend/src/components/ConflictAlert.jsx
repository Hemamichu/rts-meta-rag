/**
 * ConflictAlert -- shown when the conflict detector flags that retrieved
 * evidence spans multiple, contradicting patch eras. Styled like an
 * in-game alert/warning banner (amber, pulsing border) since that's the
 * native visual language of the subject matter.
 */
export default function ConflictAlert({ explanation }) {
  if (!explanation) return null

  return (
    <div className="pulse-alert flex gap-3 items-start rounded-lg border border-[var(--alert-amber)] bg-[var(--alert-amber-bg)] p-4">
      <svg
        className="w-5 h-5 text-[var(--alert-amber)] flex-shrink-0 mt-0.5"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
      </svg>
      <div>
        <div className="font-mono-hud text-xs tracking-widest text-[var(--alert-amber)] uppercase font-semibold mb-1">
          Temporal Conflict Detected
        </div>
        <p className="text-sm text-[var(--text-primary)] leading-relaxed">{explanation}</p>
      </div>
    </div>
  )
}
