"""
generator.py

Takes the structured EvidenceBundle (not raw retrieved text) and asks the
LLM to answer -- but the prompt explicitly instructs it to reason about
recency and conflicts rather than just synthesizing everything it sees.

This is the key difference from plain RAG: the prompt forces the model to
treat "when was this true" as a first-class part of the reasoning, instead
of implicitly treating all retrieved text as equally current.

Uses Groq (OpenAI-compatible API, fast + free-tier friendly) for generation.
Set your key with: export GROQ_API_KEY=your_key_here
Never hardcode the key in this file or paste it into chat -- always use the
environment variable.
"""

import os
from groq import Groq
from conflict_detector import EvidenceBundle, format_bundle_for_prompt

# Groq's currently recommended general-purpose model as of this writing.
# Check https://console.groq.com/docs/models for the latest available models --
# Groq deprecates/rotates models periodically, so this string may need updating.
MODEL_NAME = "llama-3.3-70b-versatile"

SYSTEM_PROMPT = """You are an RTS strategy assistant specializing in current-meta advice.

You will be given a question and a bundle of retrieved evidence: patch notes, strategy
guides, and forum discussion, each tagged with the patch version and date it's from.

CRITICAL RULES:
1. Balance patches can make old strategy advice WRONG. Always prioritize the most
   recent patch's information over older patches when they conflict.
2. If the evidence bundle flags a TEMPORAL CONFLICT, you MUST explicitly mention
   in your answer that the advice changed, state what changed, and give the CURRENT
   correct answer -- do not silently blend old and new advice together.
3. If the retrieved evidence doesn't actually contain enough information to answer
   the question (e.g., wrong topic, no relevant patch data), say so plainly instead
   of guessing. Do not fabricate balance numbers or strategy claims not in the evidence.
4. Cite which patch each claim comes from in your answer (e.g., "as of patch 5.1.2...").
5. Keep answers concise and actionable -- this is for a player who wants to know what
   to actually do, not a history lesson, but the recency reasoning must still be visible.
"""


def generate_answer(bundle: EvidenceBundle, client: Groq | None = None) -> str:
    if client is None:
        api_key = os.environ.get("GROQ_API_KEY")
        if not api_key:
            raise RuntimeError(
                "GROQ_API_KEY environment variable not set. "
                "Run: export GROQ_API_KEY=your_key_here (never hardcode it in this file)."
            )
        client = Groq(api_key=api_key)

    evidence_text = format_bundle_for_prompt(bundle)

    user_prompt = f"""Question: {bundle.query}

Evidence bundle:
{evidence_text}

Answer the question following the rules in your system prompt."""

    response = client.chat.completions.create(
        model=MODEL_NAME,
        max_tokens=500,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt},
        ],
    )

    return response.choices[0].message.content


if __name__ == "__main__":
    from vector_store import VectorStore
    from conflict_detector import build_evidence_bundle
    from pathlib import Path

    store = VectorStore()
    store.load_corpus(str(Path(__file__).parent.parent / "data" / "corpus.json"))

    query = "should I open with liberators against zerg"
    retrieved = store.search(query, top_k=6)
    bundle = build_evidence_bundle(query, retrieved)

    print("=" * 70)
    print("EVIDENCE BUNDLE SENT TO MODEL:")
    print("=" * 70)
    print(format_bundle_for_prompt(bundle))

    print("=" * 70)
    print("GENERATED ANSWER:")
    print("=" * 70)
    answer = generate_answer(bundle)
    print(answer)

