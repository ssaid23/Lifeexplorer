# Contrats Supabase

Inventaire des appels du code actuel, à vérifier contre les migrations du dépôt avant toute modification. L’état réel de la base doit être contrôlé séparément.

| Ressource | Usage |
|---|---|
| Auth | Connexion Google, e-mail, mot de passe, lien, session et préférences utilisateur |
| social_profiles | Identité publique facultative, pseudo et bio |
| event_favorites | Favoris associés au compte et à l'identifiant d'événement |
| event_plans | Sorties à venir, date de visite et visibilité |
| event_visits | Participation confirmée, avis et visibilité |
| visit_photos | Photos rattachées à une participation |
| profile-photos | Stockage avatar par utilisateur et photos de sorties |
| profile_follow_stats, set_profile_follow | Compteurs et abonnements |
| profile_friends_home, profile_friend_action | Fil et demandes d’amitié |
| delete-account | Fonction de suppression du compte, déploiement à confirmer |

Les migrations SQL sont dans supabase/migrations. Les données privées restent soumises aux politiques d’accès par utilisateur. Les sorties et photos publiques requièrent une autorisation explicite. Avant une modification, vérifier les politiques et tester avec deux comptes. La vérification d'identité, les rooms en ligne et les notifications externes restent à finaliser. Aucun secret à stocker dans les notes.
