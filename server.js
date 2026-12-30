const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const crypto = require('crypto');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;
// Render rulează în spatele unui proxy HTTPS: necesar pentru req.protocol = https.
app.set('trust proxy', 1);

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

// Verificarea Google Search Console prin fișier HTML: fișierul poate fi pus
// fie în public/ (servit direct de express.static), fie în rădăcina proiectului.
app.get(/^\/google[a-zA-Z0-9_-]+\.html$/, (req, res, next) => {
  const name = path.basename(req.path);
  for (const candidate of [path.join(__dirname, name), path.join(__dirname, 'public', name)]) {
    if (fs.existsSync(candidate)) return res.type('html').sendFile(candidate);
  }
  next();
});

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Variabile implicite pentru șabloane și SEO.
app.use((req, res, next) => {
  res.locals.currentPage = '';
  const configuredUrl = (process.env.SITE_URL || '').trim().replace(/\/+$/, '');
  res.locals.siteUrl = configuredUrl || `${req.protocol}://${req.get('host')}`;
  res.locals.metaDescription =
    'MateInteractiv – exerciții interactive de matematică pentru Evaluarea Națională și Bacalaureat M1/M2: ' +
    'verificare instantanee, indicii progresive, explicații pas cu pas și simulări cu scor.';
  res.locals.metaRobots = 'index, follow';
  res.locals.canonicalUrl = res.locals.siteUrl + req.path;
  res.locals.siteStructuredData = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'MateInteractiv',
    url: res.locals.siteUrl + '/',
    inLanguage: 'ro',
    description: res.locals.metaDescription
  };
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

// Leagă titlul setului și numele utilizatorului la o listă de încercări.
// Cache-ul evită citirile repetate.
async function attachAttemptContext(attempts) {
  const examCache = new Map();
  const userCache = new Map();
  for (const a of attempts) {
    if (!examCache.has(a.exam_id)) {
      examCache.set(a.exam_id, a.exam_id ? await db.getExam(a.exam_id) : null);
    }
    const exam = examCache.get(a.exam_id);
    a.exam_title = exam ? exam.title : null;

    let username = null;
    if (a.user_id) {
      if (!userCache.has(a.user_id)) userCache.set(a.user_id, await db.getUserById(a.user_id));
      const user = userCache.get(a.user_id);
      username = user ? user.username : null;
    }
    a.username = username;
  }
  return attempts;
}

// Cheie de grupare pentru orașe: ignoră majusculele, diacriticele și diferențele
// de separare („Cluj-Napoca” = „cluj napoca” = „Cluj Napoca”).
function normalizeCityKey(city) {
  return String(city || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[-\u2013\u2014]/g, ' ')
    .replace(/\s+/g, ' ');
}

// Curăță numele orașului: text simplu, fără caractere de control, maximum 60 de caractere.
function sanitizeCity(value) {
  if (typeof value !== 'string') return null;
  const city = value
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60);
  return city || null;
}

// ============ Localizare după IP (pentru statisticile pe orașe) ============
// Orașul este dedus automat din adresa IP a cererii; IP-ul nu este salvat în Firestore.
// Rezultatul este orientativ (IP-uri de VPN/proxy/rețele mobile pot indica alt oraș).
const geoCache = new Map();
const GEO_TTL_MS = 24 * 60 * 60 * 1000;
const GEO_TIMEOUT_MS = 3500;

function cleanClientIp(raw) {
  let ip = String(raw || '').trim();
  if (ip.includes(',')) ip = ip.split(',')[0].trim();
  if (ip.startsWith('::ffff:')) ip = ip.slice(7);
  return ip;
}

function isPrivateIp(ip) {
  if (!ip) return true;
  if (ip === '::1' || ip === '127.0.0.1' || ip === '0.0.0.0') return true;
  if (/^(fe80:|fc|fd)/i.test(ip)) return true;
  const m = ip.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!m) return false;
  const a = Number(m[1]);
  const b = Number(m[2]);
  if (a === 10 || a === 127 || a === 0) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

