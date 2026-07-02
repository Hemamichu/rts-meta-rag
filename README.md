# METAWATCH — RTS Patch-Conflict-Aware RAG

A RAG system for RTS strategy advice (StarCraft II as the seed example) that treats
balance patches as a first-class signal. Plain RAG retrieves "similar" text and
blends it into an answer; this project explicitly detects when retrieved advice
spans multiple, contradicting balance-patch eras, and surfaces that conflict
instead of silently giving you outdated advice — with a React UI styled like a
tactical strategy-game HUD.

## The core problem this demonstrates

RTS strategy advice has an expiration date. A guide saying "Liberator mech is the
best TvZ opening" can be completely wrong six months later if a balance patch
nerfs Liberators. Plain similarity-based RAG has no way to know this — an old,
outdated guide and a new, correct guide can score equally well on similarity,
because they're both "about Liberators in TvZ."

## Architecture

```
data/corpus.json           -- seed corpus: patch notes + guides + forum posts,
                               each tagged with patch version, date, civ/race

src/vector_store.py        -- retrieval layer. Deliberately simple: TF-IDF style
                               embedding + cosine similarity, NO chromadb/sentence-
                               transformers, so the mechanics are fully visible.
                               Swap embed() for a real embedding API later.

src/conflict_detector.py   -- the actual novel logic. Groups retrieved chunks by
                               topic (majority vote over top-3 by similarity),
                               then by PATCH VERSION (not raw date -- a patch
                               note, guide, and forum post about the same patch
                               have different dates but must be treated as one
                               era), and flags when older guide/forum content
                               conflicts with a more recent patch.

src/generator.py           -- takes the structured EvidenceBundle (not raw text)
                               and prompts an LLM (Groq / Llama 3.3 70B) to
                               explicitly reason about recency, surface conflicts,
                               and abstain when evidence is insufficient.
                               Requires GROQ_API_KEY.

backend/api.py              -- FastAPI server exposing the pipeline as a REST API
                               for the frontend: POST /api/query, GET /api/corpus,
                               GET /api/eval, GET /api/trivia, GET /api/health.
                               (backend/ contains its own copies of src/, data/,
                               eval/ so it's self-contained and deployable on its own)

frontend/                   -- React + Vite + Tailwind v4 UI. Tactical-HUD visual
                               direction: dark void background, amber alert
                               banners for conflicts, cyan signal color for
                               "current/correct" state, monospace data display.
                               Signature element: the patch-era timeline showing
                               retrieved evidence plotted across dates, with the
                               conflicting/superseded era visually dimmed.

eval/test_questions.json    -- hand-labeled test set: conflict cases, clean
                               single-era cases, and out-of-corpus cases that
                               should trigger abstention.

eval/run_eval.py             -- scores retrieval + conflict detection (no API key
                               needed) against the labeled test set.
```

## Honest results from building this

This is the part that actually matters for a portfolio writeup — not "it works,"
but the iteration:

| Stage | Accuracy | What was wrong |
|---|---|---|
| First working version | 43% (3/7) | Topic-grouping picked the wrong civ/race when chunks tied closely in similarity |
| After fixing topic grouping (similarity-rank, not date-rank) | 57% (4/7) | Still failing on out-of-corpus + a Disruptor query misrouted to Terran |
| After majority-vote topic detection | 57% (4/7) | No change — confirmed the bug was upstream, in retrieval itself |
| After fixing tokenizer (version numbers as single tokens, basic stemming) | 71% (5/7) | Remaining failures are out-of-corpus queries scoring above the abstention threshold |
| After fixing patch-vs-date grouping bug (found via UI screenshot review) | **71% (5/7), correct conflict text** | The conflict explanation was listing the same patch as both "older" and "newest" because two chunks shared a patch but had different dates. Logic now groups by patch version, not raw date. |

**Remaining known limitation:** the two failing eval cases are both abstention
cases — queries about topics genuinely absent from the corpus (PvP mirror
matchups, Carrier counters) still score above the similarity threshold, because
a bag-of-words embedder matches on shared RTS vocabulary rather than actual
semantic relevance. The fix is to swap in a real embedding model (see Next Steps).

## How to run it (full stack)

You need two terminals running simultaneously: the backend API and the frontend dev server.

