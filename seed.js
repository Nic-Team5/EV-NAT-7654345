const db = require('./db');
const { getDb } = require('./db');

// Seed data for subjects, exams, and questions
async function seed() {
  const db = getDb();
  
  // Clear existing data
  await db.run(`DELETE FROM attempts`);
  await db.run(`DELETE FROM questions`);
  await db.run(`DELETE FROM exams`);
  await db.run(`DELETE FROM subjects`);
  await db.run(`DELETE FROM users`);

  // Insert subjects
  const subjects = [
    { name: 'Romanian', type: 'evaluare-nationala' },
    { name: 'Matematică', type: 'evaluare-nationala' },
    { name: 'Română', type: 'bacalaureat' },
    { name: 'Matematică M1', type: 'bacalaureat' },
    { name: 'Matematică M2', type: 'bacalaureat' },
    { name: 'Istorie', type: 'bacalaureat' },
    { name: 'Geografie', type: 'bacalaureat' },
    { name: 'Biologie', type: 'bacalaureat' },
    { name: 'Chimie', type: 'bacalaureat' },
    { name: 'Fizică', type: 'bacalaureat' }
  ];

  const subjectIds = {};
  for (const subj of subjects) {
    const result = await db.run(`INSERT INTO subjects (name, type) VALUES (?, ?)`, [subj.name, subj.type]);
    subjectIds[subj.name] = result.lastID;
  }

  // Insert exams
  const exams = [
    { subjectId: subjectIds['Romanian'], title: 'Evaluare Națională 2024', year: 2024 },
    { subjectId: subjectIds['Matematică'], title: 'Evaluare Națională 2024', year: 2024 },
    { subjectId: subjectIds['Română'], title: 'Bacalaureat 2024', year: 2024 },
    { subjectId: subjectIds['Matematică M1'], title: 'Bacalaureat M1 2024', year: 2024 },
    { subjectId: subjectIds['Matematică M2'], title: 'Bacalaureat M2 2024', year: 2024 },
    { subjectId: subjectIds['Istorie'], title: 'Bacalaureat Istorie 2024', year: 2024 },
    { subjectId: subjectIds['Geografie'], title: 'Bacalaureat Geografie 2024', year: 2024 },
    { subjectId: subjectIds['Biologie'], title: 'Bacalaureat Biologie 2024', year: 2024 },
    { subjectId: subjectIds['Chimie'], title: 'Bacalaureat Chimie 2024', year: 2024 },
    { subjectId: subjectIds['Fizică'], title: 'Bacalaureat Fizică 2024', year: 2024 }
  ];

  const examIds = {};
  for (const exam of exams) {
    const result = await db.run(`INSERT INTO exams (subject_id, title, year) VALUES (?, ?, ?)`, [exam.subjectId, exam.title, exam.year]);
    examIds[exam.title] = result.lastID;
  }

  // Insert questions (sample data)
  const questions = [
    // Evaluare Națională - Romanian
    {
      examId: examIds['Evaluare Națională 2024'],
      type: 'single',
      question: 'Ce este cea mai comună expresie de punctuare în limba română?',
      options: JSON.stringify(['.', ',', ';', '!']),
      correct: JSON.stringify([0]),
      hints: JSON.stringify(['Punctuatie simplă', 'Folosește pentru propoziții']),
      explanation: 'Punctul este cea mai comună expresie de punctuare în limba română, folosită pentru a separa propoziții.'
    },
    {
      examId: examIds['Evaluare Națională 2024'],
      type: 'boolean',
      question: 'România este un stat în Uniunea Europeană.',
      options: JSON.stringify(['', '']),
      correct: JSON.stringify(true),
      hints: JSON.stringify(['Verifică în 2023']),
      explanation: 'România a devenit membru al Uniunii Europene în anul 2007 și este în cursul de membreship.'
    },
    // Evaluare Națională - Matematică
    {
      examId: examIds['Evaluare Națională 2024'],
      type: 'single',
      question: 'Ce reprezintă următoarele: 2 + 2 × 2 = ?',
      options: JSON.stringify(['4', '6', '8', '0']),
      correct: JSON.stringify([1]),
      hints: JSON.stringify(['Ordre de operare: multiplică înainte de adunare']),
      explanation: 'În matematică, multiplicarea este realizată înainte de adunare, deci 2 × 2 = 4, apoi 2 + 4 = 6.'
    },
    // Bacalaureat - Română
    {
      examId: examIds['Bacalaureat 2024'],
      type: 'text',
      question: 'Spune ce înseamnă „fără de „și” în contextul unei propoziții românești.',
      options: JSON.stringify(['']),
      correct: JSON.stringify('Fără „și” înseamnă că propoziția este o listă de elemente, fiecare separat de virgulă sau punct, fără a folosi „și”'),
      hints: JSON.stringify(['Caută în dicționarul limbii românești']),
      explanation: '„Fără de „și”” este o expresie care indică o listă de elemente, fiecare separat de virgulă sau punct, fără a folosi „și” ca conectiv în propoziție.'
    },
    // Bacalaureat - Matematică M1
    {
      examId: examIds['Bacalaureat M1 2024'],
      type: 'single',
      question: 'Ce expresie este egală cu 3(x + 2) - 4?',
      options: JSON.stringify(['3x + 6 - 4', '3x + 2 - 4', '3x + 6', '3x + 4']),
      correct: JSON.stringify([0]),
      hints: JSON.stringify(['Distribuie factorul 3 în toate termenele parantele']),
      explanation: 'Distribuirea factorului 3 în parante: 3 × x + 3 × 2 - 4 = 3x + 6 - 4.'
    },
    // Bacalaureat - Istorie
    {
      examId: examIds['Bacalaureat Istorie 2024'],
      type: 'single',
      question: 'Care este considerat primul monarh al României care a consolidat unitatea statului?',
      options: JSON.stringify(['Petru I', 'Stefan cel Mare', 'Vlad Țepeș', 'Ion I Cozma']),
      correct: JSON.stringify([1]),
      hints: JSON.stringify(['Rege al Basarabilor, a reunit Moldova și Țara Românească']),
      explanation: 'Stefan cel Mare (Stefan I) a consolidat unitatea statului în anul 1590, fiind considerat primul monarh al României unitate.'
    },
    // Bacalaureat - Biologie
    {
      examId: examIds['Bacalaureat Biologie 2024'],
      type: 'single',
      question: 'Care este funcția principală a stomacului?',
      options: JSON.stringify(['Digestie', 'Absorție de nutrienti', 'Filtrare sangivă', 'Transport aerian']),
      correct: JSON.stringify([0]),
      hints: JSON.stringify(['Sărbători: digestie alimentară']),
      explanation: 'Stomacul este un organ din sistemul digestiv care are funcția principală de digestie a alimintelor prin acizitate și mișcări mecanice.'
    },
    // Bacalaureat - Chimie
    {
      examId: examIds['Bacalaureat Chimie 2024'],
      type: 'single',
      question: 'Ce element are simbolul chimic „Au”?',
      options: JSON.stringify(['Aur', 'Uran', 'Arsen', 'Azen']),
      correct: JSON.stringify([0]),
      hints: JSON.stringify(['Elementul 79 în tabelul perioană')),
      explanation: 'Simbolul chimic „Au” provine din latină „aurum” și corespunde elementului Aur, cu numărul atom 79.'
    }
  ];

  for (const q of questions) {
    await db.run(
      `INSERT INTO questions (exam_id, type, question, options, correct, hints, explanation) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [q.examId, q.type, q.question, q.options, q.correct, q.hints, q.explanation]
    );
  }

  console.log('Seeding completed successfully!');
}

seed().catch(console.error);