async function lookupCityByIp(ip) {
  const providers = [
    {
      url: `https://ipwho.is/${encodeURIComponent(ip)}?fields=success,city`,
      pick: (data) => (data && data.success ? data.city : null)
    },
    {
      url: `https://freeipapi.com/api/json/${encodeURIComponent(ip)}`,
      pick: (data) => (data ? data.cityName : null)
    }
  ];
  for (const provider of providers) {
    try {
      const res = await fetch(provider.url, {
        signal: AbortSignal.timeout(GEO_TIMEOUT_MS),
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) continue;
      const data = await res.json();
      const city = sanitizeCity(provider.pick(data) || '');
      if (city) return city;
    } catch (err) {
      // Furnizor indisponibil / timeout – încercăm următorul.
    }
  }
  return null;
}

async function detectCityFromRequest(req) {
  const ip = cleanClientIp(req.ip || (req.headers['x-forwarded-for'] || ''));
  if (!ip || isPrivateIp(ip)) return null;

  const cached = geoCache.get(ip);
  if (cached && cached.expiresAt > Date.now()) return cached.city;

  const city = await lookupCityByIp(ip);
  geoCache.set(ip, { city, expiresAt: Date.now() + GEO_TTL_MS });
  if (geoCache.size > 10000) geoCache.delete(geoCache.keys().next().value);
  return city;
}

// Statistici agregate din încercări: totaluri, defalcarea pe materii și pe orașe.
async function computeAttemptStats() {
  const [attempts, exams, subjects] = await Promise.all([
    db.getAttemptsForStats(),
    db.getExams(),
    db.getSubjects()
  ]);

  const subjectOfExam = new Map(exams.map((e) => [e.id, e.subject_id]));
  const subjectName = new Map(subjects.map((s) => [s.id, s.name]));

  let totalCorrect = 0;
  let totalPossible = 0;
  let maxScore = 0;
  const bySubject = new Map();
  const byCity = new Map();

  for (const a of attempts) {
    totalCorrect += a.score;
    totalPossible += a.total;
    if (a.score > maxScore) maxScore = a.score;

    const percent = a.total ? (a.score / a.total) * 100 : 0;

    const cityKey = normalizeCityKey(a.city);
    let cityAgg = byCity.get(cityKey);
    if (!cityAgg) {
      cityAgg = {
        city: (a.city || '').trim() || 'Nespecificat',
        attempts_count: 0,
        sum_score: 0,
        sum_percent: 0,
        max_percent: 0
      };
      byCity.set(cityKey, cityAgg);
    }
    cityAgg.attempts_count += 1;
    cityAgg.sum_score += a.score;
    cityAgg.sum_percent += percent;
    if (percent > cityAgg.max_percent) cityAgg.max_percent = percent;

    const subjectId = subjectOfExam.get(a.exam_id);
    if (!subjectId) continue;
    let agg = bySubject.get(subjectId);
    if (!agg) {
      agg = { attempts_count: 0, sum_score: 0, max_score: 0 };
      bySubject.set(subjectId, agg);
    }
    agg.attempts_count += 1;
    agg.sum_score += a.score;
    if (a.score > agg.max_score) agg.max_score = a.score;
  }

  const subjectStats = Array.from(bySubject.entries())
    .map(([subjectId, agg]) => ({
      subject_name: subjectName.get(subjectId) || '—',
      attempts_count: agg.attempts_count,
      avg_score: agg.attempts_count ? agg.sum_score / agg.attempts_count : 0,
      max_score: agg.max_score
    }))
    .sort((a, b) => b.attempts_count - a.attempts_count);

  const cityStats = Array.from(byCity.values())
    .map((c) => ({
      city: c.city,
      attempts_count: c.attempts_count,
      avg_score: c.attempts_count ? c.sum_score / c.attempts_count : 0,
      avg_percent: c.attempts_count ? c.sum_percent / c.attempts_count : 0,
      max_percent: Math.round(c.max_percent)
    }))
    .sort((a, b) => {
      // „Nespecificat” mereu la final; restul după numărul de încercări, apoi după procentul mediu.
      const ua = a.city === 'Nespecificat' ? 1 : 0;
      const ub = b.city === 'Nespecificat' ? 1 : 0;
      if (ua !== ub) return ua - ub;
      return b.attempts_count - a.attempts_count || b.avg_percent - a.avg_percent;
    });

  const totalAttempts = attempts.length;
  const avgScore = totalAttempts ? totalCorrect / totalAttempts : 0;
  // Rata de succes = procentul de răspunsuri corecte din toate răspunsurile date.
  const successRate = totalPossible ? Math.round((totalCorrect / totalPossible) * 100) : 0;

  return {
    totalAttempts,
    avgScore,
    maxScore,
    totalCorrect,
    totalPossible,
    successRate,
    failRate: totalPossible ? 100 - successRate : 0,
    subjectStats,
    cityStats
  };
}

// ============ PAGINI ============

app.get('/', wrap(async (req, res) => {
  const subjects = await db.getSubjects();
  const groups = [];
  for (const s of subjects) {
    const exams = await db.getExamsBySubject(s.id);
    for (const e of exams) {
      e.questionCount = await db.countQuestionsByExam(e.id);
    }
    groups.push({ ...s, exams });
  }
  const examCount = await db.countCollection('exams');
  const questionCount = await db.countCollection('questions');
  res.render('index', {
    groups,
    examCount,
    questionCount,
    title: 'Matematică interactivă – antrenament EN și Bac',
    currentPage: 'home',
    metaDescription:
      'MateInteractiv – exerciții interactive de matematică pentru Evaluarea Națională și Bacalaureat M1/M2: ' +
      'verificare instantanee, indicii progresive, explicații pas cu pas și simulări cu scor.'
  });
}));

app.get('/exam/:examId', wrap(async (req, res) => {
  const exam = await db.getExam(req.params.examId);
  if (!exam) return res.status(404).send('Examenul nu a fost găsit');

  const subject = await db.getSubject(exam.subject_id);
  const subjectName = subject ? subject.name : '';
  const questions = await db.getQuestionsByExam(exam.id);
  res.render('exam', {
    exam: { ...exam, subject_name: subjectName },
    examId: exam.id,
    questions,
    title: `${exam.title} - ${subjectName}`,
    currentPage: 'exam',
    metaDescription:
      `${exam.title} – ${subjectName}: ${questions.length} exerciții interactive de matematică ` +
      'cu verificare instantanee, indicii progresive și explicații pas cu pas.'
  });
}));

app.get('/result/:attemptId', wrap(async (req, res) => {
  const attempt = await db.getAttemptWithContext(req.params.attemptId);
  if (!attempt) return res.status(404).send('Rezultatul nu a fost găsit');

  const questions = await db.getQuestionsByExam(attempt.exam_id);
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
    title: 'Rezultatul tău',
    metaRobots: 'noindex, nofollow'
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
    const user = await db.createUser({ username, password_hash: hashPassword(password) });
    res.status(201).json({ message: 'Utilizator înregistrat cu succes', userId: user.id });
  } catch (err) {
    if (err.code === 'USERNAME_EXISTS') {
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
  const user = await db.getUserByUsername(username);
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'Date incorecte' });
  }
  const token = generateToken();
  userSessions.set(token, { id: user.id, username: user.username });
  res.json({ token, user: { id: user.id, username: user.username } });
}));

