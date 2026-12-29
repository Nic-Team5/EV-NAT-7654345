const db = require('./db');

// Fiecare materie are un examen. Întrebările se leagă de examen prin cheia `exam`.
const SUBJECTS = [
  { key: 'ro-en', name: 'Limba română (EN)', type: 'evaluare-nationala', examTitle: 'Evaluare Națională 2024', year: 2024 },
  { key: 'mat-en', name: 'Matematică (EN)', type: 'evaluare-nationala', examTitle: 'Evaluare Națională 2024', year: 2024 },
  { key: 'ro-bac', name: 'Limba română (Bac)', type: 'bacalaureat', examTitle: 'Bacalaureat 2024', year: 2024 },
  { key: 'm1', name: 'Matematică M1', type: 'bacalaureat', examTitle: 'Bacalaureat M1 2024', year: 2024 },
  { key: 'm2', name: 'Matematică M2', type: 'bacalaureat', examTitle: 'Bacalaureat M2 2024', year: 2024 },
  { key: 'istorie', name: 'Istorie', type: 'bacalaureat', examTitle: 'Bacalaureat Istorie 2024', year: 2024 },
  { key: 'geografie', name: 'Geografie', type: 'bacalaureat', examTitle: 'Bacalaureat Geografie 2024', year: 2024 },
  { key: 'biologie', name: 'Biologie', type: 'bacalaureat', examTitle: 'Bacalaureat Biologie 2024', year: 2024 },
  { key: 'chimie', name: 'Chimie', type: 'bacalaureat', examTitle: 'Bacalaureat Chimie 2024', year: 2024 },
  { key: 'fizica', name: 'Fizică', type: 'bacalaureat', examTitle: 'Bacalaureat Fizică 2024', year: 2024 }
];

