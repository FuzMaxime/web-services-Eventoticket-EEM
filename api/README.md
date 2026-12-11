# Eventoticket : API

Node.js 22 ou plus récent, et une base MongoDB (Atlas ou locale).

```bash
npm install
```

```bash
cp .env.example .env
```

démarrer le mongo local avec le docker compose

```bash
docker compose up -d
```

Renseignez `MONGO_URI` et les deux secrets dans `.env`, puis lancez :

```bash
npm run dev
```

Vérification : `http://localhost:3000/api/v1/health` répond `{"status":"ok"}`.

## Organisation du code

Une requête traverse des couches, chacune ne parlant qu'à la suivante :

```
routes → controller → service → repository → model
```

- **routes** : déclare les routes du module et les middlewares (authentification, validation).
- **controller** : lit la requête, appelle le service, écrit la réponse (statut, en-têtes, corps).
- **service** : règles métier. Il n'importe jamais Mongoose.
- **repository** (`src/db/repositories`) : toutes les requêtes MongoDB, une par entité.
- **model** (`src/db/models`) : schémas Mongoose.

Les modules ne s'importent pas entre eux. Ils partagent seulement `src/common/` (dont `protectedRoute` et `requireRole`) et `src/db/`. Le routeur principal (`src/router.js`) est le seul à connaître tous les modules : chacun exporte son routeur (`authRouter`, `catalogRouter`…).

Nommage des fichiers d'un module : `<module>.<rôle>.js` (`auth.controller.js`, `booking.service.js`…), et `<entité>.model.js` / `<entité>.repository.js` dans `db/`.

| Fichier ou dossier | Rôle |
|---|---|
| `src/index.js` | Point d'entrée : connecte la base, démarre le serveur et le planificateur |
| `src/app.js` | Construit l'application Koa, sans la démarrer |
| `src/router.js` | Monte les routeurs des modules sous `/api/v1` et fournit les middlewares d'authentification |
| `src/scheduler.js` | Expiration périodique des réservations |
| `src/seed.js` | Remet la base dans l'état de l'annexe B |
| `src/common/` | Ressources partagées : `config.js` (variables d'environnement), `constants.js`, `errors.js` (`httpError`), `middleware.js` (validation zod du corps et des paramètres d'URL, gestionnaire d'erreurs Problem Details, en-têtes de sécurité), `auth.middleware.js` (`protectedRoute`, `requireRole`), `jwt.js`, `pagination.js`, `object-id.js` |
| `src/db/` | `index.js` (connexion à MongoDB), `models/` (les 4 modèles : user, event, booking, ticket), `repositories/` (un repository par modèle) |
| `src/modules/` | Les modules : `auth`, `catalog`, `booking` (réservations et billets), `payment` |
| `openapi.yaml` | Contrat OpenAPI 3 : chaque module y ajoute ses chemins |

## Authentification

- `POST /users` crée un compte, `POST /tokens` connecte, `POST /access-tokens` renouvelle le jeton d'accès, `DELETE /tokens` déconnecte, `GET /users/me` renvoie le profil.
- Jeton d'accès : JWT de 15 minutes, dans le corps de la réponse de `POST /tokens`, à renvoyer dans `Authorization: Bearer`.
- Jeton de rafraîchissement : 7 jours, dans un cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/access-tokens`. Il n'apparaît jamais dans un corps de réponse.
- En local, utilisez Chrome ou Firefox : ils acceptent un cookie `Secure` sur `localhost`, même en HTTP.
- Après 5 échecs de connexion en une minute pour une même adresse IP et un même e-mail, `POST /tokens` répond 429 avec `Retry-After`. Le compteur est en mémoire : il est remis à zéro au redémarrage du serveur.
- Les erreurs sont au format Problem Details (`application/problem+json`).
