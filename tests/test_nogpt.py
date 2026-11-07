import unittest
import sys
import os

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from nogpt_analyzer import NoGptAnalyzer

class TestNoGptAnalyzer(unittest.TestCase):
    def setUp(self):
        self.analyzer = NoGptAnalyzer()

    def test_empty_text(self):
        res = self.analyzer.analyze("")
        self.assertIn("error", res)

    def test_human_like_text(self):
        # Text with varied sentence lengths and natural vocabulary
        text = "Salut. Je suis allé faire un tour en forêt hier matin. Les arbres commençaient à perdre leurs feuilles d'or, et l'air était particulièrement vif ! Pourquoi rester enfermé quand le monde nous tend les bras ? Absolument aucune idée."
        res = self.analyzer.analyze(text)
        self.assertNotIn("error", res)
        self.assertGreaterEqual(res["human_authenticity_score"], 50)

    def test_llm_cliche_penalty(self):
        # Text filled with AI clichés
        text = "En conclusion, il est important de noter que cette solution est viable. D'une part, elle apporte de la valeur. D'autre part, elle optimise les flux. Par ailleurs, de surcroît, force est de constater que la transition est réussie."
        res = self.analyzer.analyze(text)
        self.assertNotIn("error", res)
        self.assertGreater(res["ai_probability"], 40)
        self.assertGreater(res["metrics"]["cliches_count"], 3)

if __name__ == "__main__":
    unittest.main()
