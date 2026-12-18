# Bază de date și seed

## Prisma

PostgreSQL este accesat printr-un `PrismaClient` partajat din `src/config/db.js`. URL-ul este citit de Prisma din `DATABASE_URL`.

### Modele

- `User`: identificator UUID, nume, e-mail unic, departament, rol, hash parolă opțional, flag `mustChangePassword` și relația cu rezervările.
- `Resource`: cod unic, metadate de catalog, `requiresApproval`, `maxHours`, reguli, imagine binară opțională și MIME.
- `Booking`: legături la utilizator și resursă, dată ISO stocată ca text, ora de început/sfârșit, scop, status și timestamp creare.

Indexul `[resourceId, date]` susține căutarea rezervărilor pentru disponibilitatea resursei. Ștergerea resursei cascadează ștergerea rezervărilor sale; ștergerea utilizatorului este restricționată de relație.

### Enum-uri

- `Role`: `STUDENT`, `ADMIN`.
- `BookingStatus`: `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`.

Anularea este status, nu ștergere fizică. Statusul `CANCELLED` a fost adăugat prin migrație ulterioară.

## Migrații

- Schema sursă: `prisma/schema.prisma`.
- Migrații versionate: `prisma/migrations/`.
- Aplicare pentru un DB cu istoric Prisma: `npm run db:migrate` (`prisma migrate deploy`).
- Client generat: `npx prisma generate`.
- Prototipare locală: `npm run db:push`; nu este fluxul de deployment.

Nu edita o migrație aplicată. Adaugă o migrație nouă, verifică SQL-ul și sincronizează imediat contractul utilizat de frontend dacă afectează API-ul.

## Baze existente fără istoric

Un DB creat cu `prisma db push` poate să nu aibă `_prisma_migrations`; aplicarea directă cu `migrate deploy` poate eșua cu Prisma `P3005`. README-ul backend are procedura exactă de backup, sincronizare și adoptare a baseline-ului.

Înainte de baseline:

1. oprește scrierile și fă backup verificabil;
2. confirmă că modelul existent corespunde schemei Prisma;
3. urmează pașii documentați din `backend/README.md`;
4. verifică statusul migrațiilor înainte de a porni API-ul normal.

Nu folosi procedura de upgrade pe o bază nouă de demo și nu presupune că `db push` este un substitute pentru backup.

## Seed demo

`prisma/seed.js`:

- creează utilizatorul administrator inițial dacă lipsește;
- configurează hash-ul adminului din `INITIAL_ADMIN_PASSWORD` dacă acest cont nu are deja hash;
- afișează avertizare dacă administratorul încă nu are parolă;
- creează utilizatorii demo, resursele și rezervările doar când nu există resurse;
- creează date de rezervare viitoare în zile lucrătoare;
- pregătește parola demo partajată pentru conturile seed-uite care încă nu au hash.

În Compose-ul separat backend, scriptul local poate alege o parolă demo pentru admin dacă nu este configurată o valoare validă. Rădăcină Compose și compose-urile componentelor pot avea politici de pornire diferite; consultă README-urile și `compose.yaml`.

Seed-ul nu este mecanism de migrare și nu înlocuiește backup-ul. Conturile cu hash existent nu sunt rescrise cu parola demo.

## Păstrarea datelor

Compose folosește volume persistente PostgreSQL. `compose down` oprește containerele fără a șterge volumul; `compose down -v` elimină datele volumului și trebuie folosit numai dacă se dorește explicit ștergerea bazei demo.
