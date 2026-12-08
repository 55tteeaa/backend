# Context backend

## Comenzi (din `backend/`)
- Instalare din lockfile: `npm ci` (respectă regula globală privind aprobarea instalării).
- Dezvoltare: `npm run dev`; pornire normală: `npm start`.
- DB: `npm run db:migrate` aplică migrațiile Prisma; `npm run db:seed` încarcă datele demo. `npm run db:push` este doar pentru prototipare locală.
- Generare client Prisma: `npx prisma generate`.
- `npm test` rulează testele Node.js built-in; nu există script de lint backend.

## Convenții
- Serverul și middleware-ul comun sunt în `src/`; configurația DB în `src/config/`; autentificarea/autorizarea în `src/middleware/`; fiecare domeniu are rute și controller în `src/modules/<domeniu>/`.
- Rutele compun endpoint-urile `/api/auth`, `/api/resources` și `/api/bookings`; controller-ele curente fac validarea, logica de domeniu și accesul Prisma direct (nu există strat separat de servicii).
- Protejează rutele private cu `authenticate`, iar operațiile de administrator și endpoint-urile aferente cu `requireAdmin`. Contractul HTTP și răspunsurile de eroare JSON trebuie păstrate sincronizate cu frontend-ul.
- Folosește schema din `prisma/schema.prisma` și clientul generat de Prisma; imaginile acceptate sunt JPEG/PNG/WebP, cel mult 5 MB.
- Nu modifica niciodată o migrație DB deja aplicată; creează una nouă pentru fiecare schimbare de schemă.
