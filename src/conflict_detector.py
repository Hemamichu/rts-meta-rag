"""
conflict_detector.py

Takes retrieved chunks and organizes them by recency (patch date) instead of
treating them as a flat, undated bag of "similar text". This is the core
idea that differentiates this project from plain RAG: retrieval similarity
tells you WHAT is relevant, but says nothing about WHEN it was true.

Strategy:
1. Sort retrieved chunks by date.
2. Identify the most recent patch touching the topic as the "authoritative" one.
3. Flag any older chunks whose patch note changed something the newer
   guide/forum chunks are still describing -- i.e. there's a stale claim.
4. Produce a structured "evidence bundle" the generation step can reason over
   explicitly, rather than just concatenating raw text.
"""

from datetime import datetime
from dataclasses import dataclass, field
from collections import Counter


@dataclass
class EvidenceBundle:
    query: str
    chunks_by_recency: list[dict] = field(default_factory=list)
    most_recent_date: str | None = None
    most_recent_patch: str | None = None
    has_temporal_conflict: bool = False
    conflict_explanation: str | None = None


def parse_date(date_str: str) -> datetime:
    return datetime.strptime(date_str, "%Y-%m-%d")


def build_evidence_bundle(query: str, retrieved_chunks: list[dict]) -> EvidenceBundle:
    # Sort newest first -- recency is the organizing principle, not raw similarity
    sorted_chunks = sorted(retrieved_chunks, key=lambda c: parse_date(c["date"]), reverse=True)

    bundle = EvidenceBundle(query=query, chunks_by_recency=sorted_chunks)

    if sorted_chunks:
        bundle.most_recent_date = sorted_chunks[0]["date"]
        bundle.most_recent_patch = sorted_chunks[0]["patch"]

    # Conflict heuristic: restrict to chunks about the SAME civ/race as the
    # dominant topic among the retrieved set. We use a majority vote over
    # the top 3 most-similar chunks rather than a single highest-similarity
    # chunk -- a single chunk is fragile to near-ties (e.g. two chunks from
    # different topics scoring 0.203 vs 0.202), which previously caused
    # the wrong topic to be selected and produced false-positive conflicts.
    by_similarity = sorted(retrieved_chunks, key=lambda c: c["similarity"], reverse=True)
    top_candidates = by_similarity[:3] if len(by_similarity) >= 3 else by_similarity
    topic_votes = Counter(c["civ_or_race"] for c in top_candidates)
    top_topic = topic_votes.most_common(1)[0][0] if topic_votes else None
    topic_chunks = [c for c in sorted_chunks if c["civ_or_race"] == top_topic]

    # Distinct PATCH VERSIONS for this topic (not raw dates) -- multiple
    # chunks (a patch note, a guide written days later, a forum post written
    # later still) legitimately share one patch but have different dates.
    # Grouping by date caused the same patch to be incorrectly flagged as
    # conflicting with itself. We use each patch's EARLIEST date as its
    # anchor for ordering eras chronologically.
    patches_with_dates = {}
    for c in topic_chunks:
        if c["patch"] == "all":
            continue
        if c["patch"] not in patches_with_dates or c["date"] < patches_with_dates[c["patch"]]:
            patches_with_dates[c["patch"]] = c["date"]

    distinct_patches = sorted(patches_with_dates.keys(), key=lambda p: patches_with_dates[p])

    if len(distinct_patches) >= 2:
        newest_patch_label = distinct_patches[-1]
        older_patch_labels = distinct_patches[:-1]

        stale_chunks = [
            c for c in topic_chunks
            if c["patch"] in older_patch_labels and c["type"] in ("guide", "forum")
        ]
        newer_chunks = [c for c in topic_chunks if c["patch"] == newest_patch_label]

        if stale_chunks and newer_chunks:
            newest_date = patches_with_dates[newest_patch_label]
            bundle.has_temporal_conflict = True
            bundle.conflict_explanation = (
                f"Retrieved advice for {top_topic} spans multiple patch eras "
                f"({', '.join(older_patch_labels)} vs {newest_patch_label}). "
                f"Advice tagged with older patch(es) {', '.join(older_patch_labels)} may be outdated. "
                f"The most recent patch ({newest_patch_label}, {newest_date}) should take priority."
            )

    return bundle


def format_bundle_for_prompt(bundle: EvidenceBundle) -> str:
    """Turns the structured bundle into clearly labeled text for the LLM prompt,
    so the model can SEE the recency and conflict structure instead of just
    getting an undifferentiated wall of retrieved text."""

    lines = []
    if bundle.has_temporal_conflict:
        lines.append(f"⚠ TEMPORAL CONFLICT DETECTED: {bundle.conflict_explanation}\n")

    lines.append(f"Most recent patch touching this topic: {bundle.most_recent_patch} ({bundle.most_recent_date})\n")
    lines.append("Retrieved evidence, sorted newest to oldest:\n")

    for i, chunk in enumerate(bundle.chunks_by_recency, 1):
        lines.append(
            f"[{i}] patch={chunk['patch']} | date={chunk['date']} | "
            f"type={chunk['type']} | similarity={chunk['similarity']:.3f}\n"
            f"    \"{chunk['text']}\"\n"
        )

    return "\n".join(lines)


if __name__ == "__main__":
    from vector_store import VectorStore
    from pathlib import Path

    store = VectorStore()
    store.load_corpus(str(Path(__file__).parent.parent / "data" / "corpus.json"))

    query = "should I open with liberators against zerg"
    retrieved = store.search(query, top_k=6)
    bundle = build_evidence_bundle(query, retrieved)

    print(format_bundle_for_prompt(bundle))
