# Eventoticket

Plateforme de billetterie en ligne (TP « API REST », Ynov M2 web services) : une API REST en Node.js et un client Vue.

| Dossier ou fichier | Contenu |
|---|---|
| `api/` | L'API : Koa, Mongoose (MongoDB), zod. Voir `api/README.md` pour l'organisation du code |
| `client/` | Le client : Vue 3, Quasar, Pinia. Voir `client/README.md` |
| `api/openapi.yaml` | Le contrat OpenAPI 3 de l'API |

## Prérequis

- Node.js 22.12 ou plus récent.
- Docker (pour lancer MongoDB en local), ou une base MongoDB accessible (Atlas, par exemple).
- Chrome ou Firefox pour tester en local : ils acceptent le cookie `Secure` sur `localhost`, même en HTTP.

## Installer et lancer l'API

Depuis le dossier `api/` :

```bash
cd api
npm install
cp .env.example .env
docker compose up -d
```

Renseignez dans `.env` :

- `JWT_ACCESS_SECRET` et `JWT_REFRESH_SECRET` : deux secrets **différents**, à générer avec
  `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
- `SEED_PASSWORD` : mot de passe (12 à 128 caractères) des comptes de démonstration.
- `MONGO_URI`, `CLIENT_ORIGIN`, `PORT`, `BOOKING_TTL_SECONDS` ont une valeur par défaut adaptée au local
  (`BOOKING_TTL_SECONDS` : durée de la réservation avant expiration, 600 secondes ; réduisez-la pour tester l'expiration).
- `PUBLIC_URL` (facultatif) : adresse publique de l'API, utilisée pour les `imageUrl` absolues. Par défaut `http://localhost:$PORT`.

Chargez les données de démonstration (annexe B), puis démarrez le serveur :

```bash
npm run seed
npm run dev
```

Vérification : `http://localhost:3000/api/v1/health` répond `{"status":"ok"}`.

> `npm run seed` vide la base `eventoticket` avant de la remplir.

## Installer et lancer le client

Depuis le dossier `client/`, avec l'API démarrée :

```bash
cd client
npm install
npm run dev
```

L'application s'ouvre sur `http://localhost:9000`. L'adresse de l'API est dans `client/src/config.js`.

## Comptes de démonstration

Créés par `npm run seed`, tous avec le mot de passe `SEED_PASSWORD` :

| E-mail | Rôle |
|---|---|
| `organizer1@eventoticket.test` | Organisateur (Scènes du Nord) |
| `organizer2@eventoticket.test` | Organisateur (Sud Live Productions) |
| `user1@eventoticket.test` | Acheteur (a déjà des billets passés) |
| `user2@eventoticket.test` | Acheteur |

## Paiement simulé

Seules deux cartes de test sont acceptées (n'importe quel nom, une date d'expiration future, un cryptogramme de 3 chiffres) :

| Numéro | Résultat |
|---|---|
| `4242 4242 4242 4242` | Paiement accepté |
| `4000 0000 0000 0002` | Paiement refusé |

Le numéro complet et le cryptogramme ne sont jamais enregistrés.

## Contrat de l'API

Le contrat est dans `api/openapi.yaml` (OpenAPI 3.0.3). Tous les chemins sont préfixés par `/api/v1`. Les erreurs sont au format Problem Details (`application/problem+json`).