// ============ ADMIN ============

app.get('/admin/login', (req, res) => {
  res.render('admin-login', { title: 'Autentificare Admin', error: null, metaRobots: 'noindex, nofollow' });
});

app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = generateToken();
    adminSessions.set(token, { username, loginTime: new Date() });
    res.cookie('admin_token', token, { httpOnly: true, sameSite: 'strict', maxAge: 24 * 60 * 60 * 1000 });
    return res.redirect('/admin');
  }
  res.status(401).render('admin-login', {
    title: 'Autentificare Admin',
    error: 'Utilizator sau parolă incorectă',
    metaRobots: 'noindex, nofollow'
  });
});

app.post('/admin/logout', (req, res) => {
  const token = req.cookies?.admin_token;
  if (token) adminSessions.delete(token);
  res.clearCookie('admin_token');
  res.redirect('/admin/login');
});

app.get('/admin', isAdminAuthenticated, wrap(async (req, res) => {
  const [totalUsers, totalExams, recentAttempts, stats] = await Promise.all([
    db.countCollection('users'),
    db.countCollection('exams'),
    db.getRecentAttempts(20),
    computeAttemptStats()
  ]);
  await attachAttemptContext(recentAttempts);

  res.render('admin-dashboard', {
    title: 'Panou Admin',
    metaRobots: 'noindex, nofollow',
    totalUsers,
    totalExams,
    totalAttempts: stats.totalAttempts,
    avgScore: Math.round(stats.avgScore * 10) / 10,
    maxScore: stats.maxScore,
    successRate: stats.successRate,
    failRate: stats.failRate,
    totalCorrect: stats.totalCorrect,
    totalPossible: stats.totalPossible,
    recentAttempts,
    subjectStats: stats.subjectStats.slice(0, 10),
    cityStats: stats.cityStats
  });
}));

app.get('/api/admin/stats', isAdminAuthenticated, wrap(async (req, res) => {
  const [totalUsers, totalExams, stats] = await Promise.all([
    db.countCollection('users'),
    db.countCollection('exams'),
    computeAttemptStats()
  ]);
  res.json({
    totalUsers,
    totalExams,
    totalAttempts: stats.totalAttempts,
    avgScore: Math.round(stats.avgScore * 10) / 10
  });
}));

app.get('/api/admin/attempts', isAdminAuthenticated, wrap(async (req, res) => {
  const rows = await db.getAttempts();
  await attachAttemptContext(rows);
  res.json(rows);
}));

app.get('/api/admin/subjects', isAdminAuthenticated, wrap(async (req, res) => {
  const stats = await computeAttemptStats();
  res.json(stats.subjectStats);
}));

app.get('/api/admin/cities', isAdminAuthenticated, wrap(async (req, res) => {
  const stats = await computeAttemptStats();
  res.json(stats.cityStats);
}));

// ============ SEO: robots.txt + sitemap.xml ============

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    'User-agent: *\n' +
    'Allow: /\n' +
    'Disallow: /admin\n' +
    'Disallow: /api/\n' +
    'Disallow: /result/\n' +
    '\n' +
    `Sitemap: ${res.locals.siteUrl}/sitemap.xml\n`
  );
});

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

