# Documentația backend

Ghidurile descriu implementarea curentă din `src/` și `prisma/`. README-ul backend rămâne punctul de pornire pentru instalare, Compose, baseline și migrarea bazelor existente.

## Ghiduri

- [Arhitectură și API](./arhitectura-si-api.md) — pornirea aplicației, middleware comun și lista endpoint-urilor.
- [Autentificare și autorizare](./autentificare-si-autorizare.md) — înregistrare, login, JWT, parole și roluri.
- [Resurse și imagini](./resurse-si-imagini.md) — catalog, operații admin și validarea imaginilor.
- [Rezervări](./rezervari.md) — disponibilitate, validări, conflicte, anulare și aprobări.
- [Bază de date și seed](./baza-de-date-si-seed.md) — modelele Prisma, statusuri și migrații.
- [Configurare, rulare și testare](./configurare-rulare-testare.md) — mediu, comenzi, health checks și limite.

## Structură surse

```text
src/
  config/                 client Prisma și reguli de securitate
  middleware/             autentificare JWT și rol administrator
  modules/
    auth/                 rute conturi și hash-uri de parolă
    bookings/             rute, controller și validări rezervări
    resources/            rute și controller resurse/imagini
  index.js                configurare Express și montare API
prisma/
  schema.prisma           modele și enum-uri
  migrations/             migrații versionate
  seed.js                 conturi, resurse și rezervări demo
```

Fiecare modul de domeniu păstrează rutele și controller-ele împreună. Controller-ele validează intrarea și folosesc direct Prisma; nu există strat separat de servicii.

## Regula sursei de adevăr

Validarea clientului este pentru experiența UI. Backend-ul trebuie să revalideze fiecare payload, identitate, rol și tranziție de stare. Orice modificare de rute, payload-uri sau forme de răspuns trebuie sincronizată cu `frontend/` și consemnată în `PROGRESS.md`.
