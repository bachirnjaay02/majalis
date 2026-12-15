# Xam Xam

Bibliothèque numérique de Serigne Touba Cheikh Ahmadou Bamba : livres (PDF)
filtrables en wolof / français / arabe, playlists audio, vidéos et wirds.
Application Next.js autonome (aucun lien avec un autre projet).

## Stack technique

- [Next.js 16](https://nextjs.org) (App Router, Server Actions, Turbopack)
- [Prisma](https://www.prisma.io) + PostgreSQL (Neon)
- [Tailwind CSS 4](https://tailwindcss.com)
- [Framer Motion](https://motion.dev) pour les animations
- [adhan](https://github.com/batoulapps/adhan-js) pour le calcul local des horaires de prière et de la Qibla
- PWA installable (manifest, service worker, icônes propres à `/xamxam`, notifications push)
- Authentification admin maison (cookie signé HMAC, sans dépendance externe)

## Démarrage

```bash
npm install
cp .env.example .env      # renseignez les URLs Neon, AUTH_SECRET et les clés VAPID
npx prisma migrate deploy            # applique les migrations versionnées sur Postgres
npm run db:seed           # crée l'administrateur + des données de démonstration
npm run generate-icons    # (optionnel, déjà fait) régénère les icônes PWA
npm run dev
```

Générer un secret pour `AUTH_SECRET` :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

Générez aussi un secret indépendant pour les rappels programmés :

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Pour activer les notifications push, générez une paire VAPID avec
`npx web-push generate-vapid-keys`, puis renseignez les valeurs dans
`NEXT_PUBLIC_VAPID_PUBLIC_KEY` et `VAPID_PRIVATE_KEY`. Définissez également
`VAPID_SUBJECT` comme une adresse de contact `mailto:` ou une URL HTTPS. La clé
privée reste uniquement côté serveur : ne la partagez pas et ne la commitez pas.
Configurez les mêmes variables dans l'hébergeur de production. Les visiteurs
doivent accepter les notifications; sur iPhone/iPad, Majalis doit être installé
sur l'écran d'accueil (iOS 16.4+). Les notifications sont envoyées au moment où
l'administrateur publie un événement et coche l'option correspondante.
L'admin peut aussi envoyer un message personnalisé à tous les appareils inscrits
dans `/xamxam/admin/notifications`. Le rappel quotidien du Wird est choisi par
appareil (Wird et heure locale); sur le forfait Vercel Hobby, `vercel.json` le
déclenche une fois par jour à minuit UTC, ce qui peut retarder l'envoi jusqu'à
24 heures. Une exécution chaque minute requiert un forfait Vercel Pro.

Les notifications de prière se configurent sur `/xamxam/prieres`. Après
autorisation des notifications, l'appareil envoie les horaires calculés des
30 prochains jours et le fuseau horaire; les coordonnées GPS ne sont ni
transmises ni stockées. L'utilisateur doit actualiser le calendrier avant son
expiration. Pour envoyer ces rappels en arrière-plan, configurez un ordonnanceur
HTTP externe qui appelle
`GET https://<votre-domaine>/api/cron/prayer-reminders` chaque minute avec
l'en-tête `Authorization: Bearer <CRON_SECRET>`. Cet ordonnanceur n'est pas
configuré par le dépôt; la livraison peut être retardée par l'ordonnanceur et
le réseau push. La notification utilise le son système du téléphone, pas le
MP3 personnalisé utilisé lorsque la page Prières est ouverte.

Définissez `CRON_SECRET` dans `.env.local`, les variables de production et
l'en-tête d'autorisation de l'ordonnanceur externe. Ne partagez pas ce secret et
ne le commitez pas. Aucun compte n'est requis, mais l'autorisation push du
navigateur est indispensable.

Pour permettre à l'admin de téléverser directement des images d'événement,
créez un stockage **Vercel Blob public** relié au projet et ajoutez sa variable
`BLOB_READ_WRITE_TOKEN` dans `.env.local` et dans les environnements Vercel.
En local, reliez aussi l'environnement Development au stockage Blob. Le
téléversement est limité aux images JPEG, PNG, WebP et AVIF de 5 Mo maximum.

Ouvrez [http://localhost:3000/xamxam](http://localhost:3000/xamxam)
(la racine `/` redirige automatiquement vers `/xamxam`).

## Compte administrateur de démonstration

Après `npm run db:seed` :

- URL : `/xamxam/admin/login`
- E-mail : `admin@xamxam.sn`
- Mot de passe : `XamXam2026!`

Pensez à changer ce mot de passe (ou recréer l'admin) avant toute mise en
production.

## Contenu

Tous les fichiers (PDF, audio, vidéo) sont hébergés à l'extérieur (Google
Drive, YouTube, etc.) : seul leur lien est stocké en base. L'espace admin
(`/xamxam/admin`) permet d'ajouter/modifier/supprimer :

- **Livres** (Xam Xam) — titre, auteur, langue, thématique, lien PDF
- **Playlists** — titre + pistes audio (lien, récitant, durée)
- **Vidéos** — lien YouTube ou fichier direct
- **Wirds** — texte (avec rendu RTL pour l'arabe), moment de récitation, audio
- **Wird** — rappel quotidien par appareil et chapelet interactif 3D
- **Notifications** — message personnalisé envoyé par l'admin aux appareils consentants
- **Agenda** — ajout, modification et suppression des événements publics, téléversement d'images et envoi immédiat d'une notification push aux abonnés
- **Prières & Qibla** — horaires calculés sur la position du visiteur (Muslim World League, madhab Chafiite) et boussole sur les appareils compatibles
- **Coran** — lecture des sourates en arabe avec traduction française
- **Lecteur de khassaïdes** — lecture verset par verset avec translittération/traduction, ou PDF intégré

Les textes de khassaïdes se gèrent dans l'espace admin du livre : saisir un verset par ligne au format
`arabe | translittération | traduction`. Si aucun verset n'est renseigné, le lecteur affiche le PDF associé.
La position de l'utilisateur n'est utilisée que dans son navigateur pour les horaires et la Qibla.
Le texte du Coran et la traduction française de Muhammad Hamidullah sont chargés depuis [AlQuran Cloud](https://alquran.cloud).

## Structure

```
prisma/schema.prisma       Modèles (XamXamBook, Playlist, Track, Video, Wird, Admin)
prisma/seed-xamxam.ts       Données de démonstration + compte admin
src/proxy.ts                 Protection de /xamxam/admin par cookie signé
src/lib/xamxam/session.ts    Signature/vérification du cookie de session admin
src/lib/xamxam/auth.ts       Lecture de l'admin connecté (server-only)
src/lib/xamxam/labels.ts     Libellés de langue, extraction d'ID YouTube, etc.
src/app/xamxam/layout.tsx    Thème (vert/or), polices, PWA, service worker
src/app/xamxam/(site)/…      Pages publiques : accueil, livres, playlists, vidéos, wirds
src/app/xamxam/admin/…       Connexion admin + tableau de bord + CRUD
src/components/xamxam/…      Composants UI (cartes, lecteur audio, filtres, animations)
public/xamxam-manifest.webmanifest, public/xamxam-sw.js, public/xamxam-icons/  PWA
```

## Notes de migration

### Base LEER partagée avec Majalis

Majalis peut lire les xassidas conservées dans les tables Django de LEER, sans
les modifier. Pour copier uniquement le contenu des xassidas dans Neon Majalis :

1. Vérifiez qu'un point de restauration récent est disponible dans chacun des
   projets Neon et installez `pg_dump` et `pg_restore`.
2. Placez les URLs directes (non poolées) dans des variables d'environnement
   locales `LEER_SOURCE_DATABASE_URL` et `MAJALIS_DATABASE_URL`. Ne les ajoutez
   pas aux commandes elles-mêmes ni aux fichiers suivis par Git.
3. Exportez uniquement les trois tables nécessaires. Cette sélection évite de
   copier les comptes, les jetons et les autres données Django de LEER.

   ```sh
   pg_dump --format=custom --no-owner --no-acl --schema=public \
     --table=public.xassidas_xassida \
     --table=public.xassidas_verset \
     --table=public.xassidas_xassidapdf \
     --file=/tmp/leer-xassidas.dump "$LEER_SOURCE_DATABASE_URL"
   pg_restore --no-owner --no-acl --exit-on-error --single-transaction \
     --dbname="$MAJALIS_DATABASE_URL" /tmp/leer-xassidas.dump
   ```

   La restauration n'utilise pas `--clean` et s'exécute dans une seule
   transaction : une erreur annule tout l'import. En cas de conflit, arrêtez-vous
   et vérifiez les tables existantes; n'ajoutez pas d'option de suppression.
4. Configurez `LEER_DATABASE_URL` côté Majalis avec l'URL pooled de Neon Majalis
   (la même que `DATABASE_URL`). Gardez le `DATABASE_URL` du backend Django LEER
   sur la base LEER d'origine : seules les tables de contenu sont copiées.
   Les tables `XamXam*` de Majalis restent indépendantes.

Le client Prisma dédié sous `prisma/leer/` ne participe jamais aux migrations
Majalis et n'expose que les lectures de xassidas, versets et PDFs. Les xassidas
importées apparaissent dans la bibliothèque sous « Bibliothèque LEER ».
`LEER_API_URL` sert à résoudre les anciens chemins de fichiers Django si un
PDF n'a pas d'URL publique directe. Les secrets de connexion ne doivent pas
être commités ni envoyés dans le chat.

Ce dossier a été extrait d'un monorepo où Xam Xam cohabitait avec une autre
application. Les fonctionnalités Majalis restent autonomes; la lecture des
xassidas LEER est une intégration facultative de ses tables de contenu. Il n'y
a pas de modèles ni de routes d'authentification partagés. Si vous repartez
d'un projet Next.js déjà existant plutôt que de ce scaffold, il suffit de copier :

1. `src/app/xamxam/`, `src/components/xamxam/`, `src/lib/xamxam/`
2. Le contenu de `prisma/schema.prisma` (modèles `XamXam*`) dans votre schéma
3. `prisma/seed-xamxam.ts` et le script npm `db:seed`
4. `public/xamxam-*`
5. La logique de `src/proxy.ts` (à fusionner avec votre proxy existant s'il y
   en a déjà un)
6. Les dépendances `framer-motion`, `bcryptjs`, `zod`, `@prisma/client` /
   `prisma`
