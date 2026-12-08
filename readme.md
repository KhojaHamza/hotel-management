# Hotel Management System

Application web de gestion hôtelière : chambres, clients, réservations, check-in / check-out, paiements et facturation, services, dashboard.
Projet intégré : Développement Web Avancé & DevOps (ISG Sousse, 3 LIG).

## Fonctionnalités

1. Authentification et rôles (admin, manager, receptionist)
2. Gestion des chambres
3. Gestion des clients
4. Gestion des réservations (anti-chevauchement, calcul du prix)
5. Check-in / check-out
6. Paiements (partiels) et facture PDF
7. Services hôteliers (restaurant, blanchisserie, spa, room service)
8. Dashboard et statistiques

## Stack

| Couche | Technologies |
|---|---|
| Frontend | React, Vite, Bootstrap 5, React Router, Chart.js, jsPDF |
| Backend | Node.js, Express, mysql2, bcryptjs, JWT, helmet, express-rate-limit |
| Base de données | MySQL 8 |
| DevOps | Git/GitHub, Docker, Docker Compose, Jenkins |

## Structure du projet

```
hotel-management/
├── frontend/        Application React (Dockerfile + nginx.conf)
├── backend/         API Express (config, controllers, routes, middlewares)
├── database/        init.sql (7 tables) + Dockerfile MySQL
├── jenkins/         Image Jenkins
├── scripts/         smoke-test.sh
├── docker-compose.yml
├── Jenkinsfile
└── .env.example
```

## Prérequis

- Git
- Docker Desktop (installation avec Docker)
- Node.js 20 ou 22 et MySQL 8 (installation locale sans Docker)

## Installation avec Docker (recommandée)

1. Cloner le dépôt puis créer le fichier d'environnement :

```powershell
git clone https://github.com/KhojaHamza/hotel-management.git
cd hotel-management
cp .env.example .env
```

2. Ouvrir `.env` et remplacer les valeurs `change_me` par de vrais mots de passe. Ajouter aussi la ligne `MYSQL_ROOT_PASSWORD=...` (utilisée par docker-compose). Ne jamais commiter `.env`.

3. Démarrer l'application :

```powershell
docker compose up -d --build
```

4. Ouvrir :

| Service | Adresse |
|---|---|
| Application | http://localhost:8080 |
| API (santé) | http://localhost:5000/api/health |

5. Arrêter l'application :

```powershell
docker compose down        # conserve les données MySQL (volume db_data)
docker compose down -v     # supprime aussi les données
```

## Installation locale (sans Docker)

1. Créer la base MySQL puis exécuter `database/init.sql` dessus.
2. Copier `.env.example` en `.env` à la racine et renseigner `DB_*` (avec `DB_HOST=localhost`) et `JWT_SECRET`.
3. Lancer le backend :

```powershell
cd backend
npm install
npm run dev
```

4. Lancer le frontend dans un autre terminal :

```powershell
cd frontend
npm install
npm run dev
```

Application : http://localhost:5173 , API : http://localhost:5000/api

## Premier compte administrateur

La base démarre sans utilisateur. Créer un compte admin avec :

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:5000/api/auth/register -ContentType 'application/json' -Body '{"full_name":"Admin","email":"admin@hotel.com","password":"ChangeMe123","role":"admin"}'
```

Se connecter ensuite sur l'application avec cet email et ce mot de passe.

## Variables d'environnement

| Variable | Rôle |
|---|---|
| `PORT` | Port du backend (5000) |
| `CORS_ORIGIN` | Origine autorisée du frontend |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Connexion MySQL (en Docker, `DB_HOST` vaut `db`) |
| `MYSQL_ROOT_PASSWORD` | Mot de passe root du conteneur MySQL |
| `JWT_SECRET`, `JWT_EXPIRES` | Signature et durée des tokens |
| `VITE_API_URL` | Adresse de l'API utilisée par le frontend |

## API REST (principaux endpoints)

Toutes les routes, sauf la santé et l'authentification, demandent l'en-tête `Authorization: Bearer <token>`. Les droits par rôle sont contrôlés côté serveur.

| Ressource | Endpoints |
|---|---|
| Santé | `GET /api/health` |
| Authentification | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` |
| Chambres | `GET/POST /api/rooms`, `GET/PUT/DELETE /api/rooms/:id`, `GET /api/rooms/available` |
| Clients | `GET/POST /api/customers`, `GET/PUT/DELETE /api/customers/:id` |
| Réservations | `GET/POST /api/reservations`, `GET /api/reservations/:id`, `PATCH /api/reservations/:id/cancel` |
| Séjour | `PATCH /api/reservations/:id/checkin`, `PATCH /api/reservations/:id/checkout` |
| Services | `GET /api/services`, `POST /api/services/orders`, `GET /api/services/reservation/:id` |
| Paiements | `GET/POST /api/payments`, `GET /api/payments/invoice/:reservationId` |
| Dashboard | `GET /api/dashboard` |

## CI/CD (Jenkins)

Trois pipelines définis dans le `Jenkinsfile` :

| Pipeline | Déclencheur |
|---|---|
| Build et smoke test | Pull Request vers `dev` |
| Build complet | Push sur `dev` |
| Build versionné | Tag `vX.Y.Z` |

Étapes : Checkout, Setup, Build, Run (Docker), Smoke Test, Archive Artifacts, Cleanup.
Le script `scripts/smoke-test.sh` vérifie le backend, l'API de santé, le frontend, MySQL et la connexion à la base. Les logs et résultats sont archivés dans Jenkins.

## Workflow Git

- `main` : branche stable, protégée
- `dev` : branche d'intégration
- `feature/*` : une branche par fonctionnalité, fusionnée dans `dev` par Pull Request relue par un autre membre
- Versions : tags `vX.Y.Z`

## Convention de commits

Conventional Commits : `type(scope): description`
Types : feat, fix, docs, style, refactor, test, chore, build, ci

## Équipe

Projet réalisé par fode, hamza,nour et yassmine, 3 LIG, ISG Sousse, 2026-2027.