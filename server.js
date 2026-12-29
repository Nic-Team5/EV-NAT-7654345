const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// Credențiale admin: setate în .env (ADMIN_USER / ADMIN_PASS). Valorile implicite sunt doar pentru dezvoltare.
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'parola123';

// Sesiuni în memorie (se pierd la repornirea serverului).
const adminSessions = new Map();
const userSessions = new Map();

// ============ MIDDLEWARE ============
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Variabilă implicită pentru navbar (evită ReferenceError în șabloane).
app.use((req, res, next) => {
  res.locals.currentPage = '';
  next();
});

// Express 4 nu prinde erorile din funcțiile async; wrapper-ul le trimite la handler-ul de erori.
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ============ HELPERE ============
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, 'hex');
  return expected.length === test.length && crypto.timingSafeEqual(expected, test);
}

function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

function isAdminAuthenticated(req, res, next) {
  const bearer = (req.headers.authorization || '').replace('Bearer ', '');
  const token = req.cookies?.admin_token || bearer;
  if (token && adminSessions.has(token)) return next();
  if (req.path.startsWith('/api/')) return res.status(401).json({ error: 'Neautorizat' });
  return res.redirect('/admin/login');
}

// Clientul trimite pentru fiecare întrebare un șir JSON cu un array de valori, ex: '["1"]' sau '[]'.
function parseAnswer(raw) {
  if (raw === undefined || raw === null || raw === '') return [];
  try {
    const value = JSON.parse(raw);
    return Array.isArray(value) ? value.map(String) : [String(value)];
  } catch {
    return [String(raw)];
  }
}

function isCorrect(q, raw) {
  const given = parseAnswer(raw);
  const correct = JSON.parse(q.correct);

  switch (q.type) {
    case 'single':
      return given.length === 1 && Number(given[0]) === correct[0];
    case 'multiple': {
      const g = given.map(Number).sort((a, b) => a - b);
      const c = [...correct].sort((a, b) => a - b);
      return g.length === c.length && g.every((v, i) => v === c[i]);
    }
    case 'boolean':
      return given.length === 1 && given[0] === String(correct);
    case 'text':
      return given.length === 1 && given[0].trim().toLowerCase() === String(correct).trim().toLowerCase();
    case 'number': {
      const n = parseFloat(given[0]);
      return given.length === 1 && !isNaN(n) && Math.abs(n - Number(correct)) < 0.001;
    }
    default:
      return false;
  }
}

function labelFor(q, value) {
  if (q.type === 'single' || q.type === 'multiple') {
    const options = JSON.parse(q.options);
    return options[Number(value)] ?? '—';
  }
  if (q.type === 'boolean') return String(value) === 'true' ? 'Adevărat' : 'Fals';
  return String(value);
}

function answerText(q, values) {
  if (!values.length) return 'Fără răspuns';
  return values.map((v) => labelFor(q, v)).join(', ');
}

function correctText(q) {
  const correct = JSON.parse(q.correct);
  const list = Array.isArray(correct) ? correct : [correct];
  return list.map((v) => labelFor(q, v)).join(', ');
}

// ============ PAGINI ============

app.get('/', wrap(async (req, res) => {
  const subjects = await db.all(`SELECT * FROM subjects ORDER BY id`);
  const groups = [];
  for (const s of subjects) {
    const exams = await db.all(
      `SELECT e.*, (SELECT COUNT(*) FROM questions q WHERE q.exam_id = e.id) AS questionCount
       FROM exams e WHERE e.subject_id = ? ORDER BY e.id`,
      [s.id]
    );
    groups.push({ ...s, exams });
  }
  const totals = await db.get(`
    SELECT (SELECT COUNT(*) FROM exams) AS examCount, (SELECT COUNT(*) FROM questions) AS questionCount`);
  res.render('index', {
    groups,
    examCount: totals.examCount,
    questionCount: totals.questionCount,
    title: 'Matematică interactivă – antrenament EN și Bac',
    currentPage: 'home'
  });
}));

