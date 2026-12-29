const db = require('./db');

// Aplicație de antrenament la matematică: Evaluarea Națională + Bacalaureat M1/M2.
// Setul „EN 2025 – Subiect oficial (Varianta 7)” reproduce exercițiile reale de la
// Evaluarea Națională 2025 (sursa: subiecte.edu.ro), adaptate la formatul auto-corectabil.
// Celelalte seturi sunt exerciții de antrenament aliniate programei școlare.

const SUBJECTS = [
  { key: 'en', name: 'Matematică – Evaluarea Națională', type: 'evaluare-nationala' },
  { key: 'm1', name: 'Matematică – Bacalaureat M1', type: 'bacalaureat' },
  { key: 'm2', name: 'Matematică – Bacalaureat M2', type: 'bacalaureat' }
];

const EXAMS = [
  { key: 'en-2025', subject: 'en', title: 'EN 2025 – Subiect oficial (Varianta 7)', year: 2025, tag: 'oficial' },
  { key: 'en-2024', subject: 'en', title: 'EN 2024 – Antrenament', year: 2024, tag: 'antrenament' },
  { key: 'en-algebra', subject: 'en', title: 'Antrenament: Algebră (clasele V–VIII)', year: null, tag: 'topic' },
  { key: 'en-geometrie', subject: 'en', title: 'Antrenament: Geometrie (clasele V–VIII)', year: null, tag: 'topic' },
  { key: 'm1-2024', subject: 'm1', title: 'Bac 2024 M1 – Antrenament', year: 2024, tag: 'antrenament' },
  { key: 'm1-s1', subject: 'm1', title: 'Bac M1 – Subiectul I (clasele IX–X)', year: null, tag: 'topic' },
  { key: 'm1-analiza', subject: 'm1', title: 'Bac M1 – Analiză matematică (XI–XII)', year: null, tag: 'topic' },
  { key: 'm2-2024', subject: 'm2', title: 'Bac 2024 M2 – Antrenament', year: 2024, tag: 'antrenament' },
  { key: 'm2-s1', subject: 'm2', title: 'Bac M2 – Subiectul I (clasele IX–X)', year: null, tag: 'topic' },
  { key: 'm2-algebra', subject: 'm2', title: 'Bac M2 – Matrice și determinanți (XI)', year: null, tag: 'topic' },
  { key: 'm2-analiza', subject: 'm2', title: 'Bac M2 – Analiză matematică (XI–XII)', year: null, tag: 'topic' },
  { key: 'm2-combinatorica', subject: 'm2', title: 'Bac M2 – Combinatorică și binomul lui Newton', year: null, tag: 'topic' }
];

