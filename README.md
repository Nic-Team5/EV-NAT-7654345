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
- API REST, autentificare, panou admin, SQLite pentru persistență.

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

## Instalare și rulare

Cerințe: Node.js v14+ (recomandat v18+), npm.

```bash
npm install
cp env.example .env   # opțional: PORT, DB_PATH, ADMIN_USER, ADMIN_PASS
npm run seed          # încarcă cele 200 de exerciții în baza de date
npm start             # http://localhost:3000
```

Dezvoltare cu auto-restart: `npm run dev`. Verificare sintaxă: `npm test`.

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
- `GET /admin`, `GET /api/admin/stats`, `GET /api/admin/attempts`, `GET /api/admin/subjects`

## Formatul răspunsurilor

Clientul trimite pentru fiecare întrebare un șir JSON cu un array de valori:
- `single` / `multiple`: indici 0-based din `options`, ex: `"[2]"`, `"[0,2]"`
- `boolean`: `"[true]"` / `"[false]"`
- `text`: `"[\"răspuns\"]"` (comparare fără majuscule)
- `number`: `"[42]"` (toleranță 0,001)

## Structură

```
server.js        – server Express + API + pagini EJS
db.js            – SQLite (schema + wrapper-e Promise)
seed.js          – banca de exerciții (3 materii, 12 seturi, 200 exerciții)
views/           – șabloane EJS (index, exam interactiv, result, admin)
public/js/exam.js– logica modului Învățare/Simulare (feedback instant, indicii, progres)
public/css/      – stiluri
```

## Licență

MIT
