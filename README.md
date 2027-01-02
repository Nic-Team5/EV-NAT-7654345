# SITE: https://mateinteractiv.345747747.xyz
# MateInteractiv – antrenament interactiv la matematică

Aplicație web Node.js pentru învățat matematică prin exerciții interactive, pentru
**Evaluarea Națională (clasa a VIII-a)** și **Bacalaureat M1/M2**. Include **200 de exerciții**
în 12 seturi, cu verificare instantanee, indicii progresive și explicații pas cu pas.

## Funcționalități

- **Modul Învățare**: verifici fiecare răspuns pe loc (feedback instant), vezi răspunsul
  corect evidențiat, primești explicația completă și poți reîncerca exercițiile greșite.
- **Indicii progresive**: indiciile se afișează unul câte unul, doar cât ai nevoie.
- **Modul Simulare**: rezolvi tot setul ca la examen (fără indicii), apoi primești scorul
  și review-ul cu explicații pentru fiecare exercițiu.
- **Reia exercițiile greșite**: la finalul modului Învățare poți relua doar exercițiile
  la care ai greșit, până le stăpânești.
- Navigare pas cu pas cu indicatori de progres, scor live și salt rapid la orice exercițiu.
- Tipuri de exerciții: grilă (un răspuns / mai multe), adevărat/fals, răspuns scurt, numeric.
- API REST, autentificare, panou admin, **Firebase Firestore** pentru persistență.

## Conținut (seed.js)

| Materie | Seturi |
|---|---|
| Matematică – Evaluarea Națională | EN 2025 – Subiect oficial (Varianta 7), EN 2024 – Antrenament, Algebră (V–VIII), Geometrie (V–VIII) |
| Matematică – Bacalaureat M1 | Bac 2024 – Antrenament, Subiectul I (IX–X), Analiză matematică (XI–XII) |
| Matematică – Bacalaureat M2 | Bac 2024 – Antrenament, Subiectul I (IX–X), Matrice și determinanți (XI), Analiză (XI–XII), Combinatorică și binomul lui Newton |

Setul **EN 2025 – Subiect oficial (Varianta 7)** reproduce exercițiile reale de la
Evaluarea Națională 2025, proba de matematică (sursa: subiecte.edu.ro), adaptate la
formatul auto-corectabil; fiecare exercițiu menționează sursa în explicație.
Celelalte seturi sunt exerciții de antrenament aliniate programei școlare.

## Baza de date (Firebase Firestore)

Toate datele aplicației sunt stocate în Cloud Firestore, în colecțiile:

| Colecție | Câmpuri |
|---|---|
| `users` | `username` (unic), `password_hash`, `created_at` |
| `subjects` | `name`, `type`, `order` (ID document = cheia din seed, ex. `en`, `m1`, `m2`) |
| `exams` | `subject_id`, `title`, `year`, `order` (ID document = ex. `en-2025`) |
| `questions` | `exam_id`, `type`, `question`, `options` / `correct` / `hints` (ca șiruri JSON), `explanation`, `order` |
| `attempts` | `user_id` (sau `null` pentru anonim), `exam_id`, `answers` (JSON), `score`, `total`, `city` (opțional, detectat automat din IP la trimitere; IP-ul nu este salvat), `created_at` |

Accesul se face exclusiv din server, prin **Firebase Admin SDK** (`db.js`), folosind un cont
de serviciu. Clientul (browserul) nu citește/scrie direct în Firestore.

## Instalare și rulare

Cerințe: Node.js v18+ (recomandat v20, vezi `.node-version`), npm, un proiect Firebase cu
Firestore activat.

1. Instalează dependențele:

   ```bash
   npm install
   ```

2. Copiază `cp .env.example .env` și completează credențialele Firebase (contul de serviciu
   din Firebase Console → Project Settings → Service accounts → Generate new private key).
   `.env.example` descrie toate variantele de configurare: `FIREBASE_SERVICE_ACCOUNT` (JSON-ul
   complet), `FIREBASE_SERVICE_ACCOUNT_PATH` (calea către fișierul JSON) sau variabilele separate
   `FIREBASE_PROJECT_ID` / `FIREBASE_CLIENT_EMAIL` / `FIREBASE_PRIVATE_KEY`.

3. Pornește serverul:

   ```bash
   npm start             # http://localhost:3000
   ```

La prima pornire, dacă colecția `questions` este goală, banca de exerciții (3 materii,
12 seturi, 200 de exerciții) se încarcă automat în Firestore. O poți reîncărca și manual cu
`npm run seed` (rescrie `subjects`, `exams`, `questions` și șterge `users` / `attempts`).