// Tipuri de întrebări și formatul `correct`:
//  single / multiple: indici (0-based) din `options`
//  boolean: true / false
//  text: răspunsul exact (fără diferențiere de majuscule)
//  number: valoarea numerică
// `hints` = indicii progresive (afișate unul câte unul în modul Învățare).
const QUESTIONS = [
  // ===== EN 2025 – Subiect oficial (Varianta 7) =====
  {
    exam: 'en-2025', type: 'single',
    question: 'Rezultatul calculului 4 + 12 : 2 este egal cu:',
    options: ['6', '8', '10', '12'], correct: [2],
    hints: ['Împărțirea se efectuează înaintea adunării.', '12 : 2 = 6, apoi adună 4.'],
    explanation: '12 : 2 = 6, apoi 4 + 6 = 10. (Sursă: EN 2025, Varianta 7, Subiectul I, ex. 1)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Știind că a/2 = 2/3, atunci a/4 este egal cu:',
    options: ['1/3', '4/3', '2', '3'], correct: [0],
    hints: ['Din a/2 = 2/3 rezultă a = 2 · 2/3 = 4/3.', 'Împarte valoarea lui a la 4.'],
    explanation: 'a = 4/3, deci a/4 = (4/3) : 4 = 1/3. (Sursă: EN 2025, Varianta 7, Subiectul I, ex. 2)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Produsul numerelor −2 și 5 este egal cu:',
    options: ['−10', '−3', '3', '10'], correct: [0],
    hints: ['Produsul unui număr negativ cu unul pozitiv este negativ.'],
    explanation: '(−2) · 5 = −10. (Sursă: EN 2025, Varianta 7, Subiectul I, ex. 3)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Soluția ecuației 6x − 2 = 1 este numărul:',
    options: ['−1/3', '−1/2', '1/3', '1/2'], correct: [3],
    hints: ['Adună 2 în ambii membri: 6x = 3.', 'Împarte la 6 și simplifică fracția.'],
    explanation: '6x = 3, deci x = 3/6 = 1/2. (Sursă: EN 2025, Varianta 7, Subiectul I, ex. 4)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Punctul B este mijlocul segmentului AC, iar punctul D este simetricul punctului B față de C. Știind că AD = 12 cm, lungimea segmentului AC este egală cu:',
    options: ['3 cm', '4 cm', '6 cm', '8 cm'], correct: [3],
    hints: ['Notează AC = x. Atunci AB = BC = x/2, iar CD = CB = x/2.', 'AD = AC + CD = x + x/2 = 3x/2 = 12.'],
    explanation: 'Din 3x/2 = 12 rezultă x = 8 cm. (Sursă: EN 2025, Varianta 7, Subiectul II, ex. 1)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Unghiurile adiacente AOB și BOC au ∢BOC = 2·∢AOB și ∢AOC = 120°. Semidreapta OM este bisectoarea unghiului BOC. Măsura unghiului AOM este egală cu:',
    options: ['30°', '40°', '60°', '80°'], correct: [3],
    hints: ['∢AOB + ∢BOC = 120° și ∢BOC = 2·∢AOB, deci ∢AOB = 40° și ∢BOC = 80°.', '∢BOM = ∢BOC : 2 = 40°, iar ∢AOM = ∢AOB + ∢BOM.'],
    explanation: '∢AOM = 40° + 40° = 80°. (Sursă: EN 2025, Varianta 7, Subiectul II, ex. 2)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Triunghiul ABC este isoscel cu ∢BAC = 120°. Punctul E aparține segmentului BC astfel încât CE = 4 cm, iar dreptele AB și AE sunt perpendiculare. Lungimea segmentului BC este egală cu:',
    options: ['16 cm', '12 cm', '8 cm', '6 cm'], correct: [1],
    hints: ['∢ABC = ∢ACB = 30°. În triunghiul AEC, ∢AEC = 120°, deci ∢EAC = 30° și AE = EC = 4 cm.', 'În triunghiul dreptunghic BAE (∢BAE = 90°, ∢B = 30°), BE = 2·AE = 8 cm.'],
    explanation: 'BC = BE + EC = 8 + 4 = 12 cm. (Sursă: EN 2025, Varianta 7, Subiectul II, ex. 3)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Dreptunghiul ABCD are AB = 3·BC și perimetrul egal cu 32 cm. Aria dreptunghiului ABCD este egală cu:',
    options: ['16 cm²', '32 cm²', '48 cm²', '64 cm²'], correct: [2],
    hints: ['Notează BC = x; atunci AB = 3x și 2(x + 3x) = 32.', 'Rezultă x = 4 cm și AB = 12 cm; aria = AB · BC.'],
    explanation: 'BC = 4 cm, AB = 12 cm, aria = 12 · 4 = 48 cm². (Sursă: EN 2025, Varianta 7, Subiectul II, ex. 4)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Triunghiul echilateral ABC este înscris în cercul de centru O. Punctul D aparține arcului mic BC. Măsura unghiului BDC este egală cu:',
    options: ['60°', '90°', '120°', '150°'], correct: [2],
    hints: ['Patrulaterul ABDC este inscriptibil, deci unghiurile opuse sunt suplementare.', '∢BAC = 60° (triunghi echilateral).'],
    explanation: '∢BDC = 180° − ∢BAC = 180° − 60° = 120°. (Sursă: EN 2025, Varianta 7, Subiectul II, ex. 5)'
  },
  {
    exam: 'en-2025', type: 'single',
    question: 'Conul circular drept are secțiunea axială triunghiul echilateral VAB, cu AB = 6 cm. Aria laterală a conului este egală cu:',
    options: ['18π cm²', '27π cm²', '36π cm²', '54π cm²'], correct: [0],
    hints: ['Raza bazei r = AB : 2 = 3 cm, iar generatoarea g = VA = 6 cm.', 'Aria laterală = π · r · g.'],
    explanation: 'A_l = π · 3 · 6 = 18π cm². (Sursă: EN 2025, Varianta 7, Subiectul II, ex. 6)'
  },
  {
    exam: 'en-2025', type: 'boolean',
    question: 'Prețul unui pix este egal cu 75% din prețul unui caiet. Este posibil ca prețul a opt pixuri să fie egal cu prețul a cinci caiete?',
    correct: false,
    hints: ['Notează prețul unui caiet cu c; atunci un pix costă 0,75c.', 'Compară 8 · 0,75c cu 5c.'],
    explanation: '8 pixuri costă 8 · 0,75c = 6c ≠ 5c, deci nu este posibil. (Sursă: EN 2025, Varianta 7, Subiectul III, ex. 1a)'
  },
  {
    exam: 'en-2025', type: 'number',
    question: 'Prețul unui pix este 75% din prețul unui caiet, iar prețul unui creion este 40% din prețul unui pix. Ana a plătit pentru trei caiete, patru pixuri și cinci creioane suma de 45 de lei. Determină prețul unui caiet (în lei).',
    correct: 6,
    hints: ['Notând prețul caietului cu c: pixul = 0,75c, creionul = 0,4 · 0,75c = 0,3c.', '3c + 4 · 0,75c + 5 · 0,3c = 7,5c = 45.'],
    explanation: '7,5c = 45, deci c = 6 lei. (Sursă: EN 2025, Varianta 7, Subiectul III, ex. 1b)'
  },
  {
    exam: 'en-2025', type: 'number',
    question: 'Se consideră funcția f: ℝ → ℝ, f(x) = 2x − 4. Calculează f(2) − f(0).',
    correct: 4,
    hints: ['f(2) = 2 · 2 − 4 = 0.', 'f(0) = 2 · 0 − 4 = −4.'],
    explanation: 'f(2) − f(0) = 0 − (−4) = 4. (Sursă: EN 2025, Varianta 7, Subiectul III, ex. 3a)'
  },
  {
    exam: 'en-2025', type: 'number',
    question: 'Cubul ABCDA′B′C′D′ are muchia AB = 8 cm. Calculează volumul cubului (în cm³).',
    correct: 512,
    hints: ['Volumul cubului este latura la puterea a treia.'],
    explanation: 'V = 8³ = 512 cm³. (Sursă: EN 2025, Varianta 7, Subiectul III, ex. 6a)'
  },

  // ===== EN 2024 – Antrenament =====
  {
    exam: 'en-2024', type: 'single',
    question: 'Care este valoarea expresiei 3 + 4 × 5?',
    options: ['35', '23', '21', '19'], correct: [1],
    hints: ['Înmulțirea se face înaintea adunării.'],
    explanation: '4 × 5 = 20, apoi 3 + 20 = 23.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Cât este 15% din 200?',
    options: ['15', '20', '30', '35'], correct: [2],
    hints: ['15% din 200 = 15 × 200 / 100.'],
    explanation: '15% din 200 este 0,15 × 200 = 30.'
  },
  {
    exam: 'en-2024', type: 'boolean',
    question: 'Numărul 91 este număr prim.',
    correct: false,
    hints: ['Încearcă împărțirea la 7.'],
    explanation: '91 = 7 × 13, deci nu este număr prim.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Care este perimetrul unui pătrat cu latura de 7 cm?',
    options: ['14 cm', '21 cm', '28 cm', '49 cm'], correct: [2],
    hints: ['Perimetrul pătratului este 4 × latura.'],
    explanation: 'P = 4 × 7 cm = 28 cm. (49 cm² este aria, nu perimetrul.)'
  },
  {
    exam: 'en-2024', type: 'number',
    question: 'Câte grade măsoară un unghi drept?',
    correct: 90,
    hints: ['Un unghi drept este jumătate dintr-un unghi alungit.'],
    explanation: 'Unghiul drept măsoară 90°.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Care este rezultatul calculului (−3) × (−4)?',
    options: ['−12', '12', '−7', '7'], correct: [1],
    hints: ['Produsul a două numere negative este pozitiv.'],
    explanation: 'Semnele minus se anulează, deci (−3) × (−4) = 12.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Rezultatul calculului 20 − 20 : 4 este:',
    options: ['0', '5', '15', '16'], correct: [2],
    hints: ['Împărțirea are prioritate față de scădere.'],
    explanation: '20 : 4 = 5, apoi 20 − 5 = 15.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Dacă 5x = 45, atunci x este:',
    options: ['5', '8', '9', '40'], correct: [2],
    hints: ['Împarte ambii membri la 5.'],
    explanation: 'x = 45 : 5 = 9.'
  },
  {
    exam: 'en-2024', type: 'number',
    question: 'Calculează 2⁵.',
    correct: 32,
    hints: ['2⁵ = 2 · 2 · 2 · 2 · 2.'],
    explanation: '2⁵ = 32.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Cel mai mare divizor comun al numerelor 24 și 36 este:',
    options: ['6', '8', '12', '18'], correct: [2],
    hints: ['24 = 2³ · 3, 36 = 2² · 3².', 'Ia factorii comuni la puterea cea mai mică: 2² · 3.'],
    explanation: 'cmmdc(24, 36) = 2² · 3 = 12.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Cel mai mic multiplu comun al numerelor 6 și 8 este:',
    options: ['12', '24', '48', '2'], correct: [1],
    hints: ['6 = 2 · 3, 8 = 2³.', 'Ia toți factorii la puterea cea mai mare: 2³ · 3.'],
    explanation: 'cmmmc(6, 8) = 2³ · 3 = 24.'
  },
  {
    exam: 'en-2024', type: 'boolean',
    question: 'Numărul 0,25 este egal cu fracția 1/4.',
    correct: true,
    hints: ['0,25 = 25/100; simplifică prin 25.'],
    explanation: '25/100 = 1/4, deci 0,25 = 1/4.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Media aritmetică a numerelor 7, 9 și 11 este:',
    options: ['8', '9', '10', '27'], correct: [1],
    hints: ['Adună numerele și împarte la câte sunt.'],
    explanation: '(7 + 9 + 11) : 3 = 27 : 3 = 9.'
  },
  {
    exam: 'en-2024', type: 'number',
    question: 'Un produs costă 80 de lei și se ieftinește cu 25%. Care este noul preț (în lei)?',
    correct: 60,
    hints: ['Ieftinirea este 25% din 80 = 20 lei.', 'Scade reducerea din prețul inițial.'],
    explanation: '80 − 20 = 60 lei (sau 80 · 0,75 = 60).'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Soluția ecuației 3(x − 1) = 12 este:',
    options: ['x = 3', 'x = 4', 'x = 5', 'x = 13/3'], correct: [2],
    hints: ['Împarte ambii membri la 3: x − 1 = 4.'],
    explanation: 'x − 1 = 4, deci x = 5.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Aria unui triunghi cu baza de 10 cm și înălțimea de 6 cm este:',
    options: ['60 cm²', '30 cm²', '16 cm²', '36 cm²'], correct: [1],
    hints: ['Aria triunghiului = (bază × înălțime) : 2.'],
    explanation: 'A = (10 · 6) : 2 = 30 cm².'
  },
  {
    exam: 'en-2024', type: 'number',
    question: 'Câte grade are suma măsurilor unghiurilor unui triunghi?',
    correct: 180,
    hints: ['Este o proprietate fundamentală a triunghiului.'],
    explanation: 'Suma unghiurilor unui triunghi este 180°.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Într-un triunghi dreptunghic, catetele au 3 cm și 4 cm. Ipotenuza are:',
    options: ['5 cm', '6 cm', '7 cm', '√7 cm'], correct: [0],
    hints: ['Teorema lui Pitagora: ip² = 3² + 4².'],
    explanation: 'ip² = 9 + 16 = 25, deci ip = 5 cm.'
  },
  {
    exam: 'en-2024', type: 'boolean',
    question: 'Diagonalele unui romb sunt perpendiculare.',
    correct: true,
    hints: ['Este o proprietate caracteristică rombului.'],
    explanation: 'În orice romb, diagonalele sunt perpendiculare și se înjumătățesc.'
  },
  {
    exam: 'en-2024', type: 'single',
    question: 'Volumul unui cub cu muchia de 3 cm este:',
    options: ['9 cm³', '18 cm³', '27 cm³', '54 cm³'], correct: [2],
    hints: ['Volumul cubului = muchie³.'],
    explanation: 'V = 3³ = 27 cm³.'
  },

  // ===== Antrenament: Algebră (clasele V–VIII) =====
  {
    exam: 'en-algebra', type: 'number',
    question: 'Calculează: 125 + 375.',
    correct: 500,
    hints: ['125 + 375 = 125 + 300 + 75.'],
    explanation: '125 + 375 = 500.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Rezultatul calculului 2 + 3 · 4² este:',
    options: ['80', '50', '100', '26'], correct: [1],
    hints: ['Ridică la putere mai întâi: 4² = 16.', 'Apoi înmulțește: 3 · 16 = 48, și adună 2.'],
    explanation: '2 + 3 · 16 = 2 + 48 = 50.'
  },
  {
    exam: 'en-algebra', type: 'number',
    question: 'Calculează 7² − 5².',
    correct: 24,
    hints: ['7² = 49 și 5² = 25.', 'Poți folosi și formula a² − b² = (a − b)(a + b).'],
    explanation: '49 − 25 = 24 (sau (7 − 5)(7 + 5) = 2 · 12 = 24).'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Descompunerea în factori primi a numărului 180 este:',
    options: ['2² · 3² · 5', '2 · 3 · 5²', '2³ · 3 · 5', '2² · 3 · 5²'], correct: [0],
    hints: ['180 = 18 · 10 = (2 · 9) · (2 · 5).'],
    explanation: '180 = 2² · 3² · 5.'
  },
  {
    exam: 'en-algebra', type: 'boolean',
    question: 'Numărul 2024 este divizibil cu 4.',
    correct: true,
    hints: ['Un număr este divizibil cu 4 dacă ultimele două cifre formează un număr divizibil cu 4.'],
    explanation: '24 este divizibil cu 4, deci 2024 este divizibil cu 4 (2024 = 4 · 506).'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Cât este 3/4 + 1/4?',
    options: ['1', '3/8', '4/8', '2'], correct: [0],
    hints: ['Fracțiile au același numitor: adună numărătorii.'],
    explanation: '3/4 + 1/4 = 4/4 = 1.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Rezultatul calculului 2/3 · 9/4 este:',
    options: ['3/2', '2/3', '18/7', '6/7'], correct: [0],
    hints: ['Înmulță numărătorii și numitorii: (2 · 9)/(3 · 4).', 'Simplifică fracția 18/12.'],
    explanation: '18/12 = 3/2.'
  },
  {
    exam: 'en-algebra', type: 'number',
    question: 'Scrie fracția 3/5 sub formă zecimală.',
    correct: 0.6,
    hints: ['3/5 = 6/10.'],
    explanation: '3/5 = 0,6.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Dintre numerele −5, −2, 0, 3, cel mai mic este:',
    options: ['−5', '−2', '0', '3'], correct: [0],
    hints: ['Pe axa numerelor, cel mai mic este cel mai din stânga.'],
    explanation: '−5 < −2 < 0 < 3, deci cel mai mic este −5.'
  },
  {
    exam: 'en-algebra', type: 'number',
    question: 'Calculează |−7| + |3|.',
    correct: 10,
    hints: ['Modulul unui număr este distanța până la 0, mereu nenegativă.'],
    explanation: '|−7| + |3| = 7 + 3 = 10.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: '(−2)³ este egal cu:',
    options: ['−8', '8', '−6', '6'], correct: [0],
    hints: ['O putere impară a unui număr negativ rămâne negativă.'],
    explanation: '(−2)³ = −8.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Soluția ecuației 2x + 5 = x + 9 este:',
    options: ['x = 2', 'x = 4', 'x = 7', 'x = 14'], correct: [1],
    hints: ['Scade x din ambii membri: x + 5 = 9.'],
    explanation: 'x = 9 − 5 = 4.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Mulțimea soluțiilor inecuației 2x ≤ 6 este:',
    options: ['(−∞, 3]', '[3, +∞)', '(−∞, 3)', '(3, +∞)'], correct: [0],
    hints: ['Împarte la 2 (pozitiv, sensul se păstrează): x ≤ 3.'],
    explanation: 'x ≤ 3, deci soluțiile formează intervalul (−∞, 3].'
  },
  {
    exam: 'en-algebra', type: 'number',
    question: 'Dacă x/3 = 4/6, atunci x este:',
    correct: 2,
    hints: ['Simplifică 4/6 = 2/3.', 'x/3 = 2/3, deci x = 2.'],
    explanation: 'x = 3 · 4/6 = 2.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: '15% din 60 este:',
    options: ['6', '9', '12', '15'], correct: [1],
    hints: ['10% din 60 = 6, iar 5% din 60 = 3.'],
    explanation: '15% din 60 = 6 + 3 = 9.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Un număr se mărește cu 20%. Factorul cu care se înmulțește numărul este:',
    options: ['1,2', '0,2', '1,02', '20'], correct: [0],
    hints: ['Mărirea cu 20% înseamnă 100% + 20% = 120%.'],
    explanation: '120% = 1,2.'
  },
  {
    exam: 'en-algebra', type: 'boolean',
    question: '√49 = 7.',
    correct: true,
    hints: ['7 · 7 = 49.'],
    explanation: '7² = 49, deci √49 = 7.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: '√50 simplificat este:',
    options: ['5√2', '2√5', '25√2', '10√5'], correct: [0],
    hints: ['50 = 25 · 2, iar 25 este pătrat perfect.'],
    explanation: '√50 = √(25 · 2) = 5√2.'
  },
  {
    exam: 'en-algebra', type: 'number',
    question: 'Suma a două numere este 30, iar unul este cu 6 mai mare decât celălalt. Care este numărul mai mic?',
    correct: 12,
    hints: ['Notează numărul mic cu x; celălalt este x + 6.', 'x + (x + 6) = 30.'],
    explanation: '2x + 6 = 30 → 2x = 24 → x = 12.'
  },
  {
    exam: 'en-algebra', type: 'single',
    question: 'Media aritmetică a numerelor 4, 8, 12, 16 este:',
    options: ['8', '10', '12', '40'], correct: [1],
    hints: ['Suma este 40; împarte la 4.'],
    explanation: '40 : 4 = 10.'
  },

  // ===== Antrenament: Geometrie (clasele V–VIII) =====
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Un unghi are măsura de 35°. Complementul său (în grade) este:',
    correct: 55,
    hints: ['Două unghiuri complementare au suma 90°.'],
    explanation: '90° − 35° = 55°.'
  },
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Suplementul unghiului de 110° (în grade) este:',
    correct: 70,
    hints: ['Două unghiuri suplementare au suma 180°.'],
    explanation: '180° − 110° = 70°.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Două unghiuri opuse la vârf sunt:',
    options: ['congruente', 'complementare', 'suplementare', 'adiacente'], correct: [0],
    hints: ['Se formează când două drepte se intersectează.'],
    explanation: 'Unghiurile opuse la vârf au aceeași măsură, deci sunt congruente.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Într-un triunghi, două unghiuri au 50° și 60°. Al treilea are:',
    options: ['60°', '70°', '80°', '110°'], correct: [1],
    hints: ['Suma unghiurilor triunghiului este 180°.'],
    explanation: '180° − 50° − 60° = 70°.'
  },
  {
    exam: 'en-geometrie', type: 'boolean',
    question: 'Un triunghi poate avea două unghiuri obtuze.',
    correct: false,
    hints: ['Un unghi obtuz are peste 90°; suma celor trei unghiuri este 180°.'],
    explanation: 'Două unghiuri obtuze ar depăși împreună 180°, imposibil într-un triunghi.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Triunghiul cu toate laturile de 5 cm este:',
    options: ['scalen', 'echilateral', 'dreptunghic', 'obtuzunghic'], correct: [1],
    hints: ['Toate laturile egale și toate unghiurile de 60°.'],
    explanation: 'Un triunghi cu trei laturi congruente este echilateral.'
  },
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Aria unui pătrat cu latura de 9 cm (în cm²) este:',
    correct: 81,
    hints: ['Aria pătratului = latura².'],
    explanation: 'A = 9² = 81 cm².'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Perimetrul unui dreptunghi cu lungimea 8 cm și lățimea 5 cm este:',
    options: ['13 cm', '26 cm', '40 cm', '21 cm'], correct: [1],
    hints: ['P = 2 · (lungime + lățime).'],
    explanation: 'P = 2 · (8 + 5) = 26 cm. (40 cm² este aria.)'
  },
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Aria unui dreptunghi cu dimensiunile 7 cm și 6 cm (în cm²) este:',
    correct: 42,
    hints: ['Aria dreptunghiului = lungime × lățime.'],
    explanation: 'A = 7 · 6 = 42 cm².'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Într-un triunghi dreptunghic cu ipotenuza 13 cm și o catetă 5 cm, cealaltă catetă are:',
    options: ['8 cm', '12 cm', '√194 cm', '10 cm'], correct: [1],
    hints: ['Pitagora: cateta² = 13² − 5².'],
    explanation: '169 − 25 = 144, deci cateta = 12 cm.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Linia mijlocie într-un triunghi este paralelă cu a treia latură și are lungimea:',
    options: ['egală cu jumătate din a treia latură', 'egală cu a treia latură', 'dublul celei de-a treia laturi', 'un sfert din a treia latură'], correct: [0],
    hints: ['Unește mijloacele a două laturi.'],
    explanation: 'Linia mijlocie este paralelă cu a treia latură și egală cu jumătatea ei.'
  },
  {
    exam: 'en-geometrie', type: 'boolean',
    question: 'Într-un paralelogram, diagonalele se înjumătățesc.',
    correct: true,
    hints: ['Este o proprietate fundamentală a paralelogramului.'],
    explanation: 'Diagonalele unui paralelogram se intersectează în mijlocul fiecăreia.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Suma măsurilor unghiurilor unui patrulater convex este:',
    options: ['180°', '270°', '360°', '540°'], correct: [2],
    hints: ['Un patrulater se împarte în două triunghiuri printr-o diagonală.'],
    explanation: '2 · 180° = 360°.'
  },
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Fiecare unghi al unui hexagon regulat are măsura (în grade):',
    correct: 120,
    hints: ['Suma unghiurilor unui hexagon este (6 − 2) · 180° = 720°.', 'Împarte la 6 unghiuri egale.'],
    explanation: '720° : 6 = 120°.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Aria unui cerc cu raza 3 cm este:',
    options: ['6π cm²', '9π cm²', '3π cm²', '12π cm²'], correct: [1],
    hints: ['Aria cercului = π · r².'],
    explanation: 'A = π · 3² = 9π cm².'
  },
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Lungimea cercului cu raza 5 cm este k·π cm. Scrie valoarea lui k.',
    correct: 10,
    hints: ['Lungimea cercului = 2 · π · r.'],
    explanation: 'L = 2π · 5 = 10π cm, deci k = 10.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Aria laterală a unui cub cu muchia 4 cm este:',
    options: ['64 cm²', '96 cm²', '16 cm²', '24 cm²'], correct: [0],
    hints: ['Aria laterală = 4 fețe laterale, fiecare cu aria muchie².'],
    explanation: 'A_l = 4 · 4² = 64 cm². (96 cm² este aria totală.)'
  },
  {
    exam: 'en-geometrie', type: 'number',
    question: 'Volumul unui paralelipiped dreptunghic cu dimensiunile 2 cm, 3 cm și 5 cm (în cm³) este:',
    correct: 30,
    hints: ['V = lungime · lățime · înălțime.'],
    explanation: 'V = 2 · 3 · 5 = 30 cm³.'
  },
  {
    exam: 'en-geometrie', type: 'boolean',
    question: 'Un romb cu un unghi drept este pătrat.',
    correct: true,
    hints: ['Romb + un unghi drept → toate unghiurile drepte.'],
    explanation: 'Un romb are toate laturile egale; dacă un unghi este drept, toate sunt drepte, deci este pătrat.'
  },
  {
    exam: 'en-geometrie', type: 'single',
    question: 'Înălțimea unui triunghi echilateral cu latura 6 cm este:',
    options: ['3√3 cm', '6√3 cm', '3 cm', '√3 cm'], correct: [0],
    hints: ['Înălțimea triunghiului echilateral = latura · √3 / 2.'],
    explanation: 'h = 6 · √3/2 = 3√3 cm.'
  },

  // ===== Bac 2024 M1 – Antrenament =====
  {
    exam: 'm1-2024', type: 'single',
    question: 'Care este soluția ecuației 2x + 6 = 14?',
    options: ['x = 3', 'x = 4', 'x = 5', 'x = 10'], correct: [1],
    hints: ['Scade 6 din ambii membri, apoi împarte la 2.'],
    explanation: '2x = 8, deci x = 4.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Cât este 2³ + 1?',
    options: ['7', '8', '9', '10'], correct: [2],
    hints: ['2³ = 2 × 2 × 2.'],
    explanation: '2³ = 8, iar 8 + 1 = 9.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Care este mulțimea soluțiilor inecuației x − 2 > 0?',
    options: ['(−∞, 2)', '(2, +∞)', '(−∞, 2]', '[2, +∞)'], correct: [1],
    hints: ['Adună 2 în ambii membri.'],
    explanation: 'x > 2, deci soluțiile formează intervalul (2, +∞).'
  },
  {
    exam: 'm1-2024', type: 'number',
    question: 'Câte soluții reale are ecuația x² = −1?',
    correct: 0,
    hints: ['Pătratul unui număr real nu este negativ.'],
    explanation: 'Pătratul oricărui număr real este cel puțin 0, deci ecuația nu are soluții reale.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Care este suma primelor trei numere naturale impare nenule?',
    options: ['6', '8', '9', '12'], correct: [2],
    hints: ['Primele numere impare sunt 1, 3, 5.'],
    explanation: '1 + 3 + 5 = 9.'
  },
  {
    exam: 'm1-2024', type: 'boolean',
    question: 'Funcția f(x) = 2x + 1 este strict crescătoare pe ℝ.',
    correct: true,
    hints: ['Verifică semnul coeficientului lui x.'],
    explanation: 'Coeficientul lui x este 2 > 0, deci funcția este strict crescătoare.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Dacă f(x) = x² − 3x, atunci f(2) este:',
    options: ['−2', '2', '−10', '10'], correct: [0],
    hints: ['Înlocuiește x cu 2: 2² − 3 · 2.'],
    explanation: 'f(2) = 4 − 6 = −2.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Soluția ecuației 2ˣ = 8 este:',
    options: ['x = 2', 'x = 3', 'x = 4', 'x = 8'], correct: [1],
    hints: ['Scrie 8 ca putere a lui 2: 8 = 2³.'],
    explanation: '2ˣ = 2³, deci x = 3.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'log₂ 16 este egal cu:',
    options: ['2', '4', '8', '16'], correct: [1],
    hints: ['16 = 2⁴.'],
    explanation: 'log₂ 16 = 4.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'sin 30° + cos 60° este egal cu:',
    options: ['1', '1/2', '√3/2', '0'], correct: [0],
    hints: ['sin 30° = 1/2 și cos 60° = 1/2.'],
    explanation: '1/2 + 1/2 = 1.'
  },
  {
    exam: 'm1-2024', type: 'number',
    question: 'Al cincilea termen al progresiei aritmetice cu a₁ = 2 și rația r = 3 este:',
    correct: 14,
    hints: ['aₙ = a₁ + (n − 1) · r.', 'a₅ = 2 + 4 · 3.'],
    explanation: 'a₅ = 2 + 12 = 14.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Suma primilor 10 termeni ai progresiei aritmetice 1, 2, 3, ... este:',
    options: ['45', '50', '55', '100'], correct: [2],
    hints: ['Sₙ = n · (a₁ + aₙ) / 2.', 'S₁₀ = 10 · (1 + 10) / 2.'],
    explanation: 'S₁₀ = 10 · 11 / 2 = 55.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Modulul numărului complex z = 3 + 4i este:',
    options: ['5', '7', '√7', '25'], correct: [0],
    hints: ['|z| = √(a² + b²) pentru z = a + bi.'],
    explanation: '|z| = √(9 + 16) = √25 = 5.'
  },
  {
    exam: 'm1-2024', type: 'boolean',
    question: 'i² = −1, unde i este unitatea imaginară.',
    correct: true,
    hints: ['Este definiția unității imaginare.'],
    explanation: 'Prin definiție, i² = −1.'
  },
  {
    exam: 'm1-2024', type: 'single',
    question: 'Ecuația x² − 5x + 6 = 0 are soluțiile:',
    options: ['2 și 3', '−2 și −3', '1 și 6', '−1 și −6'], correct: [0],
    hints: ['Caută două numere cu suma 5 și produsul 6 (relațiile lui Viète).'],
    explanation: '2 + 3 = 5 și 2 · 3 = 6, deci soluțiile sunt 2 și 3.'
  },

  // ===== Bac M1 – Subiectul I (clasele IX–X) =====
  {
    exam: 'm1-s1', type: 'single',
    question: 'Dacă f(x) = 3x − 2, atunci f(−1) este:',
    options: ['−5', '5', '−1', '1'], correct: [0],
    hints: ['Înlocuiește x cu −1.'],
    explanation: 'f(−1) = 3 · (−1) − 2 = −5.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Graficul funcției f(x) = x² − 4 intersectează axa Ox în punctele:',
    options: ['(−2, 0) și (2, 0)', '(0, −4)', '(−4, 0) și (4, 0)', '(0, 2) și (0, −2)'], correct: [0],
    hints: ['Pe axa Ox, f(x) = 0: rezolvă x² − 4 = 0.'],
    explanation: 'x² = 4 → x = ±2, deci punctele (−2, 0) și (2, 0).'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Funcția f(x) = −x + 3 este:',
    options: ['strict crescătoare', 'strict descrescătoare', 'constantă', 'pară'], correct: [1],
    hints: ['Coeficientul lui x este negativ.'],
    explanation: 'Panta −1 < 0, deci funcția este strict descrescătoare pe ℝ.'
  },
  {
    exam: 'm1-s1', type: 'boolean',
    question: 'Funcția f(x) = x² este pară.',
    correct: true,
    hints: ['Verifică f(−x) = f(x).'],
    explanation: 'f(−x) = (−x)² = x² = f(x), deci funcția este pară.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Soluția ecuației 3ˣ = 27 este:',
    options: ['2', '3', '9', '27'], correct: [1],
    hints: ['27 = 3³.'],
    explanation: '3ˣ = 3³, deci x = 3.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Soluția ecuației log₃ x = 2 este:',
    options: ['6', '9', '8', '3'], correct: [1],
    hints: ['log₃ x = 2 înseamnă x = 3².'],
    explanation: 'x = 3² = 9.'
  },
  {
    exam: 'm1-s1', type: 'number',
    question: 'Calculează log₂ 8 + log₂ 4.',
    correct: 5,
    hints: ['log₂ 8 = 3 și log₂ 4 = 2.'],
    explanation: '3 + 2 = 5.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'lg 100 (logaritm zecimal) este:',
    options: ['1', '2', '10', '100'], correct: [1],
    hints: ['100 = 10².'],
    explanation: 'lg 100 = 2.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'sin²x + cos²x este egal cu:',
    options: ['0', '1', '2', 'sin 2x'], correct: [1],
    hints: ['Este identitatea fundamentală a trigonometriei.'],
    explanation: 'sin²x + cos²x = 1 pentru orice x real.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'cos 0° este:',
    options: ['0', '1', '−1', '1/2'], correct: [1],
    hints: ['Pe cercul trigonometric, unghiul 0° corespunde punctului (1, 0).'],
    explanation: 'cos 0° = 1.'
  },
  {
    exam: 'm1-s1', type: 'number',
    question: 'Calculează tg 45°.',
    correct: 1,
    hints: ['tg 45° = sin 45° / cos 45°.'],
    explanation: 'sin 45° = cos 45° = √2/2, deci tg 45° = 1.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'sin 90° − cos 90° este:',
    options: ['0', '1', '−1', '2'], correct: [1],
    hints: ['sin 90° = 1, cos 90° = 0.'],
    explanation: '1 − 0 = 1.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: '(1 + i)² este egal cu:',
    options: ['2i', '2', '−2i', '1 + 2i'], correct: [0],
    hints: ['(1 + i)² = 1 + 2i + i².', 'i² = −1.'],
    explanation: '1 + 2i − 1 = 2i.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Conjugatul numărului complex z = 2 − 3i este:',
    options: ['2 + 3i', '−2 + 3i', '−2 − 3i', '3 − 2i'], correct: [0],
    hints: ['Conjugatul schimbă semnul părții imaginare.'],
    explanation: 'z̄ = 2 + 3i.'
  },
  {
    exam: 'm1-s1', type: 'number',
    question: 'Partea reală a numărului complex z = 5 − 7i este:',
    correct: 5,
    hints: ['Pentru z = a + bi, partea reală este a.'],
    explanation: 'Re(z) = 5.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'În progresia aritmetică cu a₁ = 5 și r = 2, termenul a₁₀ este:',
    options: ['23', '25', '20', '27'], correct: [0],
    hints: ['a₁₀ = a₁ + 9 · r.'],
    explanation: 'a₁₀ = 5 + 18 = 23.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'În progresia geometrică cu b₁ = 3 și q = 2, termenul b₄ este:',
    options: ['12', '24', '48', '16'], correct: [1],
    hints: ['bₙ = b₁ · qⁿ⁻¹.', 'b₄ = 3 · 2³.'],
    explanation: 'b₄ = 3 · 8 = 24.'
  },
  {
    exam: 'm1-s1', type: 'number',
    question: 'Calculează suma 1 + 2 + ... + 20.',
    correct: 210,
    hints: ['S = n · (n + 1) / 2 cu n = 20.'],
    explanation: 'S = 20 · 21 / 2 = 210.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Vectorii u = (2, 3) și v = (4, 6) sunt:',
    options: ['coliniari', 'perpendiculari', 'egali', 'opuși'], correct: [0],
    hints: ['Verifică dacă v este multiplu scalar al lui u.'],
    explanation: 'v = 2 · u, deci vectorii sunt coliniari.'
  },
  {
    exam: 'm1-s1', type: 'single',
    question: 'Produsul scalar al vectorilor u = (1, 2) și v = (3, −1) este:',
    options: ['1', '5', '−1', '7'], correct: [0],
    hints: ['u · v = x₁x₂ + y₁y₂.'],
    explanation: '1 · 3 + 2 · (−1) = 3 − 2 = 1.'
  },

  // ===== Bac M1 – Analiză matematică (XI–XII) =====
  {
    exam: 'm1-analiza', type: 'single',
    question: 'lim (n→∞) (2n + 1)/(n + 3) este:',
    options: ['2', '1', '0', '∞'], correct: [0],
    hints: ['Împarte numărătorul și numitorul la n.', 'Rămâne (2 + 1/n)/(1 + 3/n) → 2.'],
    explanation: 'Raportul coeficienților termenilor dominanți: 2/1 = 2.'
  },
  {
    exam: 'm1-analiza', type: 'number',
    question: 'Calculează lim (n→∞) (3n² + 1)/(n² + 2).',
    correct: 3,
    hints: ['Împarte la n²: (3 + 1/n²)/(1 + 2/n²).'],
    explanation: 'Limita este 3/1 = 3.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'lim (x→2) (x² − 4)/(x − 2) este:',
    options: ['0', '2', '4', '∞'], correct: [2],
    hints: ['Factorizează: x² − 4 = (x − 2)(x + 2).', 'Simplifică (x − 2) și înlocuiește x = 2.'],
    explanation: 'Limita = lim (x + 2) = 4.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Derivata funcției f(x) = x⁴ este:',
    options: ['4x³', 'x³', '4x⁴', 'x⁵/5'], correct: [0],
    hints: ['(xⁿ)′ = n · xⁿ⁻¹.'],
    explanation: 'f′(x) = 4x³.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Derivata funcției f(x) = 5x² − 3x + 1 este:',
    options: ['10x − 3', '5x − 3', '10x', '10x − 3x'], correct: [0],
    hints: ['Derivează termen cu termen; derivata constantei este 0.'],
    explanation: 'f′(x) = 10x − 3.'
  },
  {
    exam: 'm1-analiza', type: 'number',
    question: 'Dacă f(x) = x³ − 3x, atunci f′(1) este:',
    correct: 0,
    hints: ['f′(x) = 3x² − 3.', 'Înlocuiește x = 1.'],
    explanation: 'f′(1) = 3 − 3 = 0.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Derivata funcției f(x) = sin x este:',
    options: ['cos x', '−cos x', '−sin x', 'tg x'], correct: [0],
    hints: ['Este o derivată fundamentală.'],
    explanation: '(sin x)′ = cos x.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Derivata funcției f(x) = eˣ este:',
    options: ['eˣ', 'x · eˣ⁻¹', 'eˣ/x', 'ln x'], correct: [0],
    hints: ['Funcția exponențială naturală este egală cu propria derivată.'],
    explanation: '(eˣ)′ = eˣ.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Derivata funcției f(x) = ln x (x > 0) este:',
    options: ['1/x', 'x', 'ln x', 'eˣ'], correct: [0],
    hints: ['Este o derivată fundamentală.'],
    explanation: '(ln x)′ = 1/x.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Funcția f(x) = x² − 4x + 3 are punctul de minim în:',
    options: ['x = 2', 'x = −2', 'x = 4', 'x = 0'], correct: [0],
    hints: ['f′(x) = 2x − 4; rezolvă f′(x) = 0.', 'Parabola are ramurile în sus, deci punctul critic este minim.'],
    explanation: '2x − 4 = 0 → x = 2, punct de minim.'
  },
  {
    exam: 'm1-analiza', type: 'boolean',
    question: 'Funcția f(x) = x³ este strict crescătoare pe ℝ.',
    correct: true,
    hints: ['f′(x) = 3x² ≥ 0, cu egalitate doar în x = 0.'],
    explanation: 'Derivata este nenegativă și se anulează doar izolat, deci funcția este strict crescătoare pe ℝ.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'O primitivă a funcției f(x) = 2x este:',
    options: ['x²', 'x²/2', '2x²', '2'], correct: [0],
    hints: ['Caută F cu F′(x) = 2x.'],
    explanation: '(x²)′ = 2x, deci F(x) = x² este o primitivă.'
  },
  {
    exam: 'm1-analiza', type: 'number',
    question: 'Calculează ∫₀¹ 3x² dx.',
    correct: 1,
    hints: ['O primitivă a lui 3x² este x³.', 'Aplică formula Leibniz–Newton: [x³]₀¹.'],
    explanation: '1³ − 0³ = 1.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: '∫₁ᵉ (1/x) dx este:',
    options: ['1', 'e', '0', 'e − 1'], correct: [0],
    hints: ['O primitivă a lui 1/x este ln x.'],
    explanation: 'ln e − ln 1 = 1 − 0 = 1.'
  },
  {
    exam: 'm1-analiza', type: 'number',
    question: 'Calculează ∫₀² x dx.',
    correct: 2,
    hints: ['O primitivă a lui x este x²/2.'],
    explanation: '[x²/2]₀² = 4/2 − 0 = 2.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'lim (x→∞) (x² + 1)/(2x² − 3) este:',
    options: ['1/2', '2', '0', '∞'], correct: [0],
    hints: ['Împarte la x²: (1 + 1/x²)/(2 − 3/x²).'],
    explanation: 'Limita este 1/2.'
  },
  {
    exam: 'm1-analiza', type: 'single',
    question: 'Funcția f(x) = x · eˣ are derivata:',
    options: ['eˣ(x + 1)', 'eˣ', 'x · eˣ', 'eˣ(x − 1)'], correct: [0],
    hints: ['Regula produsului: (uv)′ = u′v + uv′.'],
    explanation: 'f′(x) = 1 · eˣ + x · eˣ = eˣ(x + 1).'
  },
  {
    exam: 'm1-analiza', type: 'boolean',
    question: 'Dacă f′(x₀) = 0 și f′ își schimbă semnul din + în − în x₀, atunci x₀ este punct de maxim local.',
    correct: true,
    hints: ['Funcția crește înainte de x₀ și descrește după.'],
    explanation: 'Trecerea derivatei din + în − indică un maxim local.'
  },

  // ===== Bac 2024 M2 – Antrenament =====
  {
    exam: 'm2-2024', type: 'single',
    question: 'Care este determinantul matricei [[2, 1], [0, 3]]?',
    options: ['5', '6', '3', '2'], correct: [1],
    hints: ['Pentru o matrice 2×2: ad − bc.'],
    explanation: 'det = 2 · 3 − 1 · 0 = 6.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'Care este derivata funcției f(x) = x³?',
    options: ['x²', '3x²', '3x', 'x³/3'], correct: [1],
    hints: ['Folosește regula puterii: (xⁿ)′ = n·xⁿ⁻¹.'],
    explanation: 'f′(x) = 3x².'
  },
  {
    exam: 'm2-2024', type: 'number',
    question: 'Care este limita șirului 1/n când n tinde la infinit?',
    correct: 0,
    hints: ['Gândește-te ce se întâmplă cu fracția când numitorul crește.'],
    explanation: 'Când n → ∞, 1/n → 0.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'Câte permutări are o mulțime cu 3 elemente?',
    options: ['3', '6', '9', '12'], correct: [1],
    hints: ['Permutările se calculează cu n!.'],
    explanation: '3! = 3 · 2 · 1 = 6.'
  },
  {
    exam: 'm2-2024', type: 'boolean',
    question: 'Dacă f′(x) = 0 pe un interval I, atunci f este constantă pe I.',
    correct: true,
    hints: ['Gândește-te la teorema lui Lagrange.'],
    explanation: 'Din teorema lui Lagrange, o funcție cu derivata nulă pe un interval este constantă pe acel interval.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'Cât este integrala ∫ de la 0 la 1 din 2x dx?',
    options: ['1', '2', '0,5', '0'], correct: [0],
    hints: ['Primitiva lui 2x este x².'],
    explanation: '∫₀¹ 2x dx = [x²]₀¹ = 1 − 0 = 1.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'Determinantul matricei [[1, 2], [3, 4]] este:',
    options: ['−2', '2', '10', '−10'], correct: [0],
    hints: ['ad − bc = 1 · 4 − 2 · 3.'],
    explanation: '4 − 6 = −2.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'A₃² (aranjamente de 3 luate câte 2) este:',
    options: ['6', '3', '9', '2'], correct: [0],
    hints: ['Aₙᵏ = n! / (n − k)!.', 'A₃² = 3 · 2.'],
    explanation: 'A₃² = 3 · 2 = 6.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'C₄² (combinări de 4 luate câte 2) este:',
    options: ['6', '12', '8', '4'], correct: [0],
    hints: ['Cₙᵏ = n! / (k! · (n − k)!).', 'C₄² = (4 · 3) / 2.'],
    explanation: 'C₄² = 12/2 = 6.'
  },
  {
    exam: 'm2-2024', type: 'number',
    question: 'Calculează 5!.',
    correct: 120,
    hints: ['5! = 5 · 4 · 3 · 2 · 1.'],
    explanation: '5! = 120.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'Soluțiile ecuației x² − 4 = 0 sunt:',
    options: ['x = ±2', 'x = 2', 'x = 4', 'x = ±4'], correct: [0],
    hints: ['x² = 4 are două soluții reale.'],
    explanation: 'x = 2 sau x = −2.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: 'Derivata funcției f(x) = x² + 2x este:',
    options: ['2x + 2', 'x + 2', '2x', '2x² + 2'], correct: [0],
    hints: ['Derivează termen cu termen.'],
    explanation: 'f′(x) = 2x + 2.'
  },
  {
    exam: 'm2-2024', type: 'number',
    question: 'Calculează lim (n→∞) (n + 1)/n.',
    correct: 1,
    hints: ['(n + 1)/n = 1 + 1/n.'],
    explanation: '1 + 1/n → 1.'
  },
  {
    exam: 'm2-2024', type: 'single',
    question: '∫₀¹ 1 dx este:',
    options: ['1', '0', 'x', '2'], correct: [0],
    hints: ['O primitivă a lui 1 este x.'],
    explanation: '[x]₀¹ = 1 − 0 = 1.'
  },
  {
    exam: 'm2-2024', type: 'boolean',
    question: 'O matrice cu determinantul 0 este inversabilă.',
    correct: false,
    hints: ['Inversabilitatea cere determinant nenul.'],
    explanation: 'O matrice este inversabilă dacă și numai dacă determinantul este nenul.'
  },

  // ===== Bac M2 – Subiectul I (clasele IX–X) =====
  {
    exam: 'm2-s1', type: 'single',
    question: 'Dacă f(x) = 2x + 1, atunci f(3) este:',
    options: ['7', '6', '5', '8'], correct: [0],
    hints: ['Înlocuiește x cu 3.'],
    explanation: 'f(3) = 2 · 3 + 1 = 7.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Soluția ecuației 4ˣ = 16 este:',
    options: ['2', '4', '8', '16'], correct: [0],
    hints: ['16 = 4².'],
    explanation: '4ˣ = 4², deci x = 2.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'log₅ 25 este:',
    options: ['2', '5', '10', '25'], correct: [0],
    hints: ['25 = 5².'],
    explanation: 'log₅ 25 = 2.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'sin 30° este:',
    options: ['1/2', '√3/2', '√2/2', '1'], correct: [0],
    hints: ['Valoare fundamentală a trigonometriei.'],
    explanation: 'sin 30° = 1/2.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'cos 60° este:',
    options: ['1/2', '√3/2', '√2/2', '1'], correct: [0],
    hints: ['cos 60° = sin 30°.'],
    explanation: 'cos 60° = 1/2.'
  },
  {
    exam: 'm2-s1', type: 'number',
    question: 'Calculează sin 90° + cos 0°.',
    correct: 2,
    hints: ['sin 90° = 1 și cos 0° = 1.'],
    explanation: '1 + 1 = 2.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Ecuația x² − 9 = 0 are soluțiile:',
    options: ['±3', '3', '9', '±9'], correct: [0],
    hints: ['x² = 9.'],
    explanation: 'x = 3 sau x = −3.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Suma soluțiilor ecuației x² − 7x + 10 = 0 este:',
    options: ['7', '10', '−7', '5'], correct: [0],
    hints: ['Relațiile lui Viète: x₁ + x₂ = −b/a.'],
    explanation: 'Soluțiile sunt 2 și 5; suma = 7.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Produsul soluțiilor ecuației x² − 7x + 10 = 0 este:',
    options: ['10', '7', '−10', '5'], correct: [0],
    hints: ['Relațiile lui Viète: x₁ · x₂ = c/a.'],
    explanation: '2 · 5 = 10.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Inecuația x² < 4 are mulțimea soluțiilor:',
    options: ['(−2, 2)', '(2, +∞)', '(−∞, −2)', '(−2, 2) ∪ (2, +∞)'], correct: [0],
    hints: ['x² < 4 înseamnă |x| < 2.'],
    explanation: '|x| < 2 ⇔ x ∈ (−2, 2).'
  },
  {
    exam: 'm2-s1', type: 'number',
    question: 'În progresia aritmetică cu a₁ = 1 și r = 4, termenul a₆ este:',
    correct: 21,
    hints: ['a₆ = a₁ + 5 · r.'],
    explanation: 'a₆ = 1 + 20 = 21.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'În progresia geometrică cu b₁ = 2 și q = 3, termenul b₃ este:',
    options: ['18', '12', '54', '8'], correct: [0],
    hints: ['b₃ = b₁ · q².'],
    explanation: 'b₃ = 2 · 9 = 18.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Funcția f(x) = x² − 2x + 1 are vârful parabolei în:',
    options: ['(1, 0)', '(0, 1)', '(−1, 0)', '(2, 1)'], correct: [0],
    hints: ['f(x) = (x − 1)².', 'Vârful este în x = −b/(2a) = 1.'],
    explanation: 'f(1) = 0, deci vârful este (1, 0).'
  },
  {
    exam: 'm2-s1', type: 'boolean',
    question: 'Funcția f(x) = 3x − 1 are zeroul x = 1/3.',
    correct: true,
    hints: ['Rezolvă 3x − 1 = 0.'],
    explanation: '3x = 1 → x = 1/3.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Distanța dintre punctele A(1, 2) și B(4, 6) este:',
    options: ['5', '7', '√7', '25'], correct: [0],
    hints: ['AB = √((x₂ − x₁)² + (y₂ − y₁)²).'],
    explanation: '√(3² + 4²) = √25 = 5.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Mijlocul segmentului cu capetele A(2, 4) și B(6, 8) este:',
    options: ['(4, 6)', '(8, 12)', '(3, 5)', '(2, 2)'], correct: [0],
    hints: ['Coordonatele mijlocului sunt mediile coordonatelor capetelor.'],
    explanation: '((2 + 6)/2, (4 + 8)/2) = (4, 6).'
  },
  {
    exam: 'm2-s1', type: 'number',
    question: 'Calculează lg 1000.',
    correct: 3,
    hints: ['1000 = 10³.'],
    explanation: 'lg 1000 = 3.'
  },
  {
    exam: 'm2-s1', type: 'single',
    question: 'Dacă 2ˣ · 2³ = 2⁷, atunci x este:',
    options: ['4', '3', '10', '21'], correct: [0],
    hints: ['2ˣ · 2³ = 2ˣ⁺³.'],
    explanation: 'x + 3 = 7, deci x = 4.'
  },

  // ===== Bac M2 – Matrice și determinanți (XI) =====
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Determinantul matricei [[3, 0], [0, 3]] este:',
    options: ['9', '6', '0', '3'], correct: [0],
    hints: ['ad − bc = 3 · 3 − 0 · 0.'],
    explanation: 'det = 9.'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Determinantul matricei [[1, 2], [2, 4]] este:',
    options: ['0', '8', '−8', '4'], correct: [0],
    hints: ['ad − bc = 1 · 4 − 2 · 2.', 'Liniile sunt proporționale.'],
    explanation: '4 − 4 = 0 (liniile sunt proporționale).'
  },
  {
    exam: 'm2-algebra', type: 'number',
    question: 'Calculează det [[5, 2], [1, 3]].',
    correct: 13,
    hints: ['ad − bc = 5 · 3 − 2 · 1.'],
    explanation: '15 − 2 = 13.'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Transpusa matricei [[1, 2], [3, 4]] este:',
    options: ['[[1, 3], [2, 4]]', '[[4, 3], [2, 1]]', '[[2, 1], [4, 3]]', '[[1, 2], [3, 4]]'], correct: [0],
    hints: ['Transpusa schimbă liniile cu coloanele.'],
    explanation: 'Aᵀ = [[1, 3], [2, 4]].'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Suma matricelor [[1, 0], [0, 1]] + [[2, 1], [1, 2]] este:',
    options: ['[[3, 1], [1, 3]]', '[[2, 0], [0, 2]]', '[[3, 0], [0, 3]]', '[[1, 1], [1, 1]]'], correct: [0],
    hints: ['Adună elementele de pe poziții corespunzătoare.'],
    explanation: '[[1+2, 0+1], [0+1, 1+2]] = [[3, 1], [1, 3]].'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: '2 · [[1, 2], [0, 3]] este:',
    options: ['[[2, 4], [0, 6]]', '[[2, 2], [0, 3]]', '[[1, 4], [0, 6]]', '[[2, 4], [2, 6]]'], correct: [0],
    hints: ['Înmulțește fiecare element cu 2.'],
    explanation: '[[2, 4], [0, 6]].'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Matricea unitate I₂ este:',
    options: ['[[1, 0], [0, 1]]', '[[0, 1], [1, 0]]', '[[1, 1], [1, 1]]', '[[0, 0], [0, 0]]'], correct: [0],
    hints: ['Are 1 pe diagonala principală și 0 în rest.'],
    explanation: 'I₂ = [[1, 0], [0, 1]].'
  },
  {
    exam: 'm2-algebra', type: 'boolean',
    question: 'Pentru orice matrice pătratică A, det(Aᵀ) = det(A).',
    correct: true,
    hints: ['Transpunerea nu schimbă determinantul.'],
    explanation: 'det(Aᵀ) = det(A) pentru orice matrice pătratică.'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Inversa matricei [[2, 0], [0, 2]] este:',
    options: ['[[1/2, 0], [0, 1/2]]', '[[2, 0], [0, 2]]', '[[0, 2], [2, 0]]', '[[−2, 0], [0, −2]]'], correct: [0],
    hints: ['A · A⁻¹ = I₂.', 'Pentru o matrice diagonală, inversezi fiecare element de pe diagonală.'],
    explanation: 'A⁻¹ = [[1/2, 0], [0, 1/2]].'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Sistemul x + y = 5, x − y = 1 are soluția:',
    options: ['x = 3, y = 2', 'x = 2, y = 3', 'x = 4, y = 1', 'x = 1, y = 4'], correct: [0],
    hints: ['Adună cele două ecuații: 2x = 6.'],
    explanation: 'x = 3, apoi y = 5 − 3 = 2.'
  },
  {
    exam: 'm2-algebra', type: 'number',
    question: 'Sistemul 2x + y = 7, x − y = 2 are soluția (x, y). Scrie valoarea lui x.',
    correct: 3,
    hints: ['Adună ecuațiile: 3x = 9.'],
    explanation: 'x = 3 (și y = 1).'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Un sistem liniar cu determinantul coeficienților nenul are:',
    options: ['soluție unică', 'o infinitate de soluții', 'nicio soluție', 'exact două soluții'], correct: [0],
    hints: ['Este cazul sistemului compatibil determinat (Cramer).'],
    explanation: 'Determinant nenul → sistem compatibil determinat, cu soluție unică.'
  },
  {
    exam: 'm2-algebra', type: 'single',
    question: 'Produsul matricelor [[1, 1], [0, 1]] · [[1, 0], [1, 1]] este:',
    options: ['[[2, 1], [1, 1]]', '[[1, 1], [1, 2]]', '[[1, 0], [0, 1]]', '[[2, 0], [0, 2]]'], correct: [0],
    hints: ['Elementul (i, j) = linia i din prima matrice · coloana j din a doua.', 'Primul element: 1 · 1 + 1 · 1 = 2.'],
    explanation: '[[1·1+1·1, 1·0+1·1], [0·1+1·1, 0·0+1·1]] = [[2, 1], [1, 1]].'
  },
  {
    exam: 'm2-algebra', type: 'boolean',
    question: 'Înmulțirea matricelor este comutativă.',
    correct: false,
    hints: ['Încearcă [[1, 1], [0, 1]] și [[1, 0], [1, 1]] în ambele ordini.'],
    explanation: 'În general A · B ≠ B · A; înmulțirea matricelor nu este comutativă.'
  },

  // ===== Bac M2 – Analiză matematică (XI–XII) =====
  {
    exam: 'm2-analiza', type: 'single',
    question: 'lim (n→∞) (5n − 2)/(2n + 1) este:',
    options: ['5/2', '2/5', '0', '∞'], correct: [0],
    hints: ['Împarte la n: (5 − 2/n)/(2 + 1/n).'],
    explanation: 'Limita este 5/2.'
  },
  {
    exam: 'm2-analiza', type: 'number',
    question: 'Calculează lim (n→∞) (n² + n)/(2n²).',
    correct: 0.5,
    hints: ['Împarte la n²: (1 + 1/n)/2.'],
    explanation: 'Limita este 1/2 = 0,5.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'Derivata funcției f(x) = x⁵ este:',
    options: ['5x⁴', 'x⁴', '5x⁵', 'x⁶/6'], correct: [0],
    hints: ['(xⁿ)′ = n · xⁿ⁻¹.'],
    explanation: 'f′(x) = 5x⁴.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'Derivata funcției f(x) = 3x² + 2 este:',
    options: ['6x', '6x + 2', '3x', '6x²'], correct: [0],
    hints: ['Derivata constantei 2 este 0.'],
    explanation: 'f′(x) = 6x.'
  },
  {
    exam: 'm2-analiza', type: 'number',
    question: 'Dacă f(x) = x², atunci f′(3) este:',
    correct: 6,
    hints: ['f′(x) = 2x.'],
    explanation: 'f′(3) = 2 · 3 = 6.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'Derivata funcției f(x) = cos x este:',
    options: ['−sin x', 'sin x', '−cos x', 'tg x'], correct: [0],
    hints: ['Este o derivată fundamentală.'],
    explanation: '(cos x)′ = −sin x.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'Punctele critice ale funcției f(x) = x² − 6x + 5 se obțin din ecuația:',
    options: ['f′(x) = 0', 'f(x) = 0', 'f″(x) = 1', 'f′(x) = 1'], correct: [0],
    hints: ['Punctele critice anulează derivata.'],
    explanation: 'f′(x) = 2x − 6 = 0 → x = 3.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'Funcția f(x) = x² − 6x + 5 este descrescătoare pe:',
    options: ['(−∞, 3)', '(3, +∞)', '(−∞, 5)', '(0, 5)'], correct: [0],
    hints: ['f′(x) = 2x − 6 < 0 când x < 3.'],
    explanation: 'f′(x) < 0 pe (−∞, 3), deci funcția descrește acolo.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'O primitivă a funcției f(x) = 3x² este:',
    options: ['x³', '3x³', 'x³/3', '6x'], correct: [0],
    hints: ['Caută F cu F′(x) = 3x².'],
    explanation: '(x³)′ = 3x².'
  },
  {
    exam: 'm2-analiza', type: 'number',
    question: 'Calculează ∫₀¹ 4x³ dx.',
    correct: 1,
    hints: ['O primitivă a lui 4x³ este x⁴.'],
    explanation: '[x⁴]₀¹ = 1.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: '∫₀^π sin x dx este:',
    options: ['2', '0', '1', 'π'], correct: [0],
    hints: ['O primitivă a lui sin x este −cos x.', '[−cos x]₀^π = −cos π + cos 0.'],
    explanation: '−(−1) + 1 = 2.'
  },
  {
    exam: 'm2-analiza', type: 'number',
    question: 'Calculează ∫₁² 2x dx.',
    correct: 3,
    hints: ['O primitivă a lui 2x este x².'],
    explanation: '[x²]₁² = 4 − 1 = 3.'
  },
  {
    exam: 'm2-analiza', type: 'boolean',
    question: 'Funcția f(x) = eˣ este strict crescătoare pe ℝ.',
    correct: true,
    hints: ['f′(x) = eˣ > 0 pentru orice x.'],
    explanation: 'Derivata eˣ este strict pozitivă, deci funcția este strict crescătoare.'
  },
  {
    exam: 'm2-analiza', type: 'single',
    question: 'lim (x→0) sin x / x este:',
    options: ['1', '0', '∞', '−1'], correct: [0],
    hints: ['Este limita fundamentală trigonometrică.'],
    explanation: 'lim (x→0) sin x / x = 1.'
  },

  // ===== Bac M2 – Combinatorică și binomul lui Newton =====
  {
    exam: 'm2-combinatorica', type: 'number',
    question: 'Calculează 4!.',
    correct: 24,
    hints: ['4! = 4 · 3 · 2 · 1.'],
    explanation: '4! = 24.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'Numărul permutărilor unei mulțimi cu 4 elemente este:',
    options: ['24', '12', '16', '4'], correct: [0],
    hints: ['Pₙ = n!.'],
    explanation: 'P₄ = 4! = 24.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'A₅² este:',
    options: ['20', '10', '25', '5'], correct: [0],
    hints: ['A₅² = 5 · 4.'],
    explanation: 'A₅² = 20.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'C₅² este:',
    options: ['10', '20', '25', '5'], correct: [0],
    hints: ['C₅² = (5 · 4) / 2.'],
    explanation: 'C₅² = 10.'
  },
  {
    exam: 'm2-combinatorica', type: 'number',
    question: 'Calculează C₆³.',
    correct: 20,
    hints: ['C₆³ = (6 · 5 · 4) / (3 · 2 · 1).'],
    explanation: '120 / 6 = 20.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'Cₙ⁰ este egal cu:',
    options: ['1', '0', 'n', 'n!'], correct: [0],
    hints: ['Există o singură submulțime vidă.'],
    explanation: 'Cₙ⁰ = 1 pentru orice n.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'Cₙ¹ este egal cu:',
    options: ['n', '1', 'n − 1', 'n!'], correct: [0],
    hints: ['Câte submulțimi cu un element are o mulțime cu n elemente?'],
    explanation: 'Cₙ¹ = n.'
  },
  {
    exam: 'm2-combinatorica', type: 'boolean',
    question: 'C₈³ = C₈⁵.',
    correct: true,
    hints: ['Formula complementară: Cₙᵏ = Cₙⁿ⁻ᵏ.'],
    explanation: 'C₈³ = C₈⁸⁻³ = C₈⁵ = 56.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'În dezvoltarea (a + b)³, coeficientul termenului a²b este:',
    options: ['3', '1', '2', '6'], correct: [0],
    hints: ['Coeficienții sunt C₃⁰, C₃¹, C₃², C₃³.', 'Termenul a²b corespunde lui C₃¹.'],
    explanation: 'C₃¹ = 3.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'Numărul termenilor din dezvoltarea (a + b)⁵ este:',
    options: ['6', '5', '10', '32'], correct: [0],
    hints: ['Dezvoltarea (a + b)ⁿ are n + 1 termeni.'],
    explanation: '5 + 1 = 6 termeni.'
  },
  {
    exam: 'm2-combinatorica', type: 'number',
    question: 'Suma coeficienților binomiali din dezvoltarea (a + b)⁴ este:',
    correct: 16,
    hints: ['Suma coeficienților este 2ⁿ (ia a = b = 1).'],
    explanation: '2⁴ = 16.'
  },
  {
    exam: 'm2-combinatorica', type: 'single',
    question: 'Câte numere de două cifre distincte se pot forma cu cifrele 1, 2, 3 (fără repetiție)?',
    options: ['6', '9', '3', '12'], correct: [0],
    hints: ['Este un aranjament: A₃².', 'Enumeră: 12, 13, 21, 23, 31, 32.'],
    explanation: 'A₃² = 3 · 2 = 6 numere.'
  }
];

