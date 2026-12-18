# Resurse și imagini

## Listare și detalii

### `GET /api/resources`

Parametri opționali:

- `search` — potrivire fără diferențiere de majuscule în nume, subtitlu, cod sau locație;
- `department` — potrivire exactă, ignorată când valoarea este `ALL`;
- `equipmentType` — potrivire exactă, ignorată când valoarea este `ALL`;
- `sort=name` — ordine după nume; altfel ordinea este după cod.

Răspunsul este o listă de resurse și nu include octeții imaginii. Câmpul `hasImage` arată dacă există imagine.

### `GET /api/resources/:id`

Returnează datele resursei și `hasImage`; imaginea nu este inclusă în JSON. Resursă inexistentă: `404`.

## Creare și actualizare

Create și update sunt rezervate administratorilor. Câmpurile text necesare sunt: `code`, `name`, `subtitle`, `description`, `department`, `equipmentType`, `location`. Codul este normalizat la majuscule și poate include litere, cifre și cratimă.

Alte reguli:

- `maxHours`: întreg între 1 și 24; la creare valoarea implicită este 4;
- `requiresApproval`: boolean, implicit `false` la creare;
- `rules`: listă de texte, trimuite și filtrate de valorile goale.

Rutele:

- `POST /api/resources` — `201` la creare, `409` pentru cod duplicat;
- `PUT /api/resources/:id` — înlocuiește câmpurile editabile, `404` dacă resursa lipsește și `409` pentru cod duplicat;
- `DELETE /api/resources/:id` — `404` dacă nu există; ștergerea resursei elimină și rezervările asociate prin relația DB cu `onDelete: Cascade`.

API-ul folosește răspunsuri JSON de eroare cu status adecvat pentru validare și conflict. Persistența reală și constrângerile unice sunt garantate în DB.

## Imagini

### Descărcare

`GET /api/resources/:id/image` returnează conținutul binar cu tipul MIME păstrat. Dacă imaginea lipsește, răspunde `404`.

### Încărcare/înlocuire

`PUT /api/resources/:id/image` este protejat pentru admin și primește:

```json
{
  "mimeType": "image/png",
  "data": "<base64>"
}
```

Serverul:

1. acceptă numai JPEG, PNG și WebP;
2. validează alfabetul și codificarea Base64 canonică;
3. decodifică datele și respinge fișiere goale sau mai mari de 5 MiB;
4. verifică semnătura binară a formatului, nu doar MIME-ul declarat;
5. salvează binarul și MIME-ul în câmpurile `imageData`/`imageMimeType`.

Un tip, Base64 sau semnătură invalidă răspunde `400`; resursa lipsă răspunde `404`. Parserul Express permite maximum 7 MiB pentru corpul JSON, care include overhead-ul Base64.

## Fișiere relevante

- `src/modules/resources/resources.routes.js`
- `src/modules/resources/resources.controller.js`
- `prisma/schema.prisma` — modelul `Resource`
