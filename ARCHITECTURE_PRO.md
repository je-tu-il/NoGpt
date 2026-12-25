# Architecture

- `www/` : toute l'application (HTML, CSS, JavaScript sans dépendance). Même code sur PC, Android et iPhone.
  - `engine.js` : repérage et nettoyage du texte ; `image.js` : métadonnées et teinte ; `sw.js` : cache hors-ligne.
- `web_app.py` : petit serveur de fichiers local, sans traitement.
- `mobile/` : enveloppe Capacitor. Les dossiers `android/` et `ios/` sont générés, jamais modifiés à la main.
