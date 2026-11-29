# Revue du catalogue et des comptes LifeExplorer

## Revoir le catalogue

Ouvrir la proposition GitHub, puis **Checks** et **Aperçu catalogue**. Une fois l’exécution réussie, ouvrir son résumé et télécharger **LifeExplorer-apercu** dans **Artifacts**. Décompresser le dossier. Dans PowerShell, depuis ce dossier, lancer `py -m http.server 8000`, puis ouvrir http://localhost:8000. L’aperçu interroge le catalogue du dossier. Il ne modifie pas le site publié.

Essayer le menu des dates, **Gratuit ce week-end**, **Ce soir à moins de 15 €**, la carte, puis un lien organisateur. Les événements sans heure précise sont exclus de la sélection du soir. Le filtre du week-end utilise les dates de début du samedi et du dimanche et ne connaît pas encore les horaires des événements récurrents.

## Préparer un projet Supabase de test

1. Ouvrir https://supabase.com/dashboard, se connecter, puis sélectionner **New project**. Si nécessaire, créer d’abord une organisation.
2. Nommer le projet **LifeExplorer test**, choisir une région européenne si proposée et conserver le mot de passe de la base dans un gestionnaire de mots de passe.
3. Une fois le projet disponible, ouvrir **Connect** dans le tableau de bord. Pour raccorder le navigateur, seuls l’URL du projet et la clé **Publishable** sont nécessaires. Garder le mot de passe de la base et les clés secrètes hors des chats et du dépôt.
4. Appliquer la migration de cette branche uniquement dans le projet de test, puis vérifier qu’un visiteur anonyme ne lit aucune donnée privée et qu’un compte A ne peut ni lire ni modifier les lignes d’un compte B, même s’il en connaît l’identifiant.
5. Tester la réception du code par e-mail avec deux comptes, la déconnexion, les favoris sur deux navigateurs et les préférences d’âge facultatives. Le schéma est préparé. Le formulaire de connexion et ces vérifications restent à réaliser avant toute activation publique.

## Mesures après publication

Commencer par mesurer en agrégé les recherches sans résultat, les ouvertures de fiches et les clics vers les organisateurs. Comparer ces mesures avant et après l’ajout des recommandations. Une ouverture du lien organisateur n’est pas une réservation.
