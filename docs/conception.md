# Conception — Hôtel des Trois Minuits

> Ce document dévoile toute l'histoire.

**Pourquoi.** Un deuxième jeu d'aventure, un peu plus long et un peu plus corsé que le premier, où l'on résout les énigmes en se passant des objets entre trois époques.
**Public.** Tout public, dès 10 ans environ.

## Règles du jeu
- Trois personnages, chacun dans son époque : **Anselme** (1926), **Mado** (1976), **le fantôme** (2026).
- Le monte-plats envoie les petits objets dans les deux sens. Ce qui est trop gros ne voyage que vers le futur : planté, taché, peint, accroché.
- Le fantôme ne porte que ce qui est oublié.
- Un changement du passé se voit aussitôt (`{ peek }`).
- Ni mort ni blocage : `tests/histoire.test.js` termine 400 parties commencées au hasard.

## Approches envisagées
1. Repartir de zéro : inutile, le premier jeu a déjà le bon socle.
2. **Reprendre le socle, généraliser à trois personnages, et dessiner chaque lieu une fois avec l'époque en paramètre (retenu)** : les décors se répondent et les changements restent cohérents.
3. Un moteur partagé entre les deux jeux : à envisager s'il y en a un troisième.

## Fichiers
`data.js` l'histoire · `game.js` les règles, sans affichage · `art.js` le dessin · `son.js` la musique (un même air joué à la façon de chaque époque) · `app.js` l'écran et le doigt.

## Énigmes
1. Sifflet → louche → manivelle (1926). 2. Argument « moderne » → prise → aspirateur (1976). 3. Plombs → pied-de-biche (2026). Le monte-plats s'ouvre.
4. Cube flash de 1976 dans l'appareil de 1926. 5. Loupe de 1926 sur la photo de 1976. 6. Ours caché dans le mur de 2026. 7. Lettre de Lucie à Lucie → étoile.
8. Noyau d'avocat planté en 1926. 9. Cire + vin → tache. 10. « C'est un Bolduc ! » 11. Train de 2026 + clé de 1926 pour Thierry en 1976. 12. Ordre, arbre et œuvre → Samia arrête tout.
13. Antirouille de 2026 sur le levier de 1926. 14. Courroie de l'aspirateur. 15. Étoile dans le régulateur. 16. Argenterie pour « un siècle, tout au plus ». 17. Couverts en guise d'aiguilles. 18. Le nom du fantôme : l'hôtel lui-même.
