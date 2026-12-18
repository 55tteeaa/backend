# Rezervări

## Disponibilitate

`GET /api/bookings/resource/:resourceId?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD` returnează intervalele cu status `PENDING` sau `APPROVED`.

Ambele date trebuie să fie date ISO reale, începutul să nu depășească sfârșitul, iar intervalul nu poate depăși 31 de zile. Răspunsul conține numai `date`, `startHour`, `endHour` și `status`; nu divulgă ID-ul rezervării sau ID-ul utilizatorului.

Rezervările `CANCELLED` și `REJECTED` nu ocupă slotul.

## Creare

`POST /api/bookings` necesită utilizator autentificat și primește:

```json
{
  "resourceId": "id-resursa",
  "date": "YYYY-MM-DD",
  "startHour": 9,
  "endHour": 12,
  "purpose": "Scopul cercetării"
}
```

Serverul găsește resursa, apoi validează cererea:

- data este ISO validă, nu este în trecut și este în viitorul zilei locale;
- rezervarea începe după ora curentă din `Europe/Bucharest`;
- ziua este luni–vineri;
- intervalul este întreg și în interiorul orelor 08:00–17:00;
- durata este pozitivă, maximum 4 ore și nu depășește `resource.maxHours`;
- scopul conține 1–500 de caractere după trim.

La succes se creează o rezervare cu `APPROVED` dacă resursa nu cere aprobare, altfel `PENDING`; răspunsul este `201` și include resursa.

## Coliziuni și concurență

În tranzacție Prisma cu izolare `Serializable`, serverul caută o rezervare activă pentru aceeași resursă și dată, cu suprapunere strictă:

```text
existing.startHour < requested.endHour
AND existing.endHour > requested.startHour
```

Capetele care doar se ating nu se suprapun. O rezervare activă conflictuală sau o eroare serializabilă returnează `409`. Clientul trebuie să permită utilizatorului să reîncarce intervalele și să aleagă alt slot.

## Citire proprie și anulare

`GET /api/bookings/me` returnează rezervările utilizatorului autentificat, cu resursa inclusă, ordonate după dată și oră.

`DELETE /api/bookings/:id` păstrează rândul și schimbă statusul în `CANCELLED`. Numai proprietarul sau administratorul poate anula. Se pot anula rezervări `PENDING` ori `APPROVED`; alte statusuri întorc `409`. Pentru non-admin, rezervările începute deja nu pot fi anulate. Update-ul condiționat de status gestionează concurența dintre anulări.

## Aprobare și istoric admin

`GET /api/bookings/admin?status=...` este pentru administrator:

- implicit `PENDING`;
- `APPROVED` și `REJECTED` filtrează statusul respectiv;
- `HISTORY` include `APPROVED`, `REJECTED` și `CANCELLED`;
- alte valori întorc `400`.

Răspunsul conține `{ requests, stats }`. `stats` se calculează din toate rezervările `PENDING`: număr cereri, resurse unice, departamente unice și următoarea cerere viitoare.

`PATCH /api/bookings/:id/status` acceptă `{ status: "APPROVED" | "REJECTED" }`. Numai o cerere `PENDING` poate fi soluționată. Status invalid: `400`; rezervare lipsă: `404`; stare deja schimbată: `409`.

## Teste

Validarea pură a datei, orei, duratei, weekendului și scopului este în `booking.validation.test.js`. Aceste teste nu substituie testarea integrațională cu DB pentru tranzacții și permisiuni.