app.get('/sitemap.xml', wrap(async (req, res) => {
  const exams = await db.getExams();
  const base = res.locals.siteUrl;
  const urls = [
    { loc: `${base}/`, changefreq: 'weekly', priority: '1.0' }
  ];
  for (const exam of exams) {
    urls.push({
      loc: `${base}/exam/${encodeURIComponent(exam.id)}`,
      changefreq: 'monthly',
      priority: '0.8'
    });
  }
  const today = new Date().toISOString().slice(0, 10);
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    urls.map((u) =>
      '  <url>\n' +
      `    <loc>${escapeXml(u.loc)}</loc>\n` +
      `    <lastmod>${today}</lastmod>\n` +
      `    <changefreq>${u.changefreq}</changefreq>\n` +
      `    <priority>${u.priority}</priority>\n` +
      '  </url>'
    ).join('\n') +
    '\n</urlset>\n';
  res.type('application/xml').send(xml);
}));

// ============ API PUBLIC ============

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/subjects', wrap(async (req, res) => {
  const subjects = await db.getSubjects();
  // Aceeași ordonare ca înainte: ORDER BY name.
  subjects.sort((a, b) => String(a.name).localeCompare(String(b.name), 'ro'));
  res.json(subjects);
}));

app.get('/api/subjects/:id', wrap(async (req, res) => {
  const subject = await db.getSubject(req.params.id);
  if (!subject) return res.status(404).json({ error: 'Materie negăsită' });
  res.json(subject);
}));

app.get('/api/subjects/:id/exams', wrap(async (req, res) => {
  const exams = await db.getExamsBySubject(req.params.id);
  // Sortare după an desc: seturile fără an (null) ajung la final.
  exams.sort((a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity));
  res.json(exams);
}));

app.get('/api/exams/:examId', wrap(async (req, res) => {
  const exam = await db.getExam(req.params.examId);
  if (!exam) return res.status(404).json({ error: 'Examen negăsit' });
  res.json(exam);
}));

app.get('/api/exams/:examId/questions', wrap(async (req, res) => {
  res.json(await db.getQuestionsByExam(req.params.examId));
}));

// Verificare instantanee pentru modul Învățare: răspunsul corect nu este expus
// în pagina HTML, ci doar după ce elevul trimite o încercare.
app.post('/api/questions/:id/check', wrap(async (req, res) => {
  const q = await db.getQuestion(req.params.id);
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
  const examId = req.params.examId;
  const { answers, userId } = req.body;
  if (!answers || typeof answers !== 'object') {
    return res.status(400).json({ error: 'Raspunsurile sunt necesare' });
  }

  const exam = await db.getExam(examId);
  if (!exam) return res.status(404).json({ error: 'Examen negăsit' });

  const questions = await db.getQuestionsByExam(examId);
  if (!questions.length) return res.status(400).json({ error: 'Examenul nu are întrebări' });

  let score = 0;
  for (const q of questions) {
    if (isCorrect(q, answers[q.id])) score += 1;
  }

  // Salvăm user_id doar dacă utilizatorul există (altfel rămâne anonim).
  let uid = null;
  if (userId && typeof userId === 'string') {
    const user = await db.getUserById(userId);
    if (user) uid = user.id;
  }

  const total = questions.length;
  const detectedCity = await detectCityFromRequest(req);
  const result = await db.createAttempt({
    user_id: uid,
    exam_id: examId,
    answers: JSON.stringify(answers),
    score,
    total,
    city: detectedCity
  });

  res.json({
    score,
    total,
    attemptId: result.id,
    percentage: Math.round((score / total) * 100)
  });
}));

app.get('/api/attempts/:id', wrap(async (req, res) => {
  const attempt = await db.getAttempt(req.params.id);
  if (!attempt) return res.status(404).json({ error: 'Rezultat negăsit' });
  res.json(attempt);
}));

// Lista tuturor încercărilor conține date ale utilizatorilor, deci e doar pentru admin.
app.get('/api/attempts', isAdminAuthenticated, wrap(async (req, res) => {
  res.json(await db.getAttempts());
}));

app.get('/api/progress', wrap(async (req, res) => {
  const attempts = await db.getAttempts();
  res.json({ user: { id: 1, username: 'elev' }, attempts });
}));

app.get('/api/exams/:examId/tutor', wrap(async (req, res) => {
  const exam = await db.getExam(req.params.examId);
  if (!exam) return res.status(404).json({ error: 'Examen negăsit' });

  const subject = await db.getSubject(exam.subject_id);
  const questions = await db.getQuestionsByExam(exam.id);
  res.json({
    exam: { title: exam.title, subject: subject ? subject.name : null },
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
    const n = await db.countQuestions();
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
