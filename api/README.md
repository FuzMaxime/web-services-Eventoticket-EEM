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

| Fichier | Rôle |
|---|---|
| `src/index.js` | Point d'entrée : connecte la base, démarre le serveur et le planificateur |
| `src/app.js` | Construit l'application Koa, sans la démarrer |
| `src/db.js` | Connexion à MongoDB |
| `src/config.js` | Variables d'environnement |
| `src/router.js` | Routes sous `/api/v1` |
| `src/middleware.js` | Validation zod, gestionnaire d'erreurs unique (Problem Details), en-têtes de sécurité |
| `src/errors.js` | `httpError(status, message, options)` : erreur HTTP lisible par le gestionnaire d'erreurs |
| `src/scheduler.js` | Expiration périodique des réservations |
| `src/modules/` | Vos modules : `auth`, `catalog`, `booking`, `payment` |
| `openapi.yaml` | Contrat OpenAPI 3 : chaque module y ajoute ses chemins |

## Authentification

- `POST /users` crée un compte, `POST /tokens` connecte, `POST /access-tokens` renouvelle le jeton d'accès, `DELETE /tokens` déconnecte, `GET /users/me` renvoie le profil.
- Jeton d'accès : JWT de 15 minutes, dans le corps de la réponse de `POST /tokens`, à renvoyer dans `Authorization: Bearer`.
- Jeton de rafraîchissement : 7 jours, dans un cookie `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/access-tokens`. Il n'apparaît jamais dans un corps de réponse.
- En local, utilisez Chrome ou Firefox : ils acceptent un cookie `Secure` sur `localhost`, même en HTTP.
- Après 5 échecs de connexion en une minute pour une même adresse IP et un même e-mail, `POST /tokens` répond 429 avec `Retry-After`. Le compteur est en mémoire : il est remis à zéro au redémarrage du serveur.
- Les erreurs sont au format Problem Details (`application/problem+json`).