app.get('/exam/:examId', wrap(async (req, res) => {
  const exam = await db.get(
    `SELECT e.*, s.name AS subject_name FROM exams e
     JOIN subjects s ON e.subject_id = s.id WHERE e.id = ?`,
    [req.params.examId]
  );
  if (!exam) return res.status(404).send('Examenul nu a fost găsit');

  const questions = await db.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [exam.id]);
  res.render('exam', {
    exam,
    examId: exam.id,
    questions,
    title: `${exam.title} - ${exam.subject_name}`,
    currentPage: 'exam'
  });
}));

app.get('/result/:attemptId', wrap(async (req, res) => {
  const attempt = await db.get(
    `SELECT a.*, e.title AS exam_title, e.id AS exam_id, s.name AS subject_name
     FROM attempts a
     JOIN exams e ON a.exam_id = e.id
     JOIN subjects s ON e.subject_id = s.id
     WHERE a.id = ?`,
    [req.params.attemptId]
  );
  if (!attempt) return res.status(404).send('Rezultatul nu a fost găsit');

  const questions = await db.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [attempt.exam_id]);
  const answers = JSON.parse(attempt.answers || '{}');

  const review = questions.map((q, i) => {
    const raw = answers[q.id];
    return {
      number: i + 1,
      question: q.question,
      correct: isCorrect(q, raw),
      yourAnswer: answerText(q, parseAnswer(raw)),
      correctAnswer: correctText(q),
      explanation: q.explanation
    };
  });

  res.render('result', {
    attempt,
    review,
    percentage: attempt.total ? Math.round((attempt.score / attempt.total) * 100) : 0,
    title: 'Rezultatul tău'
  });
}));

// ============ AUTH ============

app.post('/api/auth/register', wrap(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!username || !password) {
    return res.status(400).json({ error: 'Utilizatorul și parola sunt necesare' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Parola trebuie să aibă cel puțin 6 caractere' });
  }
  try {
    const result = await db.run(
      `INSERT INTO users (username, password_hash) VALUES (?, ?)`,
      [username, hashPassword(password)]
    );
    res.status(201).json({ message: 'Utilizator înregistrat cu succes', userId: result.lastID });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Utilizatorul există deja' });
    }
    throw err;
  }
}));

app.post('/api/auth/login', wrap(async (req, res) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');
  if (!username || !password) {
    return res.status(400).json({ error: 'Utilizatorul și parola sunt necesare' });
  }
  const user = await db.get(`SELECT * FROM users WHERE username = ?`, [username]);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Date incorecte' });
  }
  const token = generateToken();
  userSessions.set(token, { id: user.id, username: user.username });
  res.json({ token, user: { id: user.id, username: user.username } });
}));

// ============ ADMIN ============

app.get('/admin/login', (req, res) => {
  res.render('admin-login', { title: 'Autentificare Admin', error: null });
});

app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = generateToken();
    adminSessions.set(token, { username, loginTime: new Date() });
    res.cookie('admin_token', token, { httpOnly: true, sameSite: 'strict', maxAge: 24 * 60 * 60 * 1000 });
    return res.redirect('/admin');
  }
  res.status(401).render('admin-login', { title: 'Autentificare Admin', error: 'Utilizator sau parolă incorectă' });
});

app.post('/admin/logout', (req, res) => {
  const token = req.cookies?.admin_token;
  if (token) adminSessions.delete(token);
  res.clearCookie('admin_token');
  res.redirect('/admin/login');
});

