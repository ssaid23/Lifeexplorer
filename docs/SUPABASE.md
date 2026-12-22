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

Les migrations SQL sont dans supabase/migrations. Les données privées restent soumises aux politiques d’accès par utilisateur. Les sorties et photos publiques requièrent une autorisation explicite. Avant une modification, vérifier les politiques et tester avec deux comptes. La vérification d'identité, les notifications externes restent à finaliser. Aucun secret à stocker dans les notes.

## Rooms en ligne

Migration supabase/migrations/20261221120000_rooms.sql, transaction unique. Tables rooms, room_members, room_messages, reports, blocks et fonctions create_room, join_room, leave_room, event_rooms, room_details. Les comptes ont besoin d'un profil. Les échanges et le rendez-vous sont accessibles aux membres de la room, les informations de base aux comptes authentifiés. La capacité, l'adhésion, les restrictions de date et le blocage sont contrôlés côté serveur. Les signalements sont enregistrés pour l'administration, sans interface de modération actuellement. L'âge est confirmé déclarativement à l'écran, sans contrôle d'identité.

Avant activation réelle, appliquer la migration dans SQL Editor et vérifier les parcours avec deux comptes. Elle a été exécutée dans une instance PostgreSQL isolée avec trois utilisateurs fictifs ; cela ne confirme pas son exécution sur le projet Supabase réel. Le chat se rafraîchit après envoi et sur demande, sans messagerie temps réel.

## Mise à jour du 22 décembre
Migration 20261222110000_rooms_realtime_profile.sql exécutée avec succès en production. La majorité déclarée est contrôlée par le serveur à partir de la date de naissance privée du compte. available_rooms liste les rooms ouvertes sans dévoiler les rendez-vous. room_messages est ajouté à Realtime selon la configuration existante, avec les politiques de lecture des membres. Le navigateur utilise également un rafraîchissement périodique.
