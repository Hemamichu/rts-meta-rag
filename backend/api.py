"""
api.py

FastAPI backend exposing the RTS Meta Synthesizer pipeline as a REST API.

Endpoints:
  GET  /api/health        -- basic health check
  POST /api/query         -- full pipeline: retrieve -> detect conflicts -> generate answer
  GET  /api/corpus        -- list corpus entries (for browsing/debugging in the UI)
  GET  /api/eval          -- run the eval harness, return scored results

Run with: uvicorn api:app --reload --port 8000
"""

import sys
import os
import traceback
from pathlib import Path
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

sys.path.insert(0, str(Path(__file__).parent / "src"))
sys.path.insert(0, str(Path(__file__).parent / "eval"))

from vector_store import VectorStore
from conflict_detector import build_evidence_bundle, format_bundle_for_prompt

app = FastAPI(title="RTS Meta Synthesizer API")

# Frontend runs on a different port during development (Vite default 5173),
# so CORS must explicitly allow it. In production, lock this down to your
# actual deployed frontend origin instead of "*".
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Load the corpus once at startup, not per-request -- re-fitting the TF-IDF
# vocabulary on every request would be slow and pointless since the corpus
# doesn't change between requests.
store = VectorStore()
CORPUS_PATH = str(Path(__file__).parent / "data" / "corpus.json")
store.load_corpus(CORPUS_PATH)


class QueryRequest(BaseModel):
    query: str
    top_k: int = 6
    generate: bool = True  # if False, skip the LLM call and only return retrieval+conflict data


class ChunkResponse(BaseModel):
    id: str
    type: str
    patch: str
    date: str
    civ_or_race: str
    text: str
    similarity: float


class QueryResponse(BaseModel):
    query: str
    chunks: list[ChunkResponse]
    has_temporal_conflict: bool
    conflict_explanation: Optional[str] = None
    most_recent_patch: Optional[str] = None
    most_recent_date: Optional[str] = None
    answer: Optional[str] = None
    answer_error: Optional[str] = None


@app.get("/api/health")
def health():
    return {"status": "ok", "corpus_size": len(store.records)}


@app.get("/api/corpus")
def get_corpus():
    return {"records": store.records}


@app.post("/api/query", response_model=QueryResponse)
def query(req: QueryRequest):
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    retrieved = store.search(req.query, top_k=req.top_k)
    bundle = build_evidence_bundle(req.query, retrieved)

    response = QueryResponse(
        query=req.query,
        chunks=[ChunkResponse(**c) for c in bundle.chunks_by_recency],
        has_temporal_conflict=bundle.has_temporal_conflict,
        conflict_explanation=bundle.conflict_explanation,
        most_recent_patch=bundle.most_recent_patch,
        most_recent_date=bundle.most_recent_date,
    )

    if req.generate:
        try:
            # Imported lazily so the server can still start and serve
            # retrieval-only requests even if GROQ_API_KEY isn't set yet.
            from generator import generate_answer
            response.answer = generate_answer(bundle)
        except Exception as e:
            # Surface the error to the frontend instead of crashing the
            # request -- the UI can show "generation unavailable" while
            # still displaying the retrieval + conflict data, which is
            # useful on its own.
            response.answer_error = str(e)

    return response


@app.get("/api/eval")
def run_eval_endpoint():
    try:
        from run_eval import run_eval
        results, accuracy = run_eval()
        return {"results": results, "accuracy": accuracy}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Eval run failed: {e}\n{traceback.format_exc()}")


@app.get("/api/trivia")
def get_trivia():
    """
    Generates trivia questions deterministically from the corpus's patch_note
    entries -- no LLM call involved, so this works even without GROQ_API_KEY
    set. Each question asks "what patch changed X", with the correct patch
    as the answer and 3 other patches from the corpus as plausible wrong
    answers. This keeps the Arcade section's trivia game fully self-contained
    and reliable, independent of the generation pipeline's availability.
    """
    import random

    patch_notes = [r for r in store.records if r["type"] == "patch_note"]
    all_patches = sorted({r["patch"] for r in store.records if r["patch"] != "all"})

    if len(patch_notes) < 2 or len(all_patches) < 4:
        raise HTTPException(status_code=500, detail="Corpus too small to generate trivia (need >=2 patch notes and >=4 distinct patches)")

    questions = []
    for note in patch_notes:
        correct_patch = note["patch"]
        wrong_options = [p for p in all_patches if p != correct_patch]
        random.shuffle(wrong_options)
        choices = wrong_options[:3] + [correct_patch]
        random.shuffle(choices)

        # Build a question stem from the patch note text, stripped of its own
        # patch number so the answer isn't given away in the question itself.
        stem = note["text"].split(":", 1)[-1].strip() if ":" in note["text"] else note["text"]

        questions.append({
            "id": note["id"],
            "question": f"Which patch made this change? \"{stem}\"",
            "choices": choices,
            "correct_answer": correct_patch,
            "civ_or_race": note["civ_or_race"],
        })

    random.shuffle(questions)
    return {"questions": questions}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