async function seed() {
  await db.init();

  // Golește datele existente (în ordinea dependențelor).
  for (const table of ['attempts', 'questions', 'exams', 'subjects', 'users', 'sqlite_sequence']) {
    await db.run(`DELETE FROM ${table}`);
  }

  const subjectIds = {};
  for (const s of SUBJECTS) {
    const subject = await db.run('INSERT INTO subjects (name, type) VALUES (?, ?)', [s.name, s.type]);
    subjectIds[s.key] = subject.lastID;
  }

  const examIds = {};
  for (const e of EXAMS) {
    const exam = await db.run(
      'INSERT INTO exams (subject_id, title, year) VALUES (?, ?, ?)',
      [subjectIds[e.subject], e.title, e.year]
    );
    examIds[e.key] = exam.lastID;
  }

  for (const q of QUESTIONS) {
    const examId = examIds[q.exam];
    if (!examId) throw new Error(`Examen necunoscut pentru întrebarea: ${q.question}`);
    await db.run(
      `INSERT INTO questions (exam_id, type, question, options, correct, hints, explanation)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        examId,
        q.type,
        q.question,
        JSON.stringify(q.options || []),
        JSON.stringify(q.correct),
        q.hints && q.hints.length ? JSON.stringify(q.hints) : null,
        q.explanation
      ]
    );
  }

  console.log(`Seed gata: ${SUBJECTS.length} materii, ${EXAMS.length} seturi, ${QUESTIONS.length} exerciții.`);
}

module.exports = { seed };

if (require.main === module) {
  // `node seed.js --if-empty`: încarcă exercițiile doar dacă baza e goală,
  // fără a șterge datele existente (folosit de postinstall, la npm install).
  const ifEmpty = process.argv.includes('--if-empty');
  (async () => {
    if (ifEmpty) {
      await db.init();
      const { n } = await db.get(`SELECT COUNT(*) AS n FROM questions`);
      if (n) {
        console.log('Baza de date are deja exerciții – seed omis.');
        return;
      }
    }
    await seed();
  })()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed eșuat:', err);
      process.exit(1);
    });
}
