# Mission

Tu construis un système réutilisable qui fabrique des vidéos TikTok « Et si… ? » : des simulations 3D entièrement codées, racontées en français. Tu livres d'abord UNE vidéo test. Ensuite, chaque nouvelle vidéo doit se faire en changeant seulement le sujet.

Sujet de la vidéo test : **« Et si la gravité disparaissait pendant 5 secondes ? »**, à Paris.

Je ne suis pas développeur. Tu écris tout le code, tu lances les commandes et tu corriges tes erreurs toi-même. Tu ne t'arrêtes que pour les 3 validations indiquées plus bas.

## Où tu travailles

- Tu tournes dans une session cloud de Claude Code (Linux, environ 4 vCPU, 16 Go de RAM, sans carte graphique). Je te pilote depuis mon iPhone. Mon ordinateur n'est jamais utilisé : ne me demande aucune commande, aucune installation, aucun fichier à ouvrir sur PC.
- Le dépôt GitHub ouvert dans cette session est le dossier du projet. S'il est vide, crée tout.
- La machine se met en pause après quelques minutes sans activité et peut être effacée. Tout ce qui n'est pas poussé sur GitHub peut donc être perdu. **Fais un commit et un push à la fin de chaque étape et avant chaque validation.**
- Je lis sur un petit écran : messages courts, images en format vertical, 6 vignettes maximum par planche. Montre-moi les images directement dans la conversation si un outil le permet. Sinon, pousse-les dans `apercus/` et donne-moi le lien GitHub.

## Technique imposée

- Remotion + TypeScript + `@remotion/three` (Three.js). Prends des versions compatibles entre elles. Toutes les versions Remotion doivent être identiques.
- Format 1080×1920, 30 images/s, MP4 H.264, 65 à 75 secondes.
- Aucune vidéo générée par IA. Tout mouvement vient du code.
- Chaque image dépend uniquement de `useCurrentFrame()`. N'utilise jamais `useFrame`, `Math.random()` ou l'heure du système. Pour le hasard, utilise `random("graine")` de Remotion.
- Physique : formules directes quand c'est possible. Pour les collisions et les chutes, précalcule les trajectoires avec Rapier dans un script, enregistre-les en JSON, puis rejoue-les au rendu.
- Foule, voitures, arbres et débris : `InstancedMesh` obligatoire.
- Rendu logiciel, sans carte graphique : `--gl=swangle` (sinon `--gl=angle`). Utilise le Chrome déjà installé (variable `CHROME_PATH`) avec l'option `--browser-executable`. N'essaie pas d'en télécharger un autre si celui-là fonctionne.
- Si `ffmpeg` manque, installe-le avec apt, ou utilise `npx remotion ffmpeg`.
- Budget 3D : 1,5 seconde de calcul par image en moyenne. Une seule lumière avec ombres (2048 px maximum), géométries fusionnées ou instanciées, textures 1K sauf au premier plan. Bloom, grain et vignettage se font après coup avec ffmpeg si c'est plus rapide.
- Si un site est bloqué par le réseau, ne contourne pas : donne-moi le nom de domaine exact à autoriser, et continue avec une solution de secours en attendant.

## Étape 1 : les faits

