from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from rank_bm25 import BM25Okapi

from app.core.config import BACKEND_ROOT

_TOKEN_RE = re.compile(r"[a-z0-9]+")


def _tokenize(text: str) -> list[str]:
    return _TOKEN_RE.findall(text.lower())


class AgronomyRetriever:
    """Grounded BM25 + alias retriever over curated crop disease and ICM guides."""

    def __init__(self, knowledge_dir: Path | None = None) -> None:
        base_dir = knowledge_dir or (BACKEND_ROOT / "knowledge")
        self._docs: list[dict[str, Any]] = []
        self._alias_index: dict[str, dict[str, Any]] = {}

        diseases_path = base_dir / "diseases.json"
        if diseases_path.exists():
            raw_items = json.loads(diseases_path.read_text(encoding="utf-8"))
            for item in raw_items:
                text = " ".join(
                    [
                        item.get("title", ""),
                        item.get("crop", ""),
                        " ".join(item.get("aliases", [])),
                        item.get("pathogen", ""),
                        item.get("symptoms", ""),
                        item.get("favorable_weather", ""),
                        item.get("cultural_organic_control", ""),
                        item.get("chemical_ipm_classes", ""),
                        item.get("safety_and_phi", ""),
                    ]
                )
                doc = {
                    "id": item.get("id", item.get("title", "")),
                    "title": item.get("title", ""),
                    "crop": item.get("crop", ""),
                    "source": item.get("source", "CropXpert IPM Guide"),
                    "text": text,
                    "structured": item,
                }
                self._docs.append(doc)
                for alias in item.get("aliases", []):
                    self._alias_index[alias.strip().lower()] = doc

        guidelines_path = base_dir / "icm_guidelines.md"
        if guidelines_path.exists():
            content = guidelines_path.read_text(encoding="utf-8")
            sections = [sec.strip() for sec in content.split("\n## ") if sec.strip()]
            for idx, section in enumerate(sections):
                first_line = section.splitlines()[0].lstrip("# ").strip()
                self._docs.append(
                    {
                        "id": f"icm-{idx}",
                        "title": first_line,
                        "crop": "General",
                        "source": "CropXpert ICM & Spray Safety Guidelines",
                        "text": section,
                        "structured": None,
                    }
                )

        tokenized_corpus = [_tokenize(doc["text"]) for doc in self._docs]
        self._bm25 = BM25Okapi(tokenized_corpus) if tokenized_corpus else None

    def lookup_exact_labels(self, labels: list[str]) -> list[dict[str, Any]]:
        """Return curated guides matching exact YOLO class labels."""
        matches: list[dict[str, Any]] = []
        seen_ids: set[str] = set()
        for label in labels:
            doc = self._alias_index.get(label.strip().lower())
            if doc and doc["id"] not in seen_ids:
                matches.append(doc)
                seen_ids.add(doc["id"])
        return matches

    def search(self, query: str, crop: str = "", top_k: int = 3) -> list[dict[str, Any]]:
        """Retrieve the top-k relevant agronomy guides using alias boost + BM25."""
        if not self._docs or self._bm25 is None:
            return []

        combined_query = f"{crop} {query}".strip()
        tokens = _tokenize(combined_query)
        if not tokens:
            return self._docs[:top_k]

        scores = list(self._bm25.get_scores(tokens))
        q_lower = combined_query.lower()
        crop_lower = crop.strip().lower()

        ranked: list[tuple[float, dict[str, Any]]] = []
        for idx, doc in enumerate(self._docs):
            score = float(scores[idx])
            if crop_lower and crop_lower in doc["crop"].lower():
                score += 2.0
            if doc["title"].lower() in q_lower:
                score += 4.0
            ranked.append((score, doc))

        ranked.sort(key=lambda pair: pair[0], reverse=True)
        return [doc for score, doc in ranked[:top_k] if score > 0] or [
            doc for _, doc in ranked[:top_k]
        ]

    @staticmethod
    def format_docs(docs: list[dict[str, Any]]) -> tuple[str, list[str]]:
        """Format retrieved guides into prompt text and citation titles."""
        if not docs:
            return "No verified guide matched directly.", []

        blocks: list[str] = []
        citations: list[str] = []
        for doc in docs:
            citations.append(doc["source"])
            structured = doc.get("structured")
            if structured:
                blocks.append(
                    f"### {structured['title']} ({structured['crop']})\n"
                    f"- Pathogen: {structured['pathogen']}\n"
                    f"- Symptoms: {structured['symptoms']}\n"
                    f"- Favorable Weather: {structured['favorable_weather']}\n"
                    f"- Cultural/Organic Control: {structured['cultural_organic_control']}\n"
                    f"- Chemical IPM Classes (no invented dosage): {structured['chemical_ipm_classes']}\n"
                    f"- Safety & PHI: {structured['safety_and_phi']}"
                )
            else:
                blocks.append(f"### {doc['title']}\n{doc['text']}")
        unique_citations = list(dict.fromkeys(citations))
        return "\n\n".join(blocks), unique_citations
