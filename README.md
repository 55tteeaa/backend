# Backend

## Documentație tehnică

Ghidurile detaliate pentru implementare sunt organizate în [backend/docs/](./docs/README.md): arhitectură și rute API, autentificare, resurse, rezervări, baza de date, configurare și verificări.

## Local development

1. Copy `.env.example` to `.env`. For local Podman Compose development, a missing or too-short `JWT_SECRET` is replaced at startup with a random, ephemeral secret; existing sessions expire when the API container restarts. For other environments, configure a unique `JWT_SECRET` of at least 32 bytes. Set `INITIAL_ADMIN_PASSWORD` (at least 12 characters) to enable the initial administrator account.
2. Install the existing dependencies with `npm ci`.
3. Apply database migrations and demo data:

   ```sh
   npm run db:migrate
   npm run db:seed
   npm run dev
   ```

The API listens on port `4000`. PostgreSQL must be available at the host in `DATABASE_URL`.

The component-only `backend/docker-compose.yml` syncs schema with `prisma db push` to support the original local database without migration history. If `INITIAL_ADMIN_PASSWORD` is missing or shorter than 12 characters, this local demo compose uses `CampusAdmin2026!` for the seeded administrator, who must change it at first login. This is only for local demo/development databases; it is not the deployment workflow. The root `compose.yaml` uses checked-in migrations and creates a fresh demo volume.

## Existing database upgrade

Back up the database first and configure `INITIAL_ADMIN_PASSWORD` in the backend environment file. A database created by the previous `prisma db push` workflow has no migration history; baseline it once before normal startup. From the project root, stop the API while leaving PostgreSQL running, then synchronize the additive schema and mark the baseline as applied:

```sh
podman compose -f backend/docker-compose.yml stop api
podman compose -f backend/docker-compose.yml run --rm --entrypoint npx api prisma db push
podman compose -f backend/docker-compose.yml run --rm --entrypoint npx api prisma migrate resolve --applied 20261215160000_initial_platform
podman compose -f backend/docker-compose.yml up -d --build api
```

The normal startup then applies subsequent migrations and runs the seed. Existing account and booking rows are retained. Existing accounts have no password hash; an administrator password is initialized from `INITIAL_ADMIN_PASSWORD` if the seeded administrator does not yet have a password. Existing student accounts can receive one-time passwords through the administrator user-management page.

## Authentication

- Public registration creates student accounts for `@student.usv.ro` addresses only. There is no email verification or password-reset email delivery.
- Passwords require at least 12 characters and are stored as salted scrypt hashes.
- Seeded local demo student accounts share `andrei.popescu@student.usv.ro` / `CampusDemo2026!`. This public credential is for local demonstration only and must not be used in a public deployment.
- Administrators are bootstrapped with `INITIAL_ADMIN_PASSWORD`; first login requires changing that password. Administrators can generate a one-time temporary password for another account.
- JWTs expire after eight hours. Configure a unique, random `JWT_SECRET` of at least 32 bytes and use HTTPS outside local development.

## Database

Use `npm run db:migrate` to apply checked-in migrations. `npm run db:push` is retained only for local schema prototyping; do not use it as the deployment workflow.