### 1. Backend (FastAPI)

```bash
cd backend
pip install fastapi uvicorn groq numpy

# Get a free Groq API key at https://console.groq.com
# NEVER hardcode it in any file -- always use the environment variable
export GROQ_API_KEY=your_key_here

uvicorn api:app --reload --port 8000
```

Leave this running. You should see `Uvicorn running on http://0.0.0.0:8000`.

Without `GROQ_API_KEY` set, the backend still runs and retrieval/conflict-detection
still works — the UI will show a clear "Generation Unavailable" message in place
of the synthesized answer, without breaking anything else.

### 2. Frontend (React + Vite)

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the URL it prints (usually `http://localhost:5173`). The Vite dev server
proxies `/api/*` requests to the backend on port 8000 automatically (configured
in `vite.config.js`), so you don't need to deal with CORS or hardcode a host.

### 3. Try it

Click one of the example query chips, or type your own question. You should see:
- A patch-era timeline showing which patches were retrieved
- An amber conflict banner if the retrieved advice spans contradicting eras
- A generated answer (if `GROQ_API_KEY` is set) that explicitly reasons about recency
- All retrieved evidence chunks, with outdated ones visually dimmed

### Testing without the UI

```bash
# Retrieval + conflict detection only (no API key needed)
python3 src/vector_store.py
python3 src/conflict_detector.py

# Eval harness
python3 eval/run_eval.py

# Full generation test (needs GROQ_API_KEY)
python3 src/generator.py
```

## Known sandbox-development note

This project was built and tested in a sandboxed environment where background
server processes don't persist between separate command invocations — so each
verification step (API test, screenshot, eval run) had to start the servers and
run the check within a single shell call. This has no bearing on running it on
your own machine, where `uvicorn api:app --reload` and `npm run dev` behave like
any normal local dev server and stay running in their own terminal.

## Arcade

A second tab in the same app, with 4 lightweight mini-games for engagement —
separate from the RAG functionality, but two of them tie back to the project:

- **Memory Match** (classic) — card-flip matching with unit-icon symbols
- **2048** (classic) — standard sliding-tile merge game, full keyboard + touch support
- **Build Order Speed-Click** (RTS-themed) — reaction-time clicker themed as executing a build order
- **Patch Trivia** (RTS-themed) — multiple-choice quiz with questions generated **live from
  the actual corpus data** via `GET /api/trivia` (no LLM call, no API key needed) — as you
  grow the corpus with real patch notes, the trivia pool grows automatically

All games live under `frontend/src/components/arcade/`, with the hub/selector
in `frontend/src/components/Arcade.jsx` and the METAWATCH ↔ Arcade tab switch
in `frontend/src/components/TabNav.jsx`.

## Natural next steps for the core RAG project (in priority order)

1. **Swap the embedder for a real model.** `sentence-transformers` (free,
   local) or an embedding API (Voyage, OpenAI). This should fix the
   remaining abstention failures and is the highest-leverage improvement.
2. **Grow the corpus with real data.** Scrape actual SC2/AoE patch notes
   (well-structured on official sites) and pair with real guide/forum text,
   tagged the same way. Your own game knowledge is the unfair advantage here —
   you can correctly tag ambiguous community content a non-player couldn't.
3. **Add a groundedness check after generation** — verify the generated
   answer's claims actually trace back to the cited evidence, catching cases
   where the model drifts even with good retrieval.
4. **Expand the eval set** to 20-30 questions across more matchups/units once
   the corpus grows, and track accuracy over time as a real metric.
5. **Deploy it** — e.g. backend on Render/Fly.io, frontend on Vercel/Netlify —
   so it's a live, shareable demo rather than just code.

## Next steps for the Arcade

- Add more games incrementally once the current 4 are solid (the design
  supports dropping in new components under `arcade/` and registering them
  in `Arcade.jsx`'s `GAMES` array — no other wiring needed).
- Persist high scores using the artifact storage pattern, or a simple
  backend endpoint, if you want scores to survive a page refresh.
- Once the corpus grows with real AoE/SC2 data, Patch Trivia's question pool
  grows automatically with no code changes — it's a good way to sanity-check
  new corpus entries are tagged correctly.
