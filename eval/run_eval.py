"""
run_eval.py

Scores the retrieval + conflict-detection layer (the part that doesn't need
an API key to test) against a hand-labeled question set.

Three behaviors we're checking for:
  - conflict_flagged: the system should detect that retrieved evidence spans
    multiple patch eras with contradicting advice on the same topic.
  - answerable_no_conflict: evidence exists, no real conflict -- should NOT
    raise a false-positive conflict flag.
  - abstain_not_in_corpus: no good evidence exists -- low max similarity
    should signal that abstention is the right call.

This produces the kind of quantified result that makes the project a strong
portfolio piece: not just "it works on my demo query" but a measured
precision/recall over a labeled test set.
"""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from vector_store import VectorStore
from conflict_detector import build_evidence_bundle

# Below this raw similarity, we treat the top result as "not real evidence" --
# i.e., a signal that the corpus doesn't actually cover this question.
# This threshold is a deliberate design choice -- tune it against your own
# corpus and document WHY you picked the value, that reasoning is itself
# worth discussing in a portfolio writeup.
ABSTENTION_SIMILARITY_THRESHOLD = 0.10


def classify_bundle(bundle, top_similarity: float) -> str:
    """Maps the system's internal signals to one of our three behavior labels."""
    if top_similarity < ABSTENTION_SIMILARITY_THRESHOLD:
        return "abstain_not_in_corpus"
    if bundle.has_temporal_conflict:
        return "conflict_flagged"
    return "answerable_no_conflict"


def run_eval():
    base = Path(__file__).parent
    store = VectorStore()
    store.load_corpus(str(base.parent / "data" / "corpus.json"))

    with open(base / "test_questions.json") as f:
        test_cases = json.load(f)

    results = []
    correct = 0

    for case in test_cases:
        retrieved = store.search(case["query"], top_k=6)
        top_sim = retrieved[0]["similarity"] if retrieved else 0.0
        bundle = build_evidence_bundle(case["query"], retrieved)

        predicted = classify_bundle(bundle, top_sim)
        expected = case["expected_behavior"]
        is_correct = predicted == expected
        correct += int(is_correct)

        results.append({
            "id": case["id"],
            "query": case["query"],
            "expected": expected,
            "predicted": predicted,
            "correct": is_correct,
            "top_similarity": round(top_sim, 3),
            "conflict_explanation": bundle.conflict_explanation,
        })

    print(f"{'ID':<8}{'Expected':<24}{'Predicted':<24}{'Correct':<9}{'TopSim':<8}")
    print("-" * 75)
    for r in results:
        mark = "✓" if r["correct"] else "✗"
        print(f"{r['id']:<8}{r['expected']:<24}{r['predicted']:<24}{mark:<9}{r['top_similarity']:<8}")

    accuracy = correct / len(test_cases)
    print("-" * 75)
    print(f"Accuracy: {correct}/{len(test_cases)} = {accuracy:.0%}\n")

    misses = [r for r in results if not r["correct"]]
    if misses:
        print("Misclassified cases (worth investigating / tuning threshold or heuristic):")
        for m in misses:
            print(f"  [{m['id']}] '{m['query']}' -> expected {m['expected']}, got {m['predicted']} (sim={m['top_similarity']})")

    return results, accuracy


if __name__ == "__main__":
    run_eval()
