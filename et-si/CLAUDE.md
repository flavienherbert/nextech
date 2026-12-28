# Projet « Et si… ? »
Cahier des charges complet : `BRIEF.md`. L'utilisateur pilote depuis un iPhone : messages courts, aucune commande à lui demander.
## État
- Étapes 1 et 2 faites (`sujets/gravite-5-secondes/`). VALIDATION 1 donnée. Étapes 3 à 5 en cours : 26 plans dans `sujets/gravite-5-secondes/Video.tsx`, VALIDATION 2 envoyée (planches dans `planches/`), en attente. Rendu mesuré : 2,5 s/image, soit 75 à 90 min.
## Technique
- `npm ci`, puis `npx remotion still src/index.ts Video sortie.jpg --frame=N` (options dans `remotion.config.ts`).
- OSM : `overpass-api.de` ne répond pas depuis le cloud ; utiliser `overpass.private.coffee` (jamais kumi, qui bloque), puis `scripts/quartier.py`.
- edge-tts : ajouter `/root/.ccr/ca-bundle.crt` au fichier certifi de l'environnement Python.
- La tour Eiffel d'OSM est en blocs pleins : utiliser `src/commun/Eiffel.tsx`.
- Voix Julian (Higgsfield) : `text2speech_v2`, variant `elevenlabs`, voice_id `95429266-c0ac-4137-a209-63b8812b0f23`. Toujours annoncer le coût et attendre l'accord.
- Contrôle : `npx remotion bundle src/index.ts --out-dir <paquet>`, puis `node scripts/planche.mjs <paquet> <dossier> 0.3 4 <images>`.
- Son : `scripts/caler.py`, `sujets/<sujet>/bruitages.py`, puis `scripts/mixer.sh <sujet>` (les .wav ne sont pas versionnés).