1. Cherche sur le web 6 à 8 faits sur le sujet. Il faut une source fiable par fait : agence scientifique, université, revue ou manuel de physique.
2. Écris-les dans `sujets/<sujet>/faits.md` : le fait, le chiffre, le calcul si c'en est un, le lien, et ton niveau de certitude.
3. Supprime tout fait sans source ou sans calcul vérifiable. N'invente jamais un chiffre.
4. Sépare clairement ce qui est certain de ce qui dépend d'une hypothèse. Écris l'hypothèse de départ en une phrase (ici : « seule la gravité de la Terre s'annule, tout le reste continue »).

Pistes à vérifier par le calcul pour la vidéo test :

- Une personne immobile ne s'envole presque pas : à Paris, la rotation de la Terre ne l'écarte du sol que d'environ 18 cm en 5 secondes.
- Une personne en train de marcher ou de sauter continue tout droit, vers le haut.
- Les ressorts de suspension comprimés poussent les voitures vers le haut. Calcule la hauteur en tenant compte des amortisseurs.
- La Seine : que devient la surface de l'eau ?
- L'air n'est plus retenu : que se passe-t-il en 5 secondes seulement ?
- Le retour de la gravité : hauteur, vitesse d'impact et dégâts. C'est la partie la plus forte.

## Étape 2 : le script

Structure :

| Temps | Contenu |
|---|---|
| 0 à 3 s | La question, avec l'image la plus spectaculaire de la vidéo dès la première image. Pas d'introduction, pas de logo. |
| 3 à 8 s | Le lieu, la situation normale, puis le déclencheur. |
| 8 à 50 s | Un chronomètre avance. À chaque étape : une conséquence, un chiffre, un nouveau plan. L'intensité monte. |
| 50 à 65 s | Le retournement : la conséquence que personne n'attend. |
| Fin | Une phrase qui boucle vers le début, et la question « Je simule quoi ensuite ? ». |

Règles d'écriture :

- 150 à 190 mots. Phrases de 12 mots maximum. Français parlé, tutoiement.
- Un seul chiffre par phrase. Unités françaises : °C, km/h, mètres.
- Au moins 2 faits qui contredisent ce que les gens imaginent.
- Mots interdits : « incroyable », « fascinant », « accroche-toi », « tu ne vas pas croire ».
- Aucune personne montrée blessée ou morte : silhouettes simples, pas de sang.

Propose 3 accroches différentes et recommande-en une.

**VALIDATION 1 : montre-moi le script, les 3 accroches et la liste des faits avec leurs sources. Attends mon accord.**

## Étape 3 : la voix

- J'utilise une voix ElevenLabs (Julian) via Higgsfield. Si le connecteur Higgsfield est disponible dans cette session, affiche le coût en crédits et demande mon accord avant de générer. Sinon, donne-moi le texte prêt à coller : je générerai la voix sur mon téléphone et je t'enverrai le MP3 dans la conversation.
- Solution gratuite de secours : edge-tts, `fr-FR-HenriNeural`, rythme `+15%`. Préviens-moi si le réseau la bloque. N'utilise jamais une voix robotique de type eSpeak.
- Le texte est généré en UNE seule prise, jamais phrase par phrase.
- Cale chaque mot avec `faster-whisper` en local (horodatage par mot), puis aligne le résultat sur le script exact. Le texte affiché vient du script, jamais de la transcription. Enregistre dans `src/timeline.json`. Si le modèle ne peut pas être téléchargé, cale les phrases sur les silences détectés par ffmpeg et répartis les mots selon leur longueur.
- Ne me demande jamais de coller une clé API ou un mot de passe dans la conversation. S'il faut un secret, dis-moi quel nom lui donner dans les réglages de l'environnement cloud. N'écris jamais de secret dans le dépôt.

## Étape 4 : la 3D

Objectif visuel : **maquette réaliste filmée au cinéma**. Je refuse la 3D « jouet » : cubes blancs, couleurs vives, plastique, pelouse verte unie.

- **Ville réelle** : récupère les bâtiments d'un quartier de Paris via OpenStreetMap (API Overpass), avec leurs vraies emprises et hauteurs, puis extrude-les. Enregistre les données dans le dépôt. Si Overpass est bloqué, demande-moi d'autoriser `overpass-api.de` ; ne remplace pas Paris par une ville inventée sans me le dire. Ajoute « © OpenStreetMap » en petit pendant les plans concernés.
- **Façades** : fenêtres, toits en zinc, variation de teinte par immeuble, salissures. Aucun immeuble lisse et uni.
- **Matières** : textures PBR et ciel HDRI libres (Poly Haven, licence CC0), en 1K ou 2K.
- **Planète** : textures NASA (jour, nuit, nuages) et halo d'atmosphère.
- **Lumière** : un soleil bas avec ombres portées, une lumière d'ambiance venant du HDRI, brouillard de distance, tone mapping ACES, bloom léger, grain léger et vignettage.
- **Échelle** : des voitures et des silhouettes humaines aux bonnes dimensions. 1 unité = 1 mètre.
- **Caméra** : mouvements lents et continus, départs et arrivées adoucis. Pas de secousse, sauf au moment de l'impact (0,4 seconde maximum). Alterne plan très large, hauteur d'homme, détail et vue de l'espace.
- **Rythme** : nouveau plan ou nouvel événement toutes les 2 à 4 secondes. Au moins 10 plans différents. Un plan bouge toujours, mais l'œil doit avoir le temps de comprendre.
- **Synchronisation** : l'événement se produit sur le mot qui le décrit, à 3 images près.

Consigne la source et la licence de chaque fichier externe dans `CREDITS.md`.

## Étape 5 : l'habillage

- Couleurs : noir, blanc, une seule couleur d'accent rouge `#E5202B`.
- Police épaisse et lisible (Inter ou Archivo, en 800).
- **Question** : en haut pendant les 3 premières secondes, 2 lignes maximum.
- **Chronomètre ou compteur** : toujours visible en haut à partir du déclencheur. Il change avec la simulation (secondes, température, altitude).
- **Gros chiffres** : un à la fois. Le nombre défile, puis se fige sur le mot prononcé.
- **Sous-titres** : 2 à 4 mots, mot en cours dans un bloc blanc avec texte noir, les autres mots en blanc avec une ombre.
- **Zones interdites pour les textes** : 150 px en haut, 400 px en bas, 140 px à droite. TikTok les recouvre.
- Pseudo discret : `@flavhbt1`.
- Crée ta propre identité visuelle. Ne copie ni logo, ni mascotte, ni habillage d'un autre créateur.

## Étape 6 : le son

- Effets sonores libres de droits, ou synthétisés avec ffmpeg : grondement, souffle, silence net au déclencheur, impact grave au retour.
- La voix reste toujours nettement au-dessus. Mixage final autour de -14 LUFS, crête à -1 dB.
- Pas de musique : je l'ajoute moi-même. Exporte aussi une version sans effets sonores.

## Étape 7 : contrôle avant rendu

1. `npx tsc --noEmit` sans erreur.
2. Rends une image fixe au début et au milieu de chaque plan, assemble-les en planche (pour toi, autant de vignettes que nécessaire), puis REGARDE la planche toi-même.
3. Cherche : texte coupé ou superposé, objet qui traverse un autre, plan vide ou trop sombre, immeuble lisse, échelle fausse, image qui ne correspond pas à la phrase.
4. Corrige et recommence jusqu'à ce qu'il ne reste aucun défaut.
5. Donne une note sur 10 à chaque plan. Refais tout plan sous 7, puis montre-moi les notes honnêtement.

**VALIDATION 2 : montre-moi la planche et les notes. Attends mon accord.**

## Étape 8 : rendu dans le cloud

1. Rends d'abord 30 images du plan le plus lourd. Mesure le temps et annonce la durée totale estimée.
2. Si l'estimation dépasse 90 minutes, allège dans cet ordre : résolution des ombres, nombre d'instances lointaines, taille des textures, post-traitement. Ne baisse pas la résolution 1080×1920.
3. Rends la vidéo sans le son, par morceaux de 150 images, dans `rendu/`. Un script reprend au premier morceau manquant. Lance-le en arrière-plan, écris l'avancement dans un fichier et surveille-le régulièrement jusqu'à la fin, pour que la session reste active. Ne termine pas ton tour pendant un rendu.
4. Pousse les morceaux terminés sur une branche `rendu-temp` toutes les 10 minutes environ. Supprime cette branche après la livraison.
5. Assemble les morceaux et ajoute le son avec ffmpeg.
6. Extrais 1 image toutes les 2 secondes du MP4 final et vérifie-les. Vérifie aussi la durée, le son et la synchronisation.
7. Le MP4 final pèse 45 Mo maximum, en H.264, `yuv420p`, son AAC, avec `+faststart`, pour se lire sur iPhone.

**VALIDATION 3 : envoie-moi le MP4 dans la conversation si un outil le permet. Dans tous les cas, pousse-le dans `livraisons/<sujet>.mp4` et donne-moi le lien GitHub direct pour le télécharger sur mon iPhone. Ajoute une description TikTok courte et 4 hashtags : `#pourtoi #foryou #etsi` et un quatrième lié au sujet. Rappelle-moi d'activer l'étiquette « contenu généré par IA » si la voix est synthétique.**

## Étape 9 : rendre le système réutilisable

- Range tout ce qui dépend du sujet dans `sujets/<sujet>/`. Le reste est commun : ville, planète, foule, voitures, caméra, compteur, sous-titres, sons.
- Écris un `CLAUDE.md` à la racine avec toutes ces règles et les corrections que je t'aurai demandées.
- Crée la commande `.claude/commands/et-si.md` : quand je tape `/et-si <ma question>`, tu refais les étapes 1 à 8 avec les mêmes validations.

## Commence maintenant

1. Vérifie Node, Python, ffmpeg et Chrome. Installe toi-même ce qui manque.
2. Teste l'accès aux sites utiles : OpenStreetMap (Overpass), Poly Haven, NASA, Hugging Face, edge-tts. Si certains sont bloqués, propose toi-même la modification de cet environnement cloud, avec uniquement les domaines nécessaires, pour que je n'aie qu'à l'accepter. Si tu ne peux pas la proposer, donne-moi la liste exacte des domaines.
3. Rends une image de test en 3D pour prouver que le rendu fonctionne ici.
4. Fais l'étape 1 et l'étape 2, pousse sur GitHub, puis arrête-toi à la VALIDATION 1.
