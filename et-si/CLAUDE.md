# Projet « Et si… ? »
Cahier des charges complet : `BRIEF.md`. L'utilisateur pilote depuis un iPhone : messages courts, aucune commande à lui demander.
## État
- Étapes 1 et 2 faites (`sujets/gravite-5-secondes/`). En attente de la VALIDATION 1.
## Technique
- `npm ci`, puis `npx remotion still src/index.ts Test3D sortie.jpg` (options dans `remotion.config.ts`).
- OSM : `overpass-api.de` ne répond pas depuis le cloud ; utiliser `overpass.kumi.systems` ou `overpass.private.coffee`, puis `scripts/osm.py`.
- edge-tts : ajouter `/root/.ccr/ca-bundle.crt` au fichier certifi de l'environnement Python.
- La tour Eiffel d'OSM est en blocs pleins : utiliser `src/Eiffel.tsx`.
- Voix Julian (Higgsfield) : `text2speech_v2`, variant `elevenlabs`, voice_id `95429266-c0ac-4137-a209-63b8812b0f23`. Toujours annoncer le coût et attendre l'accord.
