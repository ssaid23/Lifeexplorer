# Import des événements LifeExplorer

## Windows

1. Téléchargez le ZIP de la branche de développement depuis GitHub et décompressez-le.
2. Installez Node.js 22. Ouvrez PowerShell dans le dossier décompressé (celui qui contient index.html). Vérifiez avec `node --version`.
3. Lancez `node --test scripts/import.test.js` pour jouer les fixtures.
4. Lancez `node scripts/import.js --dry-run` pour consulter les volumes et les exemples sans écrire le catalogue.
5. Lancez `node scripts/import.js` pour produire evenements.json localement. Pour consulter le site, servez le dossier par HTTP. Avec Python installé, lancez `py -m http.server 8000` puis ouvrez http://localhost:8000.

## Mesures

Sur 2 213 fiches de l’API de Paris, l’ancien filtre retrouve 55 identifiants. Le nouveau en retient 1 869 à 57 points et 1 688 à 60 points. Le seuil de 60 demande davantage de signaux favorables et retire les fiches proches du niveau neutre. Les volumes dépendent du flux et de la période.

Exemples ajoutés à 60 points : cours de konpa (72), spectacle de Maxence Vire (68), Pardon ? au Théâtre La Flèche (66). Les quatre tests Node ont réussi sous Windows. Les deux simulations ont interrogé l’API réelle.

Le score est une estimation éditoriale fondée sur les champs disponibles. Il peut manquer des offres intéressantes dont la description est peu détaillée ou surestimer une fiche avec plusieurs mots-clés. Le prix extrait reste indicatif. Un GPS valide facilite la localisation sans prouver l’accessibilité physique. Pour une prochaine revue, échantillonner aussi les événements écartés et répartir la lecture par catégorie et tranche de score.

## Suite Supabase

Préparer un projet de test, définir une table avec l’identifiant existant comme clé unique, tester l’écriture idempotente et comparer les résultats au JSON. Mettre en place les règles d’accès avant tout essai côté site. Garder les identifiants d’écriture dans les secrets d’exécution côté serveur. Le site lit actuellement evenements.json. Supabase reste à configurer et à valider séparément.
