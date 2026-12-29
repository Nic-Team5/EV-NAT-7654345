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

// correct: pentru single/multiple, indici din `options`; pentru boolean, true/false;
// pentru text, răspunsul exact (fără diferențiere de majuscule); pentru number, o valoare.
const QUESTIONS = [
  {
    exam: 'ro-en', type: 'single',
    question: 'Ce semn de punctuație se folosește la sfârșitul unei propoziții enunțiative?',
    options: ['.', ',', ';', '!'], correct: [0],
    hints: ['Este cel mai frecvent semn de punctuație de final de propoziție.'],
    explanation: 'Punctul încheie propozițiile enunțiative.'
  },
  {
    exam: 'ro-en', type: 'boolean',
    question: 'România a devenit stat membru al Uniunii Europene în anul 2007.',
    correct: true,
    hints: ['Aderarea a avut loc la 1 ianuarie 2007.'],
    explanation: 'România a aderat la Uniunea Europeană la 1 ianuarie 2007, împreună cu Bulgaria.'
  },
  {
    exam: 'mat-en', type: 'single',
    question: 'Care este valoarea expresiei 2 + 2 × 2?',
    options: ['4', '6', '8', '0'], correct: [1],
    hints: ['Înmulțirea se face înaintea adunării.'],
    explanation: 'Întâi se calculează 2 × 2 = 4, apoi 2 + 4 = 6.'
  },
  {
    exam: 'ro-bac', type: 'text',
    question: 'Scrie pluralul substantivului „copil”.',
    correct: 'copii',
    hints: ['Forma de plural diferă de cea de singular.'],
    explanation: 'Pluralul substantivului „copil” este „copii”.'
  },
  {
    exam: 'm1', type: 'single',
    question: 'Ce expresie este egală cu 3(x + 2) − 4?',
    options: ['3x + 6 − 4', '3x + 2 − 4', '3x + 6', '3x + 4'], correct: [0],
    hints: ['Înmulțește fiecare termen din paranteză cu 3.'],
    explanation: '3(x + 2) − 4 = 3·x + 3·2 − 4 = 3x + 6 − 4.'
  },
  {
    exam: 'istorie', type: 'single',
    question: 'Cine a domnit în Moldova între 1457 și 1504 și a fost numit „cel Mare”?',
    options: ['Petru Rareș', 'Ștefan cel Mare', 'Vlad Țepeș', 'Mircea cel Bătrân'], correct: [1],
    hints: ['A câștigat bătălia de la Vaslui, în 1475.'],
    explanation: 'Ștefan cel Mare a domnit în Moldova între 1457 și 1504 și a câștigat bătălia de la Vaslui în 1475.'
  },
  {
    exam: 'biologie', type: 'single',
    question: 'Care este funcția principală a stomacului?',
    options: ['Digestia alimentelor', 'Absorbția nutrienților', 'Filtrarea sângelui', 'Transportul oxigenului'], correct: [0],
    hints: ['Este un organ al aparatului digestiv.'],
    explanation: 'Stomacul digeră alimentele cu ajutorul acidului clorhidric, al enzimelor și al mișcărilor mecanice. Absorbția principală are loc în intestinul subțire.'
  },
  {
    exam: 'chimie', type: 'single',
    question: 'Ce element chimic are simbolul „Au”?',
    options: ['Aur', 'Argint', 'Arsen', 'Azot'], correct: [0],
    hints: ['Numărul atomic al elementului este 79.'],
    explanation: 'Simbolul Au provine de la latinescul „aurum”, iar aurul are numărul atomic 79.'
  }
];

async function seed() {
  await db.init();

  // Golește datele existente (în ordinea dependențelor).
  for (const table of ['attempts', 'questions', 'exams', 'subjects', 'users']) {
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
