# Architecture Professionnelle — NoGpt

## 1. Algorithme Heuristique
- **Indice de Burstiness** : Coefficient de variation de la longueur des phrases ($CV = \sigma / \mu$).
- **Type-Token Ratio (TTR)** : Densité lexicale unique rapportée au volume de mots.
- **Filtre de Connecteurs LLM** : Pondération négative sur les expressions sur-générées par les transformeurs.
