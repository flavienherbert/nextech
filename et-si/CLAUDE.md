# Projet « Et si… ? »
Vidéos TikTok de simulation 3D codées (Remotion, three.js), racontées en français. Cahier des charges complet : `BRIEF.md`, à relire avant toute nouvelle vidéo. Ne pas toucher au reste du dépôt (site Next.js, `fruit-studio/`).

## Avec l'utilisateur
- Il pilote depuis un iPhone : messages courts, 6 vignettes verticales par planche au plus, aucune commande à lui demander, son ordinateur n'est jamais utilisé.
- Honnête et direct, avec des chiffres, sans compliments. Signaler une mauvaise idée.
- 3 arrêts seulement : 1) script, accroches et faits ; 2) planches notées sur 10 et bande-son ; 3) MP4 final.
- Aucune dépense (Higgsfield) sans annoncer le coût et obtenir son accord. Jamais de clé ni de mot de passe dans la conversation ou le dépôt.
- Le dépôt est PUBLIC.

## Règles des vidéos
- 1080×1920, 30 i/s, 65 à 75 s, H.264. Aucune vidéo générée par IA. Chaque image dépend seulement de `useCurrentFrame()` : ni `useFrame`, ni `Math.random()`, ni horloge ; `random("graine")` de Remotion.
- Refusé : la 3D jouet (cubes blancs, couleurs vives, plastique, pelouse uniforme). Bâtiments OSM réels avec façades, soleil bas, ombres, brume, ACES, grain, vignette.
- Au moins 10 plans différents, un événement toutes les 2 à 4 s. Secousse à l'impact seulement (0,4 s). Événement calé sur son mot à 3 images près (`instant(phrase, "mot")`).
- Personne n'est montré blessé : couper avant le contact.
- Noir, blanc, rouge `#E5202B`, Archivo 800. Question 2 lignes pendant 3 s, chronomètre dès le déclencheur, un gros chiffre à la fois. Zones sans texte : 150 px en haut, 400 en bas, 140 à droite. `@flavhbt1` et « © OpenStreetMap ».
- Une exagération visuelle importante se signale à l'écran.
- Faits calculés et sourcés ; un fait sans source accessible est retiré.
- Son : -14 LUFS, crête -1 dB, sans musique, silence net au déclencheur. Exporter aussi la version sans bruitages.
- Note sous 7 : refaire le plan. Vérifier toutes les images soi-même, y compris en mouvement.
- Tout fichier externe est inscrit dans `CREDITS.md`.

