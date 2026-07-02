import { useState } from 'react'
import TabNav from './components/TabNav'
import MetawatchView from './components/MetawatchView'
import Arcade from './components/Arcade'

export default function App() {
  const [activeTab, setActiveTab] = useState('metawatch')

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-6 py-10">
      <header className="mb-2">
        <div className="flex items-baseline gap-3 mb-2">
          <h1 className="font-mono-hud text-2xl font-bold tracking-tight text-[var(--text-primary)]">
            METAWATCH
          </h1>
          <span className="font-mono-hud text-xs text-[var(--signal-cyan)] tracking-widest uppercase">
            RTS Patch Intelligence
          </span>
        </div>
      </header>

      <TabNav active={activeTab} onChange={setActiveTab} />

      <main>
        {activeTab === 'metawatch' && <MetawatchView />}
        {activeTab === 'arcade' && <Arcade />}
      </main>

      <footer className="mt-16 pt-6 border-t border-[var(--steel)]">
        <p className="font-mono-hud text-[10px] text-[var(--text-dim)] text-center">
          Demo corpus -- StarCraft II patch eras shown are illustrative, not real game history.
        </p>
      </footer>
    </div>
  )
}