// Tipuri de întrebări și formatul `correct`:
//  single / multiple: indici (0-based) din `options`
//  boolean: true / false
//  text: răspunsul exact (fără diferențiere de majuscule)
//  number: valoarea numerică
const QUESTIONS = [
  // ===== Evaluarea Națională – Limba română =====
  {
    exam: 'ro-en', type: 'single',
    question: 'Care dintre următoarele cuvinte este substantiv comun?',
    options: ['frumos', 'carte', 'repede', 'și'], correct: [1],
    hints: ['Substantivul denumește ființe, lucruri sau fenomene.'],
    explanation: '„Carte” denumește un obiect și este substantiv comun. „Frumos” este adjectiv, „repede” este adverb, iar „și” este conjuncție.'
  },
  {
    exam: 'ro-en', type: 'single',
    question: 'Ce parte de vorbire este cuvântul „repede” în propoziția „Elevul citește repede”?',
    options: ['adjectiv', 'adverb', 'verb', 'substantiv'], correct: [1],
    hints: ['Întreabă: cum citește elevul?'],
    explanation: 'Adverbul „repede” arată cum se desfășoară acțiunea exprimată de verbul „citește”.'
  },
  {
    exam: 'ro-en', type: 'boolean',
    question: 'Propoziția „Afară plouă.” este enunțiativă.',
    correct: true,
    hints: ['O propoziție enunțiativă comunică o informație.'],
    explanation: 'Propoziția comunică o informație și se încheie cu punct, deci este enunțiativă.'
  },
  {
    exam: 'ro-en', type: 'multiple',
    question: 'Selectează toate cuvintele scrise corect.',
    options: ['îmbrățișare', 'imbratisare', 'împreună', 'impreuna'], correct: [0, 2],
    hints: ['Verifică folosirea literelor ă, â, î, ș și ț.'],
    explanation: 'Formele corecte sunt „îmbrățișare” și „împreună”, scrise cu diacritice.'
  },
  {
    exam: 'ro-en', type: 'text',
    question: 'Scrie forma de persoana a III-a plural, prezent, a verbului „a fi”.',
    correct: 'sunt',
    hints: ['Forma are trei litere.'],
    explanation: 'Persoana a III-a plural a verbului „a fi” la prezent este „sunt”.'
  },
  {
    exam: 'ro-en', type: 'single',
    question: 'Care este genul substantivului „mașină”?',
    options: ['masculin', 'feminin', 'neutru', 'nu are gen'], correct: [1],
    hints: ['Substantivele terminate în „-ă” sunt de obicei feminine.'],
    explanation: 'Substantivul „mașină” este feminin, ca majoritatea substantivelor terminate în „-ă”.'
  },

  // ===== Evaluarea Națională – Matematică =====
  {
    exam: 'mat-en', type: 'single',
    question: 'Care este valoarea expresiei 3 + 4 × 5?',
    options: ['35', '23', '21', '19'], correct: [1],
    hints: ['Înmulțirea se face înaintea adunării.'],
    explanation: '4 × 5 = 20, apoi 3 + 20 = 23.'
  },
  {
    exam: 'mat-en', type: 'single',
    question: 'Cât este 15% din 200?',
    options: ['15', '20', '30', '35'], correct: [2],
    hints: ['15% din 200 = 15 × 200 / 100.'],
    explanation: '15% din 200 este 0,15 × 200 = 30.'
  },
  {
    exam: 'mat-en', type: 'boolean',
    question: 'Numărul 91 este număr prim.',
    correct: false,
    hints: ['Încearcă împărțirea la 7.'],
    explanation: '91 = 7 × 13, deci nu este număr prim.'
  },
  {
    exam: 'mat-en', type: 'single',
    question: 'Care este perimetrul unui pătrat cu latura de 7 cm?',
    options: ['14 cm', '21 cm', '28 cm', '49 cm'], correct: [2],
    hints: ['Perimetrul pătratului este 4 × latura.'],
    explanation: 'P = 4 × 7 cm = 28 cm. (49 cm este aria, nu perimetrul.)'
  },
  {
    exam: 'mat-en', type: 'number',
    question: 'Câte grade măsoară un unghi drept?',
    correct: 90,
    hints: ['Un unghi drept este jumătate dintr-un unghi alungit.'],
    explanation: 'Unghiul drept măsoară 90°.'
  },
  {
    exam: 'mat-en', type: 'single',
    question: 'Care este rezultatul calculului (−3) × (−4)?',
    options: ['−12', '12', '−7', '7'], correct: [1],
    hints: ['Produsul a două numere negative este pozitiv.'],
    explanation: 'Semnele minus se anulează, deci (−3) × (−4) = 12.'
  },

  // ===== Bacalaureat – Limba română =====
  {
    exam: 'ro-bac', type: 'single',
    question: 'Care dintre următoarele opere aparține lui Mihai Eminescu?',
    options: ['Ion', 'Luceafărul', 'Moara cu noroc', 'Enigma Otiliei'], correct: [1],
    hints: ['Este o poezie романtică publicată în 1883.'],
    explanation: '„Luceafărul” este poemul filosofic al lui Mihai Eminescu. „Ion” e roman de Liviu Rebreanu, „Moara cu noroc” de Ioan Slavici, iar „Enigma Otiliei” de George Călinescu.'
  },
  {
    exam: 'ro-bac', type: 'single',
    question: 'Cine este autorul romanului „Ion”?',
    options: ['Liviu Rebreanu', 'Ion Creangă', 'Ion Luca Caragiale', 'Mihail Sadoveanu'], correct: [0],
    hints: null,
    explanation: 'Romanul „Ion” (1920) a fost scris de Liviu Rebreanu.'
  },
  {
    exam: 'ro-bac', type: 'single',
    question: 'Ce figură de stil exprimă o comparație implicită, fără conector?',
    options: ['epitetul', 'metafora', 'hiperbola', 'personificarea'], correct: [1],
    hints: ['Un element este numit direct prin altul.'],
    explanation: 'Metafora înlocuiește un termen cu altul, pe baza unei asemănări subînțelese.'
  },
  {
    exam: 'ro-bac', type: 'text',
    question: 'Scrie numele figurii de stil care atribuie însușiri omenești unor lucruri, animale sau plante.',
    correct: 'personificare',
    hints: ['Începe cu litera p.'],
    explanation: 'Personificarea este figura de stil prin care obiectele și animalele primesc trăsături omenești.'
  },
  {
    exam: 'ro-bac', type: 'single',
    question: 'Care este tema poeziei lirice?',
    options: ['relatarea unei întâmplări', 'exprimarea sentimentelor eului liric', 'descrierea unui personaj', 'prezentarea unui conflict social'], correct: [1],
    hints: ['În lirică, accentul cade pe trăirea interioară.'],
    explanation: 'Lirica exprimă sentimentele și stările interioare ale eului liric.'
  },
  {
    exam: 'ro-bac', type: 'boolean',
    question: 'Romanul „Moara cu noroc” a fost scris de Ioan Slavici.',
    correct: true,
    hints: null,
    explanation: 'Nuvela „Moara cu noroc” (1881) aparține lui Ioan Slavici.'
  },

  // ===== Bacalaureat – Matematică M1 =====
  {
    exam: 'm1', type: 'single',
    question: 'Care este soluția ecuației 2x + 6 = 14?',
    options: ['x = 3', 'x = 4', 'x = 5', 'x = 10'], correct: [1],
    hints: ['Scade 6 din ambii membri, apoi împarte la 2.'],
    explanation: '2x = 8, deci x = 4.'
  },
  {
    exam: 'm1', type: 'single',
    question: 'Cât este 2³ + 1?',
    options: ['7', '8', '9', '10'], correct: [2],
    hints: ['2³ = 2 × 2 × 2.'],
    explanation: '2³ = 8, iar 8 + 1 = 9.'
  },
  {
    exam: 'm1', type: 'single',
    question: 'Care este mulțimea soluțiilor inecuației x − 2 > 0?',
    options: ['(−∞, 2)', '(2, +∞)', '(−∞, 2]', '[2, +∞)'], correct: [1],
    hints: ['Adună 2 în ambii membri.'],
    explanation: 'x > 2, deci soluțiile formează intervalul (2, +∞).'
  },
  {
    exam: 'm1', type: 'number',
    question: 'Câte soluții reale are ecuația x² = −1?',
    correct: 0,
    hints: ['Pătratul unui număr real nu este negativ.'],
    explanation: 'Pătratul oricărui număr real este cel puțin 0, deci ecuația nu are soluții reale.'
  },
  {
    exam: 'm1', type: 'single',
    question: 'Care este suma primelor trei numere naturale impare nenule?',
    options: ['6', '8', '9', '12'], correct: [2],
    hints: ['Primele numere impare sunt 1, 3, 5.'],
    explanation: '1 + 3 + 5 = 9.'
  },
  {
    exam: 'm1', type: 'boolean',
    question: 'Funcția f(x) = 2x + 1 este strict crescătoare pe ℝ.',
    correct: true,
    hints: ['Verifică semnul coeficientului lui x.'],
    explanation: 'Coeficientul lui x este 2 > 0, deci funcția este strict crescătoare.'
  },

  // ===== Bacalaureat – Matematică M2 =====
  {
    exam: 'm2', type: 'single',
    question: 'Care este determinantul matricei [[2, 1], [0, 3]]?',
    options: ['5', '6', '3', '2'], correct: [1],
    hints: ['Pentru o matrice 2×2: ad − bc.'],
    explanation: 'det = 2 · 3 − 1 · 0 = 6.'
  },
  {
    exam: 'm2', type: 'single',
    question: 'Care este derivata funcției f(x) = x³?',
    options: ['x²', '3x²', '3x', 'x³/3'], correct: [1],
    hints: ['Folosește regula puterii: (xⁿ)′ = n·xⁿ⁻¹.'],
    explanation: 'f′(x) = 3x².'
  },
  {
    exam: 'm2', type: 'number',
    question: 'Care este limita șirului 1/n când n tinde la infinit?',
    correct: 0,
    hints: ['Gândește-te ce se întâmplă cu fracția când numitorul crește.'],
    explanation: 'Când n → ∞, 1/n → 0.'
  },
  {
    exam: 'm2', type: 'single',
    question: 'Câte permutări are o mulțime cu 3 elemente?',
    options: ['3', '6', '9', '12'], correct: [1],
    hints: ['Permutările se calculează cu n!.'],
    explanation: '3! = 3 · 2 · 1 = 6.'
  },
  {
    exam: 'm2', type: 'boolean',
    question: 'Dacă f′(x) = 0 pe un interval I, atunci f este constantă pe I.',
    correct: true,
    hints: ['Gândește-te la teorema lui Lagrange.'],
    explanation: 'Din teorema lui Lagrange, o funcție cu derivata nulă pe un interval este constantă pe acel interval.'
  },
  {
    exam: 'm2', type: 'single',
    question: 'Cât este integrala ∫ de la 0 la 1 din 2x dx?',
    options: ['1', '2', '0,5', '0'], correct: [0],
    hints: ['Primitiva lui 2x este x².'],
    explanation: '∫₀¹ 2x dx = [x²]₀¹ = 1 − 0 = 1.'
  },

  // ===== Bacalaureat – Istorie =====
  {
    exam: 'istorie', type: 'single',
    question: 'Cine a domnit în Moldova între 1457 și 1504 și a fost numit „cel Mare”?',
    options: ['Petru Rareș', 'Ștefan cel Mare', 'Vlad Țepeș', 'Mircea cel Bătrân'], correct: [1],
    hints: ['A câștigat bătălia de la Vaslui, în 1475.'],
    explanation: 'Ștefan cel Mare a domnit în Moldova între 1457 și 1504 și a câștigat bătălia de la Vaslui în 1475.'
  },
  {
    exam: 'istorie', type: 'single',
    question: 'Sub domnia cui s-a realizat Unirea Principatelor Române din 1859?',
    options: ['Alexandru Ioan Cuza', 'Carol I', 'Mihai Viteazul', 'Ferdinand I'], correct: [0],
    hints: null,
    explanation: 'Alexandru Ioan Cuza a fost ales domn al Moldovei și al Țării Românești, realizând unirea de facto în 1859.'
  },
  {
    exam: 'istorie', type: 'single',
    question: 'Când a fost proclamată Independența de stat a României?',
    options: ['1859', '1877', '1881', '1918'], correct: [1],
    hints: ['Proclamarea a avut loc în timpul războiului ruso-turc.'],
    explanation: 'Independența a fost proclamată la 10 mai 1877, în timpul războiului de independență.'
  },
  {
    exam: 'istorie', type: 'single',
    question: 'Ce a reprezentat Marea Unire din 1918?',
    options: ['Unirea Transilvaniei, Bucovinei și Basarabiei cu Regatul României', 'unirea Moldovei cu Țara Românească', 'ocuparea Basarabiei de către Rusia', 'semnarea Tratatului de la Trianon'], correct: [0],
    hints: null,
    explanation: 'În 1918 au fost unite cu România Transilvania, Bucovina și Basarabia. Tratatul de la Trianon (1920) a fost semnat ulterior.'
  },
  {
    exam: 'istorie', type: 'single',
    question: 'Ce reformă importantă a fost adoptată în timpul domniei lui Alexandru Ioan Cuza, în 1864?',
    options: ['reforma agrară', 'reforma vamală', 'reforma militară', 'reforma electorală'], correct: [0],
    hints: ['Legea rurală din 1864 a vizat proprietatea asupra pământului.'],
    explanation: 'Legea rurală din 1864 a fost reforma agrară a domniei lui Cuza.'
  },
  {
    exam: 'istorie', type: 'boolean',
    question: 'Primul Război Mondial a început în anul 1914.',
    correct: true,
    hints: null,
    explanation: 'Primul Război Mondial a început în vara anului 1914.'
  },

  // ===== Bacalaureat – Geografie =====
  {
    exam: 'geografie', type: 'single',
    question: 'Care este cel mai lung râu care curge prin România?',
    options: ['Dunărea', 'Prutul', 'Oltul', 'Mureșul'], correct: [0],
    hints: null,
    explanation: 'Dunărea este cel mai lung râu care traversează România și formează în cea mai mare parte granița de sud.'
  },
  {
    exam: 'geografie', type: 'single',
    question: 'Care este cel mai înalt vârf din România?',
    options: ['Moldoveanu', 'Negoiu', 'Retezat', 'Omu'], correct: [0],
    hints: ['Vârful se află în Munții Făgăraș.'],
    explanation: 'Vârful Moldoveanu (2544 m), din Munții Făgăraș, este cel mai înalt din România.'
  },
  {
    exam: 'geografie', type: 'single',
    question: 'Ce tip de climă are România, în cea mai mare parte?',
    options: ['ecuatorială', 'temperat-continentală', 'mediteraneană', 'polară'], correct: [1],
    hints: null,
    explanation: 'Majoritatea teritoriului are climă temperat-continentală, cu veri călduroase și ierni reci.'
  },
  {
    exam: 'geografie', type: 'boolean',
    question: 'Delta Dunării se află, în cea mai mare parte, pe teritoriul României.',
    correct: true,
    hints: null,
    explanation: 'Cea mai mare parte a Deltei Dunării se află în România, restul în Ucraina.'
  },
  {
    exam: 'geografie', type: 'single',
    question: 'Care este capitala Franței?',
    options: ['Lyon', 'Marsilia', 'Paris', 'Nisa'], correct: [2],
    hints: null,
    explanation: 'Parisul este capitala Franței.'
  },
  {
    exam: 'geografie', type: 'single',
    question: 'Care este cel mai mare ocean de pe Glob?',
    options: ['Atlanticul', 'Indianul', 'Arcticul', 'Pacificul'], correct: [3],
    hints: null,
    explanation: 'Oceanul Pacific este cel mai mare ocean, cu o suprafață mai mare decât toate celelalte la un loc, fără mările adiacente.'
  },

  // ===== Bacalaureat – Biologie =====
  {
    exam: 'biologie', type: 'single',
    question: 'Care este unitatea structurală și funcțională a organismelor vii?',
    options: ['celula', 'țesutul', 'organul', 'sistemul'], correct: [0],
    hints: null,
    explanation: 'Celula este cea mai mică unitate care prezintă proprietățile vieții.'
  },
  {
    exam: 'biologie', type: 'single',
    question: 'Ce organit celular este responsabil de respirația celulară?',
    options: ['ribozomul', 'mitocondria', 'nucleul', 'cloroplastul'], correct: [1],
    hints: ['Este numit „centrala energetică” a celulei.'],
    explanation: 'În mitocondrii au loc procesele de respirație celulară, prin care se eliberează energie.'
  },
  {
    exam: 'biologie', type: 'single',
    question: 'Ce gaz absoarbe planta în procesul de fotosinteză?',
    options: ['oxigen', 'azot', 'dioxid de carbon', 'hidrogen'], correct: [2],
    hints: null,
    explanation: 'În fotosinteză, planta absoarbe dioxid de carbon și eliberează oxigen.'
  },
  {
    exam: 'biologie', type: 'boolean',
    question: 'La om, globulele roșii mature nu au nucleu.',
    correct: true,
    hints: null,
    explanation: 'Eritrocitele mature de la mamifere, inclusiv de la om, nu au nucleu, ceea ce le lasă mai mult spațiu pentru hemoglobină.'
  },
  {
    exam: 'biologie', type: 'single',
    question: 'Care este organul principal de schimb gazos la om?',
    options: ['ficatul', 'plămânii', 'rinichii', 'inima'], correct: [1],
    hints: null,
    explanation: 'Plămânii asigură schimbul de oxigen și dioxid de carbon dintre aer și sânge.'
  },
  {
    exam: 'biologie', type: 'text',
    question: 'Ce tip de vase transportă sângele de la inimă spre organe?',
    correct: 'artere',
    hints: ['Vasele au pereți groși și elastici.'],
    explanation: 'Arterele transportă sângele de la inimă, iar venele îl aduc înapoi.'
  },

  // ===== Bacalaureat – Chimie =====
  {
    exam: 'chimie', type: 'single',
    question: 'Ce element chimic are simbolul „Au”?',
    options: ['Aur', 'Argint', 'Arsen', 'Azot'], correct: [0],
    hints: ['Numărul atomic al elementului este 79.'],
    explanation: 'Simbolul Au provine de la latinescul „aurum”, iar aurul are numărul atomic 79.'
  },
  {
    exam: 'chimie', type: 'single',
    question: 'Care este formula chimică a apei?',
    options: ['H2O', 'CO2', 'NaCl', 'O2'], correct: [0],
    hints: null,
    explanation: 'Molecula de apă conține doi atomi de hidrogen și unul de oxigen.'
  },
  {
    exam: 'chimie', type: 'single',
    question: 'Ce tip de legătură chimică se formează prin punerea în comun a electronilor?',
    options: ['ionică', 'covalentă', 'metalică', 'de hidrogen'], correct: [1],
    hints: null,
    explanation: 'Legătura covalentă se formează prin punerea în comun a unor perechi de electroni.'
  },
  {
    exam: 'chimie', type: 'single',
    question: 'Care este numărul atomic al oxigenului?',
    options: ['6', '8', '16', '2'], correct: [1],
    hints: ['Oxigenul are 8 protoni în nucleu.'],
    explanation: 'Oxigenul are numărul atomic 8.'
  },
  {
    exam: 'chimie', type: 'boolean',
    question: 'O soluție cu pH = 3 este acidă.',
    correct: true,
    hints: ['Valorile pH sub 7 indică un mediu acid.'],
    explanation: 'Un pH sub 7 indică un mediu acid.'
  },
  {
    exam: 'chimie', type: 'number',
    question: 'Câți atomi de hidrogen conține o moleculă de apă?',
    correct: 2,
    hints: ['Formula apei este H2O.'],
    explanation: 'Formula H2O arată că o moleculă de apă conține 2 atomi de hidrogen.'
  },

  // ===== Bacalaureat – Fizică =====
  {
    exam: 'fizica', type: 'single',
    question: 'Care este unitatea de măsură a forței în Sistemul Internațional?',
    options: ['kilogramul', 'newtonul', 'joule-ul', 'watt-ul'], correct: [1],
    hints: null,
    explanation: 'Forța se măsoară în newtoni (N), unitate derivată din kg · m/s².'
  },
  {
    exam: 'fizica', type: 'single',
    question: 'Care este viteza unui corp care parcurge uniform 100 m în 20 s?',
    options: ['2 m/s', '5 m/s', '20 m/s', '80 m/s'], correct: [1],
    hints: ['v = distanța / timpul.'],
    explanation: 'v = 100 m / 20 s = 5 m/s.'
  },
  {
    exam: 'fizica', type: 'boolean',
    question: 'Sunetul se propagă în vid.',
    correct: false,
    hints: ['Sunetul are nevoie de un mediu material.'],
    explanation: 'Sunetul este o undă mecanică și nu se propagă în vid.'
  },
  {
    exam: 'fizica', type: 'single',
    question: 'Ce mărime fizică se măsoară în amperi?',
    options: ['tensiunea electrică', 'intensitatea curentului electric', 'rezistența electrică', 'puterea electrică'], correct: [1],
    hints: null,
    explanation: 'Intensitatea curentului electric se măsoară în amperi (A).'
  },
  {
    exam: 'fizica', type: 'number',
    question: 'Care este valoarea aproximativă a accelerației gravitaționale la suprafața Pământului, în m/s², rotunjită la întreg?',
    correct: 10,
    hints: ['Valoarea exactă este aproximativ 9,8 m/s².'],
    explanation: 'g ≈ 9,8 m/s², care rotunjit la întreg este 10 m/s².'
  },
  {
    exam: 'fizica', type: 'single',
    question: 'Legea lui Ohm stabilește relația dintre:',
    options: ['forță și accelerație', 'tensiune, intensitate și rezistență', 'masă și volum', 'presiune și temperatură'], correct: [1],
    hints: ['Formula: U = I · R.'],
    explanation: 'Legea lui Ohm: tensiunea U = I · R, unde I este intensitatea și R rezistența.'
  }
];

async function seed() {
  await db.init();

  // Golește datele existente (în ordinea dependențelor).
  for (const table of ['attempts', 'questions', 'exams', 'subjects', 'users', 'sqlite_sequence']) {
    await db.run(`DELETE FROM ${table}`);
  }

  const examIds = {};
  for (const s of SUBJECTS) {
    const subject = await db.run('INSERT INTO subjects (name, type) VALUES (?, ?)', [s.name, s.type]);
    const exam = await db.run(
      'INSERT INTO exams (subject_id, title, year) VALUES (?, ?, ?)',
      [subject.lastID, s.examTitle, s.year]
    );
    examIds[s.key] = exam.lastID;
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

  console.log(`Seed gata: ${SUBJECTS.length} materii, ${QUESTIONS.length} întrebări.`);
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Seed eșuat:', err);
    process.exit(1);
  });