## Deuxième style : histoire animée (« Le mensonge »)
- Demandé par l'utilisateur sur vidéo de référence : personnages carrés, couleurs vives, humour, règle impossible, narrateur coupable, compte à rebours, retournement final qui boucle sur le début. Les règles « 3D jouet refusée », musique et OSM ne s'appliquent pas ici. Ne jamais citer ni copier Roblox.
- `src/cartoon/` : `Visage.ts` (visages dessinés, humeurs `M`), `Perso.tsx` (`Perso`, `POSE`), `Decor.tsx` (ville, place, rivière, chambre). `sujets/le-mensonge/` : `plans.tsx` (un plan par phrase ou presque, 1,3 s en moyenne), `Video.tsx`, `bruitages.py`.
- Cadre vertical : champ horizontal = 0,56 fois le champ vertical, donc deux personnages côte à côte demandent un champ de 48° ou plus. Sous-titres : trois mots au plus, mot dit en couleur, nom du personnage quand il parle à l'image, jamais sur une bouche. Caméra à z > 7 dans la rue : l'auvent sud passe devant.
- Son : `scripts/son.sh <sujet>` (Python avec numpy et scipy, `PY=`). Rendu : `COMP=Mensonge scripts/rendre.sh <images>`.
- Version 2 : `dialogue.py` monte les répliques (`sons/repliques/`), cale les mots et mesure la bouche (`timeline.bouche`, 30 valeurs/s) ; `dit(t, qui, mimique)` l'applique au personnage qui parle à l'image. `src/cartoon/Cinema.tsx` : flou de profondeur, ombre de contact, halo, étalonnage (`cine` dans un plan) ; `lum` : ambiance, soleil, projecteurs. `vivant()` ajoute clignements et respiration.
- Voix choisies par l'utilisateur (Higgsfield, elevenlabs) : Tom et narration = Evan `f7a46aa0-183a-5327-b554-e71d8c0071bb` ; Zoé = Gracie `09878754-f20b-5330-9790-58a8027ab5b2` ; Max = Dylan `b847bc29-f184-583a-8ad9-d1f1e16d1a60` (rendu plus jeune, hauteur x1,25) ; boulanger = `573e5163-59b3-4926-aab1-951ef2985f81`. Voix d'enfants demandées ; mêmes personnages, histoire compréhensible sans explication.
- Nouvelle histoire : `sujets/<sujet>/repliques.json` puis `python scripts/dialogue.py <sujet>` ; modèle le plus récent : `sujets/les-mots/` (compteurs projetés à l'écran, tenue `capuchon`, recul automatique des gros plans). Compositions `LesMots`, `ApercuLesMots`.
- Coût des voix : 0,15 crédit par réplique courte, 0,3 par longue ; compter 20 % de marge pour les reprises et l'annoncer. Six générations en même temps au plus.
- Whisper : ne pas donner le texte de la réplique en indice, il saute des phrases.
- Exigences de l'utilisateur (« mode expert ») pour ces histoires :
  - Scénario : chaque scène fait avancer l'histoire, chaque réplique répond à la précédente ; introduction, tension, rebondissement, conclusion.
  - Continuité : visages, vêtements, couleurs, proportions, décors et style identiques d'un plan à l'autre.
  - Réalisation : plans larges, moyens et rapprochés ; caméra naturelle ; petits mouvements permanents des personnages ; aucun changement de plan sans raison ; raccords soignés.
  - Voix : une voix par personnage, expressive, temps de réaction, bouche synchronisée, jamais deux personnages mélangés.
  - Image : éclairage de cinéma, décors détaillés, cadrages professionnels.
  - Son : voix prioritaire, musique selon l'émotion, aucun silence accidentel, sous-titres synchronisés.
  - Avant de valider une scène : scénario, continuité, dialogue et image, qualité, enchaînement. Une scène défectueuse est corrigée avant validation. La qualité passe avant le nombre de plans.

## Organisation
- `sujets/<sujet>/` : faits, calculs, script, voix, `physique.ts`, `Video.tsx` (plans, chiffres), `bruitages.py`, planches. `src/commun/` : ville, tour Eiffel, planète, eau, poussière, foule, voitures, textes. `src/Root.tsx` : composition active. `livraisons/` : MP4 finaux.

## Commandes
- `npm ci` ; `npx tsc --noEmit`.
- Quartier : `python scripts/quartier.py <dossier geo> <lat> <lon>` (OSM par `overpass.private.coffee` ; `overpass-api.de` ne répond pas, ne pas insister sur `kumi.systems`, qui bloque).
- Chute Rapier : `npm run chute` → `sujets/<sujet>/chute.json`.
- Voix : `scripts/caler.py`, puis `sujets/<sujet>/bruitages.py`, puis `scripts/mixer.sh <sujet> <durée>` (les .wav ne sont pas versionnés).
- Contrôle : `npx remotion bundle src/index.ts --out-dir <paquet>`, puis `node scripts/planche.mjs <paquet> <dossier> 0.3 4 <images>`.
- Rendu : supprimer `rendu/`, puis en arrière-plan et en même temps `scripts/rendre.sh <images>` et `scripts/rendre.sh <images> fin` (reprise automatique ; 1,35 s/image à deux contre 2,5 s seul), `scripts/sauver-rendu.sh` toutes les 10 min (branche `rendu-temp`, à supprimer après livraison), puis `scripts/assembler.sh <sujet>`.

- Avant l’assemblage : `python scripts/sauts.py "rendu/m*.mp4"` (40 s) signale les images isolées où une couche manque (vu une fois : image 1500 de l’apesanteur, chiffre et vignette absents).
- Histoires à coupes franches : `python scripts/isolees.py livraisons/<sujet>.mp4` remplace `sauts.py`, qui confond coupes et défauts.
- Retouche partielle : `scripts/retoucher.sh <paquet> <liste « début fin »>` ; `assembler.sh` remplace ces images exactement.

## Pièges connus
- Contrôler le MP4 FINAL, pas seulement les morceaux : images de chaque raccord, chiffres avant et après leur mot.
- Regarder chaque plan en mouvement (1 image sur 10) : une image fixe ne montre pas une voiture qui traverse la caméra.
- `ffprobe -of csv` ajoute une virgule : ne garder que les chiffres. Ne pas poser les retouches avec le filtre `overlay` (couleurs et images fausses).
- edge-tts : ajouter `/root/.ccr/ca-bundle.crt` au fichier certifi de l'environnement Python.
- Voix Julian (Higgsfield), validée : `text2speech_v2`, variant `elevenlabs`, voice_id `95429266-c0ac-4137-a209-63b8812b0f23`, accélérée avec `atempo=1.07`. 3,3 crédits pour 183 mots.
- La tour Eiffel d'OSM est en blocs pleins : `src/commun/Eiffel.tsx`. Les voitures sont trop simples pour un gros plan : `Roue.tsx`, `Chaussures.tsx`.
- L'orientation des quais et façades vient de `quartier.py` ; compter les façades exposées après chaque nouveau quartier.

## Livrées
- `gravite-5-secondes` : 72,2 s, 39,8 Mo, acceptée.
- `apesanteur-60-secondes` : 70 s, 38,7 Mo, envoyée pour la VALIDATION 3. Un seul plan, une phrase de voix.
- `le-mensonge` : épisode 1, 82,8 s, 42,9 Mo, livré pour la VALIDATION 3.
- `les-mots` : 67,3 s, 37 Mo, livré pour la VALIDATION 3. Deux répliques mal articulées à refaire si l'utilisateur l'accepte (0,3 crédit) : n° 10 « Rends-moi mes mots ! » et n° 21 « Tiens, Zoé ». Les faire tenir dans la même durée pour ne refaire que ces plans.
- Suite décidée : une histoire différente et complète par épisode, même ville, mêmes personnages, annonce écrite de l'épisode suivant à la fin (découper une histoire en parties de 15 s est déconseillé).
