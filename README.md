# NoGpt

Repère les tics d'écriture d'IA dans un texte et les nettoie. Tout reste sur l'appareil : aucun envoi, aucune connexion.

## Lancer

- **PC** : `Lancer_Projet.bat`
- **Téléphone, même Wi-Fi** : `Lancer_Sur_Telephone.bat`, puis ouvrir l'adresse affichée
- **App Android / iPhone** : fichiers produits par GitHub Actions (onglet *Actions*). L'IPA n'est pas signée : il faut la signer avec AltStore ou Sideloadly.

## Texte

Les passages en jaune sont corrigés par **Nettoyer** : formules creuses, connecteurs scolaires, mots gonflés, restes de Markdown. Ceux en rouge demandent une reformulation à la main.

## Image

- Lit les marques d'origine dans le fichier : IPTC, C2PA, Stable Diffusion, ComfyUI.
- Corrige la dominante de couleur, comme la teinte jaune fréquente sur les images générées.
- La mention « IA » d'une image est conservée à l'export. Les filigranes invisibles (SynthID) ne sont ni détectés ni retirés.

## Est-ce que ça marche face aux détecteurs ?

**Non prouvé.** NoGpt n'a pas été mesuré contre GPTZero, Turnitin ou Compilatio.

Sur le mini-jeu de `tests/samples.json` (9 textes) :

| Textes | Résultat |
|---|---|
| 3 textes d'IA pleins de clichés | 3 repérés |
| 3 textes d'IA écrits sobrement | **0 repéré** |
| 3 extraits d'auteurs humains | 0 accusé à tort, dont 2 trop courts pour être notés |

NoGpt voit donc un style, pas une origine. Les vrais détecteurs utilisent des modèles de langage et regardent autre chose : enlever les clichés rend un texte meilleur, sans garantir leur réponse. Eux aussi se trompent.

## Tests

`run_tests.bat` (Node.js 20 ou plus)
