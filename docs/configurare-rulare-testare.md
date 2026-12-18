# Configurare, rulare și testare

## Variabile de mediu

Consultă numai `backend/.env.example` pentru numele și valorile exemplu. Nu pune secrete în repository și nu citi fișiere `.env` locale.

- `DATABASE_URL` — conexiunea PostgreSQL.
- `JWT_SECRET` — secret unic de minimum 32 bytes pentru JWT.
- `FRONTEND_URL` — origin-ul browser/UI autorizat de CORS.
- `PORT` — port API, implicit `4000`.
- `INITIAL_ADMIN_PASSWORD` — parolă de bootstrap admin de minimum 12 caractere.
- `PRISMA_DB_PUSH` — comutator local folosit de compose-ul separat backend pentru sincronizare de schemă; nu îl activa ca flux normal de deployment.

`JWT_SECRET` invalid blochează pornirea normală în `src/index.js`. Scriptul `scripts/start-local.sh` poate crea un secret aleatoriu efemer în Compose local; sesiunile existente devin invalide după un restart care generează alt secret. Nu folosi această valoare efemeră într-un deployment persistent.

## Pornire

Stack complet demo nou, din rădăcina proiectului:

```sh
podman compose up -d --build
```

Pentru Docker Compose v2 folosește `docker compose up -d --build` conform instrucțiunilor rădăcinii. Pe Fedora dezvoltarea folosește Podman rootless.

Compose-ul separat `backend/docker-compose.yml` pornește DB și API și folosește `db push` pentru compatibilitate cu DB-ul demo local fără istoric de migrații. Nu amesteca volumele/compose-urile fără să verifici baza la care se conectează serviciul.

Dezvoltare directă, din `backend/`:

```sh
npm ci
npm run db:migrate
npm run db:seed
npm run dev
```

Necesită PostgreSQL accesibil la `DATABASE_URL` și un `JWT_SECRET` valid setat în mediul procesului. `npm start` pornește API-ul fără migrații/seed automat.

## Comenzi pachet

```sh
npm test
npm run dev
npm start
npm run db:migrate
npm run db:seed
npm run db:push
npx prisma generate
npx prisma validate
```

- `npm test` rulează Node.js built-in test runner (`node --test`).
- Testele existente verifică politica/hash parolelor și validările rezervărilor.
- Nu există script backend pentru lint.
- `db:push` este doar pentru prototipare/local development, nu pentru fluxul normal de deployment.

## Health checks și diagnoză

- `GET /api/health`: proces API activ, fără a garanta conexiunea DB.
- `GET /api/ready`: execută `SELECT 1`; succesul confirmă conexiunea DB.
- Compose pornește API-ul după healthcheck-ul PostgreSQL; Compose rădăcină verifică readiness API înainte să pornească UI.
- Dacă API-ul refuză pornirea, inspectează logurile serviciului și verifică `JWT_SECRET` și `DATABASE_URL`, fără a publica valorile secrete.
- Dacă frontend-ul nu poate ajunge la API, verifică porturile hostului, `VITE_API_URL` și origin-ul `FRONTEND_URL`.

## Limite demo și pregătire publică

Datele demo sunt publice; nu sunt autentificare sigură pentru utilizare publică. Înainte de expunere publică sunt necesare cel puțin secret persistent și gestionat sigur, HTTPS, verificarea adreselor, rate limiting, backup/restore testat și revizuire de securitate/operațiuni.
