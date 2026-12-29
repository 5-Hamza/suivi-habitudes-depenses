# Suivi — habitudes et dépenses

Application mobile Expo (SDK 58) pour suivre les dépenses et les habitudes. Les données sont d'abord enregistrées en local (SQLite). La synchronisation Supabase est optionnelle : sans identifiants, l'application fonctionne entièrement hors ligne.

## Prérequis

- Node.js 22.13 ou plus
- npm
- Expo Go (SDK 58) ou un émulateur Android / iOS

## Lancer l'application

```bash
npm install
npx expo start
```

Ensuite : `a` pour Android, `i` pour iOS, `w` pour le web.

Vérification TypeScript :

```bash
npm run typecheck
```

## Variables d'environnement Supabase

Copier `.env.example` vers `.env` et renseigner les valeurs du projet (ne pas inventer de secrets) :

```bash
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
```

Ces deux variables sont lues au bundling (`EXPO_PUBLIC_*`). Si elles sont vides, aucun appel réseau n'est tenté.

Créer ensuite les tables et les politiques RLS avec `supabase/schema.sql` dans l'éditeur SQL Supabase. Activer l'authentification e-mail / mot de passe dans le tableau de bord.

## Synchronisation

L'application est **local-first** :

1. Chaque création, modification ou suppression est écrite dans SQLite, puis empilée dans `sync_queue`.
2. Hors ligne, ou sans Supabase, la file reste locale. L'interface continue de fonctionner.
3. En ligne et connecté, **Synchroniser maintenant** envoie la file (push), puis récupère les lignes distantes plus récentes que le curseur (pull).
4. Les suppressions sont douces (`deleted_at`) pour être propagées.

### Conflits

- La `revision` la plus élevée gagne.
- À révision égale, le `updated_at` le plus récent gagne.
- À égalité parfaite, la copie serveur est conservée.

Le détail est dans `src/sync/conflicts.ts` et `src/sync/engine.ts`.

## Export

Depuis **Réglages** :

- **JSON** : instantané de toutes les tables locales (catégories, transactions, habitudes, journaux, budgets, réglages).
- **CSV** : liste des transactions, ouvrable dans un tableur.

Sur mobile, le fichier est proposé via la feuille de partage. Sur le web, le navigateur le télécharge.

## Stack

- Expo SDK 58, React Native 0.88.2, TypeScript strict
- Expo Router, NativeWind
- expo-sqlite, expo-notifications, expo-haptics
- victory-native (graphiques Skia)
- Supabase (sync cloud optionnelle)
