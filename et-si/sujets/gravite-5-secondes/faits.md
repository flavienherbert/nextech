# Faits : « Et si la gravité disparaissait pendant 5 secondes ? » (Paris)

**Hypothèse de départ :** la pesanteur terrestre s'annule 5 s pour tout ce qui est à la surface (gens, voitures, eau, air) ; le sol et le globe restent rigides, tout le reste continue.

Calculs vérifiables : `python3 calculs.py` (résultats dans `calculs-resultats.txt`).

## Certain (physique établie + calcul simple)

| # | Fait | Chiffre | Calcul | Source | Certitude |
|---|---|---|---|---|---|
| 1 | La rotation de la Terre écarte du sol un objet posé | **18 cm** en 5 s | ½·ω²·R·cos²(48,86°)·t², R = 6 371 km, tour en 23,9345 h | [NASA, Earth Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html) (lue via moteur de recherche, site inaccessible d'ici) | Haute |
| 2 | Quelqu'un qui saute continue tout droit | **12 m** à 5 s | v = √(2·g·0,29 m) = 2,4 m/s ; ×5 s + 0,18 m. Saut rapide moyen mesuré : 0,287 m | [Étude sur le saut vertical, PMC9679178](https://pmc.ncbi.nlm.nih.gov/articles/PMC9679178/) | Haute (pour un saut de 29 cm) |
| 3 | Sa retombée | **55 km/h** | Chute depuis 12,4 m avec traînée de l'air : 54 à 55 km/h | même étude + calcul | Haute |
| 4 | Sans appui, un pneu n'a plus d'adhérence, donc plus de freinage | **69 m** en 5 s à 50 km/h | frottement ≤ μ·N, N = 0 ; 13,9 m/s × 5 s | [OpenStax, University Physics, 6.2](https://openstax.org/books/university-physics-volume-1/pages/6-2-friction) | Haute |
| 5 | L'air plaque toujours la Seine | **8 t/m²** | pression au sol à 5 s : 831 hPa = 8,5 t/m² ; la rotation ne tire que 7,5 kg/m² sur 5 m d'eau. Profondeur : 3,40 à 5,70 m | [Ville de Paris](https://www.paris.fr/dossiers/la-seine-coeur-battant-de-paris-216), [NASA Glenn, atmosphère](https://www.grc.nasa.gov/www/k-12/airplane/atmosmet.html) | Haute |

## Dépend d'un modèle ou d'une hypothèse

| # | Fait | Chiffre | Calcul | Source | Certitude |
|---|---|---|---|---|---|
| 6 | Les suspensions lancent les voitures garées | **environ 4 m** (de 3,1 à 5,5 m) | 2 masses, pneu + ressort + amortisseur (0,2 à 0,4), caisse de 1,1 à 1,7 Hz | [Cours de dynamique du véhicule, B. Mason](https://bamason2.github.io/ttc066-module/notes/Section_5.html), [Oxford Brookes, tableau 1](https://radar.brookes.ac.uk/radar/file/b3402a4e-cc2e-0b43-d6d7-136629cde2b1/1/863061.pdf) | Moyenne : dépend du modèle de voiture |
| 7 | La pression de l'air chute au sol | **18 %**, comme à 1 640 m d'altitude | simulation 1D de l'atmosphère standard, sol fixe | [NASA Glenn, atmosphère](https://www.grc.nasa.gov/www/k-12/airplane/atmosmet.html) | Moyenne à haute |
| 8 | Un poids qui revient d'un coup charge une structure au **double** | **×2** (1,85 à 2) | masse-ressort : x = x₀(1 − cos ωt) | [Texas A&M, ME459, éq. 31](https://rotorlab.tamu.edu/me459/NOTES%201%20(review%20SDOF)%20459_659_2019.pdf) | Haute pour le ×2 ; **les dégâts réels des immeubles sont une hypothèse** |

## Réserves

- **Les 18 cm ne sont pas la hauteur totale.** Le corps debout est aussi comprimé comme un ressort (résonance de 5 à 6 Hz, Matsumoto et Griffin, université de Southampton, extrait lu via moteur de recherche, page bloquée donc non vérifiée). Modèle simple : 0,9 à 1,2 m au total. Le script attribue donc les 18 cm à la rotation, et dit « à peine » par rapport aux 12 m du sauteur.
- **Si le globe entier perdait sa gravité**, rien ne flotterait : la pression interne pousserait le sol vers le haut à 1 g, soit 123 m en 5 s ([équation du mouvement, université d'Arizona](https://www.as.arizona.edu/~mrenzo/courses/400A/notes-lecture-HSE.html) + calcul). D'où « le sol reste solide » dans le script.

## Écartés

- Marge de 35 % des immeubles (Eurocode) : aucune source primaire accessible.
- Personne qui marche (1,5 m) : calcul possible, mais redondant avec le saut.
- « L'air s'échappe dans l'espace » : faux en 5 s, tu respires encore.