Dezvoltare cu auto-restart: `npm run dev`. Verificare sintaxă: `npm test`.

## Deploy pe Render

Aplicația e pregătită pentru [Render](https://render.com) (Web Service, Node.js):
ascultă pe `PORT` din mediu, iar exercițiile se încarcă **automat** la prima pornire,
dacă baza de date e goală. Datele sunt păstrate în Firestore, deci nu se pierd la redeploy.

### Varianta 1 – Blueprint (recomandat)
1. Pune codul într-un repo GitHub (vezi mai jos).
2. În Render: **New → Blueprint**, conectează repo-ul. `render.yaml` din proiect
   configurează automat serviciul web (plan free, Node 20.20.2, `npm ci` + `npm start`).
3. La creare, completează variabilele de mediu: `ADMIN_USER`, `ADMIN_PASS` (altfel rămân
   credențialele implicite de dezvoltare `admin` / `parola123` — schimbă-le!) și
   `FIREBASE_SERVICE_ACCOUNT` (JSON-ul contului de serviciu).
   Alternativ, poți urca JSON-ul în Render ca **Secret File** (ex. la
   `/etc/secrets/firebase-service-account.json`) și seta `FIREBASE_SERVICE_ACCOUNT_PATH`.
4. **Apply** → după deploy primești URL-ul `https://mate-interactiv.onrender.com`.

### Varianta 2 – manual
1. **New → Web Service**, conectează repo-ul GitHub.
2. Setări: Runtime **Node**, Build Command `npm ci`, Start Command `npm start`,
   Plan **Free** (sau Starter).
3. Environment: `NODE_VERSION=20.20.2`, `ADMIN_USER`, `ADMIN_PASS`, `FIREBASE_SERVICE_ACCOUNT`.
4. **Create Web Service**.

### De știut pe planul free
- Datele (utilizatori, încercări, scoruri) sunt în Firestore și **nu se pierd** la redeploy.
- Serviciul **adoarme** după ~15 min de inactivitate; primul request ulterior
  durează ~30–60 s (cold start).
- Sesiunile admin/user sunt în memorie și se pierd la restart — normal pentru
  acest tip de aplicație.

### Securitate Firestore
Aplicația folosește Firestore doar din server, prin contul de serviciu (Admin SDK), care
ocolește regulile de securitate. Nu ai nevoie de reguli publice — poți lăsa Firestore în
modul „locked” (fără acces direct din browser). **Nu publica** JSON-ul contului de serviciu
în cod sau în client: pe Render setează-l doar ca variabilă de mediu/Secret File, iar local
ține-l în `.env` (ignorat de git).

### Pus codul pe GitHub
```bash
git add -A
git commit -m "Aplicație interactivă de matematică + configurare Render"
git push
```


## Endpoint-uri API

### Publice
- `GET /api/health` – stare server
- `GET /api/subjects` / `GET /api/subjects/:id` / `GET /api/subjects/:id/exams`
- `GET /api/exams/:examId` / `GET /api/exams/:examId/questions`
- `POST /api/questions/:id/check` – verificare instantanee (modul Învățare);
  primește `{ "answer": "[\"1\"]" }` și returnează `{ correct, correctAnswer, solution, explanation }`
- `POST /api/exams/:examId/attempts` – trimite o simulare completă
- `GET /api/attempts/:id` – detalii rezultat
- `GET /api/progress` – progres
- `GET /api/exams/:examId/tutor` – indiciile pentru fiecare exercițiu

### Autentificare
- `POST /api/auth/register`, `POST /api/auth/login`

### Admin (necesită autentificare)
- `GET /admin`, `GET /api/admin/stats`, `GET /api/admin/attempts`, `GET /api/admin/subjects`, `GET /api/admin/cities`

## Formatul răspunsurilor

Clientul trimite pentru fiecare întrebare un șir JSON cu un array de valori:
- `single` / `multiple`: indici 0-based din `options`, ex: `"[2]"`, `"[0,2]"`
- `boolean`: `"[true]"` / `"[false]"`
- `text`: `"[\"răspuns\"]"` (comparare fără majuscule)
- `number`: `"[42]"` (toleranță 0,001)

## Structură

```
server.js        – server Express + API + pagini EJS
db.js            – accesul la Firestore (utilizatori, materii, seturi, întrebări,
                   încercări, statistici, seed în loturi)
seed.js          – banca de exerciții (3 materii, 12 seturi, 200 exerciții)
views/           – șabloane EJS (index, exam interactiv, result, admin)
public/js/exam.js– logica modului Învățare/Simulare (feedback instant, indicii, progres)
public/css/      – stiluri
```

## Licență

MIT
