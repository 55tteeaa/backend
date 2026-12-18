# Autentificare și autorizare

## Înregistrare

`POST /api/auth/register` primește:

```json
{
  "name": "Nume utilizator",
  "email": "nume@student.usv.ro",
  "department": "Departament",
  "password": "minimum-12-caractere"
}
```

Serverul normalizează e-mailul (trim și lowercase), validează numele, departamentul și parola și acceptă numai domeniul `@student.usv.ro`. Rolul este atribuit server-side ca `STUDENT`; payload-ul nu poate solicita rol de administrator. Succesul întoarce `201` cu `{ token, user }`. E-mailul duplicat întoarce `409`.

Înregistrarea nu verifică proprietatea adresei prin e-mail. Restricția domeniului nu dovedește că solicitantul deține contul.

## Login și utilizator curent

`POST /api/auth/login` primește `{ email, password }`. Emailul este normalizat. Dacă datele sunt corecte, serverul returnează `{ token, user }`; răspunsul public nu include hash-ul parolei.

JWT-ul este semnat HS256, expiră în 8 ore și conține identificatorul utilizatorului. `GET /api/auth/me` validează tokenul și returnează utilizatorul curent fără hash.

Clientul trimite tokenul în antet:

```text
Authorization: Bearer <token>
```

Middleware-ul `authenticate` verifică algoritmul HS256, reîncarcă utilizatorul din DB la fiecare cerere și atașează `req.user`. Astfel, rolul și starea contului folosite de middleware provin din DB, nu sunt acceptate ca autoritative din payload-ul JWT.

## Parole

- Lungime acceptată: 12–256 caractere.
- Hash: scrypt din `node:crypto`, salt aleator de 16 bytes, parametrii `N=16384`, `r=8`, `p=1`, cheie de 64 bytes.
- Verificarea hash-ului folosește `timingSafeEqual`.
- Formatul serializat identifică algoritmul și parametrii, astfel încât format necunoscut sau malformat este respins.
- Parolele nu se păstrează în clar în DB, cu excepția parolei demo prezentate doar ca intrare publică și hash-uite la seed.

## Autorizare pe rol

`requireAdmin` cere `req.user.role === "ADMIN"`; altfel întoarce `403`. Se folosește după `authenticate` pe endpoint-urile de administrare a resurselor, cererilor și utilizatorilor. Verificarea rolului trebuie păstrată în API, chiar dacă frontend-ul ascunde pagina.

## Schimbare/resetare parolă

### Schimbare proprie

`POST /api/auth/change-password` primește `{ currentPassword, newPassword }`. Serverul verifică parola curentă, cere o parolă nouă validă și diferită și setează `mustChangePassword=false`.

### Parolă temporară emisă de administrator

`POST /api/auth/users/:id/reset-password`:

- nu permite resetarea propriului cont prin această rută;
- generează o parolă aleatorie temporară;
- setează hash-ul și `mustChangePassword=true`;
- returnează parola temporară o singură dată în răspuns.

Adminul trebuie să o transmită utilizatorului printr-un canal sigur. Nu există email de resetare.

### Impunere schimbare

Dacă `mustChangePassword=true`, middleware-ul respinge endpoint-urile protejate cu `403`, exceptând `GET /api/auth/me` și `POST /api/auth/change-password`. Frontend-ul redirecționează utilizatorul la ecranul forțat de schimbare.

## Secret JWT și demo

`JWT_SECRET` trebuie să aibă minimum 32 bytes. `src/index.js` oprește pornirea dacă secretul lipsește sau este prea scurt. Scriptul de pornire pentru Compose local poate genera un secret efemer; toate JWT-urile emise devin invalide la restart cu alt secret.

Compose-ul local de demo poate folosi o parolă publică pentru administrator și forțează schimbarea la primul login. Datele demo sunt numai pentru dezvoltare locală, nu pentru expunere publică. Pentru detaliile exacte de pornire și credentiale, consultă README-urile rădăcină și backend.

## Limite cunoscute

- Nu există rate limiting partajat pentru login/înregistrare.
- Nu există verificare e-mail, SSO sau resetare automată prin e-mail.
- JWT-ul nu este revocat individual la logout; logout-ul frontend șterge copia locală.
- `localStorage` și secretul efemer sunt compromisuri de demo; un deployment public necesită HTTPS, secret persistent gestionat sigur și evaluare suplimentară.
