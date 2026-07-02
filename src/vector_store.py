"""
vector_store.py

A deliberately simple, dependency-light vector store.
No ChromaDB / FAISS magic — just embeddings + numpy cosine similarity,
so the mechanics are fully visible and easy to reason about.

Embeddings come from the Anthropic-compatible Voyage AI API would normally
be used in production, but to keep this self-contained and free to run,
we use a local TF-IDF-style embedding as a stand-in. Swap `embed()` for
a real embedding API (Voyage, OpenAI, Cohere, sentence-transformers) when
you move past the prototype stage -- the rest of the pipeline doesn't change.
"""

import json
import re
import numpy as np
from collections import Counter
from pathlib import Path


def tokenize(text: str) -> list[str]:
    text = text.lower()
    # Preserve version numbers like "5.0.9" as a single token instead of
    # splitting into separate digits "5", "0", "9" -- the split version was
    # matching ANY chunk containing those digits regardless of topic, which
    # caused unrelated chunks to rank highly just because they shared a
    # patch number with the query.
    text = re.sub(r"\b(\d+)\.(\d+)\.(\d+)\b", r"patchver_\1_\2_\3", text)
    tokens = re.findall(r"[a-z0-9_]+", text)
    # Very basic plural stemming so "disruptors" matches "disruptor" --
    # naive but enough to fix the obvious cases in a small corpus like this.
    stemmed = [t[:-1] if t.endswith("s") and len(t) > 3 and not t.startswith("patchver") else t for t in tokens]
    return stemmed


class SimpleEmbedder:
    """
    A bag-of-words / TF-IDF embedder. Not as good as a real neural embedding
    model, but it requires no GPU, no API key, and no large downloads --
    good enough to demonstrate retrieval + conflict detection mechanics.
    Swap this class out for a real embedding API call later.
    """

    def __init__(self):
        self.vocab: dict[str, int] = {}
        self.idf: np.ndarray | None = None

    def fit(self, documents: list[str]):
        doc_freq = Counter()
        tokenized_docs = [tokenize(doc) for doc in documents]
        for tokens in tokenized_docs:
            for tok in set(tokens):
                doc_freq[tok] += 1

        self.vocab = {tok: i for i, tok in enumerate(doc_freq.keys())}
        n_docs = len(documents)
        self.idf = np.zeros(len(self.vocab))
        for tok, idx in self.vocab.items():
            self.idf[idx] = np.log((n_docs + 1) / (doc_freq[tok] + 1)) + 1

    def embed(self, text: str) -> np.ndarray:
        tokens = tokenize(text)
        vec = np.zeros(len(self.vocab))
        counts = Counter(tokens)
        for tok, count in counts.items():
            if tok in self.vocab:
                idx = self.vocab[tok]
                vec[idx] = count * self.idf[idx]
        norm = np.linalg.norm(vec)
        return vec / norm if norm > 0 else vec


class VectorStore:
    def __init__(self):
        self.embedder = SimpleEmbedder()
        self.records: list[dict] = []
        self.vectors: np.ndarray | None = None

    def load_corpus(self, path: str):
        with open(path) as f:
            self.records = json.load(f)

        self.embedder.fit([r["text"] for r in self.records])
        self.vectors = np.vstack([self.embedder.embed(r["text"]) for r in self.records])
        print(f"Loaded {len(self.records)} records, vocab size {len(self.embedder.vocab)}")

    def search(self, query: str, top_k: int = 6) -> list[dict]:
        q_vec = self.embedder.embed(query)
        sims = self.vectors @ q_vec  # cosine similarity since vectors are normalized
        ranked_idx = np.argsort(-sims)[:top_k]

        results = []
        for idx in ranked_idx:
            record = dict(self.records[idx])
            record["similarity"] = float(sims[idx])
            results.append(record)
        return results


if __name__ == "__main__":
    store = VectorStore()
    store.load_corpus(str(Path(__file__).parent.parent / "data" / "corpus.json"))

    test_query = "should I open with liberators against zerg"
    results = store.search(test_query, top_k=5)

    print(f"\nQuery: {test_query}\n")
    for r in results:
        print(f"[{r['similarity']:.3f}] patch={r['patch']} ({r['date']}) :: {r['text'][:90]}...")
