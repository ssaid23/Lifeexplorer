# Carte du code LifeExplorer

Ouvrir cette page au début d’une tâche, puis les fichiers correspondant à la demande.

| Fonction | Source principale |
|---|---|
| Recherche, filtres, cartes, liste | src/discovery/catalog.js, src/html/discovery.html, src/styles/discovery.css |
| Carte GPS | src/discovery/map.js, src/styles/map.css, src/styles/map-pulse-final.css |
| Pouls | src/discovery/pulse.js |
| Fiche sortie | src/discovery/event-detail.js, src/styles/event-detail.css |
| Import et score | scripts/import.js, src/discovery/import-cache.js |
| Profil et identité | src/account/profile.js, identity.js, profile-save-signout.js, src/html/profile.html, src/styles/profile*.css |
| Activités | src/account/upcoming-activities.js, completed-activities.js, activity-edit.js, activity-photos.js |
| Favoris | src/discovery/favorites-start.js, account-bridge.js, src/account/favorites*.js |
| Rooms | src/account/rooms-online.js, src/discovery/rooms.js, src/html/rooms-footer.html, supabase/migrations/20261221120000_rooms.sql |
| Amis et notifications | src/account/friends-notifications.js, src/html/friends-notifications.html |
| Connexion | src/account/auth.js, session.js, session-helpers.js, client.js, src/html/auth.html |
| Thème | src/account/theme-tabs.js, preferences.js, src/html/settings.html, src/styles/theme-navigation.css |
| Mobile | src/styles/responsive.css |

Les chemins abrégés dans une ligne restent dans le dossier du premier fichier de cette famille. Les règles CSS tardives peuvent surcharger une règle antérieure. Rechercher un sélecteur dans src/styles au besoin.

## Méthode de développement

1. Lire les sources ciblées (utiliser rg -n sur src).
2. Modifier les fichiers source.
3. Exécuter node scripts/build-site.cjs puis node scripts/build-site.cjs --check.
4. Vérifier le parcours concerné. Soumettre une revue.

Le manifeste conserve l'ordre exact des fragments HTML, CSS et JavaScript. Les scripts générés gardent leur portée et leurs chemins d'origine. Le site continue à fonctionner sans outil de compilation côté visiteur. Une migration vers modules natifs ou un framework demanderait davantage de tests et introduirait des changements d’exécution. Elle est reportée.

## Demandes réutilisables

Nouvelle conversation par fonctionnalité si nécessaire. Donner le résultat attendu, le comportement actuel, les éléments à préserver, et une capture ou l'erreur exacte lorsqu'elle existe. Consulter la mémoire Obsidian avant d’ouvrir l’historique complet. Actualiser le résumé seulement sur les décisions et résultats vérifiés.

Relecture du catalogue : data/decisions.json. Une décision false retire une sortie ; true la marque comme relue si elle est éligible. Les entrées non relues suivent le score automatique. Le workflow produit un artefact evenements-a-relire.

## Expérience de découverte et rooms
- Recherche : src/discovery/search.js ; calendrier des séances : src/discovery/calendar-dates.js et pulse.js ; styles : src/styles/experience.css.
- Création de compte : src/account/onboarding.js et src/html/onboarding.html.
- Messagerie rooms : src/account/rooms-workspace.js ; création et actions : src/account/rooms-online.js.
