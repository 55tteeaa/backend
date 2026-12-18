# Arhitectură și API

## Fluxul unei cereri

1. `src/index.js` încarcă configurația dotenv, verifică secretul JWT și construiește aplicația Express.
2. Sunt aplicate antete de securitate, CORS pentru un singur origin (`FRONTEND_URL`) și parser JSON cu limită de 7 MiB.
3. Rutele sunt montate sub prefixul `/api`: `/auth`, `/resources`, `/bookings`.
4. Route middleware aplică autentificarea și, unde este cazul, rolul administratorului.
5. Controller-ele validează intrarea și execută interogările/tranzacțiile Prisma.
6. Middleware-ul final normalizează erorile JSON, rutele API inexistente și erorile interne.

Backend-ul ascultă pe `PORT` sau implicit pe `4000`, pe interfața `0.0.0.0`. Browserul accesează API-ul prin URL-ul hostului, implicit `http://localhost:4000/api`; nu folosește un nume intern de container.

## Endpoint-uri

Toate răspunsurile de eroare ale API-ului folosesc JSON de forma `{ "error": "..." }`. Codurile de mai jos descriu cazurile uzuale; erorile neașteptate sunt înregistrate pe server și răspund cu `500`.

### Sistem

| Metodă | Rută | Acces | Rezultat |
|---|---|---|---|
| `GET` | `/api/health` | Public | Liveness; procesul API răspunde. |
| `GET` | `/api/ready` | Public | Verifică și conexiunea PostgreSQL; o eroare DB ajunge la handlerul global și răspunde `500`. |

### Autentificare — detalii în [Autentificare și autorizare](./autentificare-si-autorizare.md)

| Metodă | Rută | Acces |
|---|---|---|
| `POST` | `/api/auth/register` | Public |
| `POST` | `/api/auth/login` | Public |
| `GET` | `/api/auth/me` | Autentificat |
| `POST` | `/api/auth/change-password` | Autentificat; permis și înaintea schimbării forțate |
| `GET` | `/api/auth/users` | Administrator |
| `POST` | `/api/auth/users/:id/reset-password` | Administrator |

### Resurse — detalii în [Resurse și imagini](./resurse-si-imagini.md)

| Metodă | Rută | Acces |
|---|---|---|
| `GET` | `/api/resources` | Public |
| `GET` | `/api/resources/:id` | Public |
| `GET` | `/api/resources/:id/image` | Public |
| `POST` | `/api/resources` | Administrator |
| `PUT` | `/api/resources/:id` | Administrator |
| `PUT` | `/api/resources/:id/image` | Administrator |
| `DELETE` | `/api/resources/:id` | Administrator |

### Rezervări — detalii în [Rezervări](./rezervari.md)

| Metodă | Rută | Acces |
|---|---|---|
| `GET` | `/api/bookings/resource/:resourceId?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` | Public |
| `POST` | `/api/bookings` | Autentificat |
| `GET` | `/api/bookings/me` | Autentificat |
| `DELETE` | `/api/bookings/:id` | Proprietar sau administrator |
| `GET` | `/api/bookings/admin?status=PENDING\|HISTORY\|APPROVED\|REJECTED` | Administrator |
| `PATCH` | `/api/bookings/:id/status` | Administrator |

## Validare și erori globale

- JSON invalid: `400`.
- Corp JSON peste 7 MiB: `413`. Limita efectivă pentru imagine este 5 MiB după decodare.
- Endpoint `/api` necunoscut: `404`.
- Token absent/invalid: `401`; rol insuficient: `403`.
- Date valide sintactic dar invalide pentru domeniu: uzual `400`.
- Duplicat de resursă/e-mail: `409`.
- Suprapunere sau tranziție de rezervare incompatibilă cu starea curentă: `409`.

Unele operații sunt capturate direct de controller și întorc mesaje specifice domeniului; excepțiile propagate ajung la handlerul global.

## Antete și CORS

API-ul dezactivează `X-Powered-By` și setează `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy` și `Permissions-Policy`. CORS acceptă origin-ul exact din `FRONTEND_URL` sau implicit `http://localhost:5173`.