app.get('/admin', isAdminAuthenticated, wrap(async (req, res) => {
  const totals = await db.get(`
    SELECT
      (SELECT COUNT(*) FROM users) AS totalUsers,
      (SELECT COUNT(*) FROM exams) AS totalExams,
      (SELECT COUNT(*) FROM attempts) AS totalAttempts,
      (SELECT AVG(score) FROM attempts) AS avgScore,
      (SELECT MAX(score) FROM attempts) AS maxScore`);
  const recentAttempts = await db.all(`
    SELECT a.*, u.username, e.title AS exam_title
    FROM attempts a
    LEFT JOIN users u ON a.user_id = u.id
    LEFT JOIN exams e ON a.exam_id = e.id
    ORDER BY a.created_at DESC, a.id DESC LIMIT 20`);
  const subjectStats = await db.all(`
    SELECT s.name AS subject_name, COUNT(a.id) AS attempts_count, AVG(a.score) AS avg_score
    FROM attempts a
    JOIN exams e ON a.exam_id = e.id
    JOIN subjects s ON e.subject_id = s.id
    GROUP BY s.id ORDER BY attempts_count DESC LIMIT 10`);

  res.render('admin-dashboard', {
    title: 'Panou Admin',
    totalUsers: totals.totalUsers,
    totalExams: totals.totalExams,
    totalAttempts: totals.totalAttempts,
    avgScore: Math.round((totals.avgScore || 0) * 10) / 10,
    maxScore: totals.maxScore || 0,
    recentAttempts,
    subjectStats
  });
}));

app.get('/api/admin/stats', isAdminAuthenticated, wrap(async (req, res) => {
  const totals = await db.get(`
    SELECT
      (SELECT COUNT(*) FROM users) AS totalUsers,
      (SELECT COUNT(*) FROM exams) AS totalExams,
      (SELECT COUNT(*) FROM attempts) AS totalAttempts,
      (SELECT AVG(score) FROM attempts) AS avgScore`);
  res.json({
    totalUsers: totals.totalUsers,
    totalExams: totals.totalExams,
    totalAttempts: totals.totalAttempts,
    avgScore: Math.round((totals.avgScore || 0) * 10) / 10
  });
}));

app.get('/api/admin/attempts', isAdminAuthenticated, wrap(async (req, res) => {
  const rows = await db.all(`
    SELECT a.*, u.username, e.title AS exam_title
    FROM attempts a
    LEFT JOIN users u ON a.user_id = u.id
    LEFT JOIN exams e ON a.exam_id = e.id
    ORDER BY a.created_at DESC, a.id DESC`);
  res.json(rows);
}));

app.get('/api/admin/subjects', isAdminAuthenticated, wrap(async (req, res) => {
  const rows = await db.all(`
    SELECT s.name AS subject_name, COUNT(a.id) AS attempts_count,
           AVG(a.score) AS avg_score, MAX(a.score) AS max_score
    FROM attempts a
    JOIN exams e ON a.exam_id = e.id
    JOIN subjects s ON e.subject_id = s.id
    GROUP BY s.id ORDER BY attempts_count DESC`);
  res.json(rows);
}));

// ============ API PUBLIC ============

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/subjects', wrap(async (req, res) => {
  res.json(await db.all(`SELECT * FROM subjects ORDER BY name`));
}));

app.get('/api/subjects/:id', wrap(async (req, res) => {
  const subject = await db.get(`SELECT * FROM subjects WHERE id = ?`, [req.params.id]);
  if (!subject) return res.status(404).json({ error: 'Materie negăsită' });
  res.json(subject);
}));

app.get('/api/subjects/:id/exams', wrap(async (req, res) => {
  res.json(await db.all(`SELECT * FROM exams WHERE subject_id = ? ORDER BY year DESC`, [req.params.id]));
}));

app.get('/api/exams/:examId', wrap(async (req, res) => {
  const exam = await db.get(`SELECT * FROM exams WHERE id = ?`, [req.params.examId]);
  if (!exam) return res.status(404).json({ error: 'Examen negăsit' });
  res.json(exam);
}));

app.get('/api/exams/:examId/questions', wrap(async (req, res) => {
  res.json(await db.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [req.params.examId]));
}));

// Verificare instantanee pentru modul Învățare: răspunsul corect nu este expus
// în pagina HTML, ci doar după ce elevul trimite o încercare.
app.post('/api/questions/:id/check', wrap(async (req, res) => {
  const q = await db.get(`SELECT * FROM questions WHERE id = ?`, [req.params.id]);
  if (!q) return res.status(404).json({ error: 'Întrebare negăsită' });

  const raw = req.body.answer;
  if (!parseAnswer(raw).length) {
    return res.status(400).json({ error: 'Scrie sau alege un răspuns înainte de verificare' });
  }

  res.json({
    correct: isCorrect(q, raw),
    correctAnswer: correctText(q),
    solution: JSON.parse(q.correct),
    explanation: q.explanation || null
  });
}));

