# LifeExplorer

- Commencer par docs/CODE_MAP.md, puis lire uniquement les fichiers pertinents de src/ et les tests associés.
- Consulter les notes du projet et le graphe Graphify lorsqu'ils sont disponibles. Vérifier les conclusions dans les sources de la branche courante.
- index.html et social.js sont générés par node scripts/build-site.cjs. Modifier les sources dans src/, puis régénérer et lancer node scripts/build-site.cjs --check. Garder les fichiers générés versionnés pour GitHub Pages et les aperçus existants.
- src/manifest.json définit l'ordre d'assemblage. Les fragments JavaScript partagent la portée de leur script final. Ne pas les charger indépendamment. Conserver l’ordre des styles et des écouteurs.
- Ne pas lire ou indexer evenements.json intégralement pour une question de code. Utiliser un échantillon et des statistiques ciblées.
- Consulter docs/SUPABASE.md pour les contrats. Ne jamais journaliser de secrets ou de données d’utilisateurs.
- Après une modification importante, actualiser la mémoire du projet et les notes Obsidian, puis rafraîchir Graphify sur les sources canoniques.
- Tester la fonctionnalité concernée et préserver les autres parcours. Utiliser une branche de développement et une revue avant publication.
