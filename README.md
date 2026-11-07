# 🛡️ NoGpt — Analyseur Heuristique de Style & Détecteur d'Empreinte IA

> **Vérifiez l'authenticité stylistique de vos écrits et évitez les faux positifs des détecteurs d'IA institutionnels.**

---

## 🎯 Pourquoi NoGpt ?

Les détecteurs d'IA conventionnels (Turnitin, GPTZero, CopyLeaks) s'appuient sur des classifieurs statistiques souvent opaques qui pénalisent à tort des rédactions humaines formelles.

**NoGpt** adopte une approche heuristique transparente et auditable :
1. **Indice de Burstiness** : Calcule le coefficient de variation de longueur de phrase. Les humains alternent naturellement phrases courtes incisives et phrases longues, tandis que les LLMs ont une variance faible et uniforme.
2. **Diversité Lexicale (Type-Token Ratio)** : Mesure l'étendue du vocabulaire utilisé.
3. **Pondération des Clichés LLM** : Détecte les tics de langage caractéristiques des modèles de langage (*"En conclusion"*, *"Il est important de souligner"*, *"D'une part... d'autre part"*).

---

## 🚀 Démarrage Rapide

Double-cliquez sur `Lancer_Projet.bat` ou lancez l'analyse en ligne de commande :

```bash
python nogpt_analyzer.py
```

Pour exécuter la suite de tests unitaires :

```bash
run_tests.bat
```