app.post('/api/exams/:examId/attempts', wrap(async (req, res) => {
  const examId = Number(req.params.examId);
  const { answers, userId } = req.body;
  if (!answers || typeof answers !== 'object') {
    return res.status(400).json({ error: 'Raspunsurile sunt necesare' });
  }

  const exam = await db.get(`SELECT id FROM exams WHERE id = ?`, [examId]);
  if (!exam) return res.status(404).json({ error: 'Examen negăsit' });

  const questions = await db.all(`SELECT * FROM questions WHERE exam_id = ?`, [examId]);
  if (!questions.length) return res.status(400).json({ error: 'Examenul nu are întrebări' });

  let score = 0;
  for (const q of questions) {
    if (isCorrect(q, answers[q.id])) score += 1;
  }

  // Salvăm user_id doar dacă utilizatorul există (altfel rămâne anonim).
  let uid = null;
  if (userId) {
    const user = await db.get(`SELECT id FROM users WHERE id = ?`, [userId]);
    if (user) uid = user.id;
  }

  const total = questions.length;
  const result = await db.run(
    `INSERT INTO attempts (user_id, exam_id, answers, score, total) VALUES (?, ?, ?, ?, ?)`,
    [uid, examId, JSON.stringify(answers), score, total]
  );

  res.json({
    score,
    total,
    attemptId: result.lastID,
    percentage: Math.round((score / total) * 100)
  });
}));

app.get('/api/attempts/:id', wrap(async (req, res) => {
  const attempt = await db.get(`SELECT * FROM attempts WHERE id = ?`, [req.params.id]);
  if (!attempt) return res.status(404).json({ error: 'Rezultat negăsit' });
  res.json(attempt);
}));

// Lista tuturor încercărilor conține date ale utilizatorilor, deci e doar pentru admin.
app.get('/api/attempts', isAdminAuthenticated, wrap(async (req, res) => {
  res.json(await db.all(`SELECT * FROM attempts ORDER BY created_at DESC, id DESC`));
}));

app.get('/api/progress', wrap(async (req, res) => {
  const attempts = await db.all(`SELECT * FROM attempts ORDER BY created_at DESC, id DESC`);
  res.json({ user: { id: 1, username: 'elev' }, attempts });
}));

app.get('/api/exams/:examId/tutor', wrap(async (req, res) => {
  const exam = await db.get(
    `SELECT e.title, s.name AS subject FROM exams e
     JOIN subjects s ON e.subject_id = s.id WHERE e.id = ?`,
    [req.params.examId]
  );
  if (!exam) return res.status(404).json({ error: 'Examen negăsit' });

  const questions = await db.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [req.params.examId]);
  res.json({
    exam,
    questions: questions.map((q) => ({
      id: q.id,
      type: q.type,
      question: q.question,
      hints: q.hints ? JSON.parse(q.hints) : []
    }))
  });
}));

// ============ 404 & ERORI ============

app.use((req, res) => {
  if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'Ruta nu există' });
  res.status(404).send('Pagina nu a fost găsită');
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  if (res.headersSent) return;
  if (req.path.startsWith('/api/')) {
    return res.status(500).json({ error: 'Ceva nu a mers bine!' });
  }
  res.status(500).send('Ceva nu a mers bine!');
});

// ============ PORNIRE ============

db.init()
  .then(async () => {
    // La prima pornire cu baza de date goală (ex. deploy nou pe Render),
    // încărcăm automat banca de exerciții, fără a șterge datele existente.
    const { n } = await db.get(`SELECT COUNT(*) AS n FROM questions`);
    if (!n) {
      console.log('Baza de date goală – încarc exercițiile (seed)...');
      await require('./seed').seed();
    }
    app.listen(PORT, () => {
      console.log(`Server pornit pe http://localhost:${PORT}`);
      console.log(`Admin: http://localhost:${PORT}/admin/login`);
    });
  })
  .catch((err) => {
    console.error('Nu am putut inițializa baza de date:', err);
    process.exit(1);
  });
