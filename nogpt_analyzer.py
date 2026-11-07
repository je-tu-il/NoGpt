# -*- coding: utf-8 -*-
"""
NoGpt - Moteur d'Analyse Heuristique de Style et Détecteur d'Empreinte IA
========================================================================
Analyse la variance de longueur de phrase (burstiness), la diversité lexicale (TTR),
la fréquence des connecteurs typiques des LLMs et la voix passive.
"""

import re
import math
from typing import Dict, List, Any

# Connecteurs et locutions de transition sur-représentés dans les textes générés par LLM
LLM_CLICHE_CONNECTORS = [
    r"\ben conclusion\b", r"\bil est important de noter\b", r"\bil convient de souligner\b",
    r"\bd'une part\b", r"\bd'autre part\b", r"\ben effet\b", r"\bpar ailleurs\b",
    r"\bde surcro[iî]t\b", r"\ben somme\b", r"\btout d'abord\b", r"\bpremi[eè]rement\b",
    r"\ben fin de compte\b", r"\bforce est de constater\b", r"\bil va sans dire\b",
    r"\bnéanmoins\b", r"\btoutefois\b", r"\bailleur\b", r"\ben résumé\b",
    r"\bultimement\b", r"\bfondamentalement\b", r"\bessentiellement\b"
]

class NoGptAnalyzer:
    def __init__(self):
        pass

    def tokenize_sentences(self, text: str) -> List[str]:
        # Découpage robuste en phrases
        raw_sentences = re.split(r'[.!?]+(?:\s+|\n+|$)', text)
        return [s.strip() for s in raw_sentences if len(s.strip()) > 3]

    def tokenize_words(self, text: str) -> List[str]:
        # Découpage en mots minuscules sans ponctuation
        words = re.findall(r'\b[a-zA-Zà-ÿÀ-Ý0-9_\'-]+\b', text.lower())
        return [w for w in words if len(w) > 1]

    def calculate_burstiness(self, sentences: List[str]) -> float:
        """
        La 'burstiness' mesure la variation du rythme des phrases.
        Les humains alternent phrases très courtes et phrases complexes (variance élevée).
        Les LLMs produisent des phrases de longueurs régulières et uniformes (variance faible).
        """
        if len(sentences) < 2:
            return 0.5
        lengths = [len(self.tokenize_words(s)) for s in sentences]
        mean_len = sum(lengths) / len(lengths)
        if mean_len == 0:
            return 0.0
        variance = sum((l - mean_len) ** 2 for l in lengths) / len(lengths)
        std_dev = math.sqrt(variance)
        coefficient_variation = std_dev / mean_len
        # Normalisation sur une échelle [0, 1] où >0.6 indique une forte écriture humaine
        return min(1.0, coefficient_variation / 1.2)

    def calculate_lexical_diversity(self, words: List[str]) -> float:
        """
        Type-Token Ratio (TTR) : ratio mots uniques / total mots.
        """
        if not words:
            return 0.0
        unique_words = set(words)
        # Log-TTR pour amortir l'effet de taille de texte
        ttr = len(unique_words) / len(words)
        return round(ttr, 3)

    def detect_llm_cliches(self, text: str) -> Dict[str, Any]:
        """
        Détecte la fréquence des formules stéréotypées des LLMs.
        """
        detected = []
        for pat in LLM_CLICHE_CONNECTORS:
            matches = re.findall(pat, text, flags=re.IGNORECASE)
            if matches:
                detected.extend(matches)
        return {
            "count": len(detected),
            "cliches_found": list(set([m.lower() for m in detected]))
        }

    def analyze(self, text: str) -> Dict[str, Any]:
        if not text or len(text.strip()) < 20:
            return {
                "error": "Texte trop court pour une analyse fiable (minimum 20 caractères)."
            }

        sentences = self.tokenize_sentences(text)
        words = self.tokenize_words(text)
        burstiness = self.calculate_burstiness(sentences)
        diversity = self.calculate_lexical_diversity(words)
        cliches = self.detect_llm_cliches(text)

        # Calcul du score d'authenticité humaine (0 à 100%)
        # Plus la burstiness est forte et moins il y a de clichés, plus le texte est humain
        cliche_penalty = min(40, cliches["count"] * 8)
        burstiness_bonus = burstiness * 50
        diversity_bonus = min(30, diversity * 45)

        raw_human_score = 30 + burstiness_bonus + diversity_bonus - cliche_penalty
        human_score = max(5, min(98, round(raw_human_score, 1)))
        ai_probability = round(100.0 - human_score, 1)

        verdict = "Fortement Humain" if human_score >= 70 else \
                  "Mixte / Écriture Neutre" if human_score >= 45 else \
                  "Forte Probabilité de Génération IA (LLM)"

        recommendations = []
        if burstiness < 0.4:
            recommendations.append("Variez le rythme de vos phrases : mélangez des phrases incisives courtes (3-6 mots) et des phrases complexes.")
        if cliches["count"] >= 2:
            recommendations.append(f"Supprimez les connecteurs trop prévisibles : {', '.join(cliches['cliches_found'][:3])}.")
        if diversity < 0.45:
            recommendations.append("Enrichissez le vocabulaire pour éviter les répétitions lexicales rapprochées.")

        return {
            "human_authenticity_score": human_score,
            "ai_probability": ai_probability,
            "verdict": verdict,
            "metrics": {
                "sentences_count": len(sentences),
                "words_count": len(words),
                "burstiness_index": round(burstiness, 3),
                "lexical_diversity_ttr": diversity,
                "cliches_count": cliches["count"],
                "cliches_list": cliches["cliches_found"]
            },
            "recommendations": recommendations
        }

if __name__ == "__main__":
    import sys
    analyzer = NoGptAnalyzer()
    sample = "En conclusion, il est important de noter que l'intelligence artificielle est un outil puissant. Par ailleurs, elle transforme notre quotidien de manière significative."
    res = analyzer.analyze(sample)
    print("Test Sample Analysis:")
    print(f"Probabilité IA : {res['ai_probability']}%")
    print(f"Verdict : {res['verdict']}")
