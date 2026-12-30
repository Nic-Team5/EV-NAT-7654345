const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

// Firestore este singura bază de date a aplicației (colecțiile: users, subjects,
// exams, questions, attempts). Accesul se face exclusiv din server, prin Firebase Admin SDK.
let firestore = null;

// Credențialele contului de serviciu pot veni din variabile de mediu (vezi .env.example):
//   1. FIREBASE_SERVICE_ACCOUNT        – JSON-ul contului de serviciu, într-o singură variabilă
//   2. FIREBASE_SERVICE_ACCOUNT_PATH   – calea către fișierul JSON (ex. /etc/secrets/...)
//   3. GOOGLE_APPLICATION_CREDENTIALS  – variabila standard Google
//   4. FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY
function parseServiceAccountJson(raw) {
  const text = String(raw).trim();
  const invalid = () => new Error('FIREBASE_SERVICE_ACCOUNT nu conține un JSON valid.');
  let parsed;
  try {
    parsed = JSON.parse(text);
    // Unele panouri păstrează valoarea împachetată între ghilimele (JSON string).
    if (typeof parsed === 'string') parsed = JSON.parse(parsed);
  } catch (err) {
    if (text.length > 1 && text.startsWith("'") && text.endsWith("'")) {
      try { parsed = JSON.parse(text.slice(1, -1)); } catch (e) { parsed = null; }
    }
    if (!parsed) throw invalid();
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw invalid();
  const missing = ['project_id', 'client_email', 'private_key'].filter((key) => !parsed[key]);
  if (missing.length) {
    throw new Error('FIREBASE_SERVICE_ACCOUNT nu conține câmpurile: ' + missing.join(', '));
  }
  return parsed;
}

function loadServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw && raw.trim()) {
    const parsed = parseServiceAccountJson(raw);
    parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
    return parsed;
  }

  const keyPath = (process.env.FIREBASE_SERVICE_ACCOUNT_PATH || process.env.GOOGLE_APPLICATION_CREDENTIALS || '').trim();
  if (keyPath) {
    const resolved = path.isAbsolute(keyPath) ? keyPath : path.resolve(__dirname, keyPath);
    try {
      // eslint-disable-next-line global-require, import/no-dynamic-require
      return require(resolved);
    } catch (err) {
      throw new Error(`Nu pot citi fișierul cu credențiale Firebase: ${resolved}`);
    }
  }

  const projectId = process.env.FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
  const privateKey = (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n');
  if (projectId && clientEmail && privateKey) {
    return { project_id: projectId, client_email: clientEmail, private_key: privateKey };
  }

  return null;
}

// Inițializează conexiunea Firebase Admin o singură dată, la pornirea serverului.
function init() {
  if (firestore) return Promise.resolve();
  try {
    const credentials = loadServiceAccount();
    if (!credentials) {
      throw new Error(
        'Credențialele Firebase lipsesc. Setează FIREBASE_SERVICE_ACCOUNT (JSON) sau ' +
        'FIREBASE_SERVICE_ACCOUNT_PATH / GOOGLE_APPLICATION_CREDENTIALS, ori ' +
        'FIREBASE_PROJECT_ID + FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY.'
      );
    }
    if (!getApps().length) initializeApp({ credential: cert(credentials) });
    firestore = getFirestore();
    return Promise.resolve();
  } catch (err) {
    return Promise.reject(err);
  }
}

function getDb() {
  if (!firestore) throw new Error('Firestore nu a fost inițializat. Apelează db.init() mai întâi.');
  return firestore;
}

function col(name) {
  return getDb().collection(name);
}

function toModel(snap) {
  if (!snap || !snap.exists) return null;
  return { id: snap.id, ...snap.data() };
}

// ID-urile de document Firestore nu pot conține '/', nu pot fi goale și nu pot fi '.' sau '..'.
// Validăm înainte de .doc(id) ca un ID invalid din URL să dea 404, nu eroare 500.
function isValidDocId(id) {
  return typeof id === 'string' && id.length > 0 && !id.includes('/') && id !== '.' && id !== '..';
}

// Ordine stabilă după câmpul `order` (păstrează ordinea definită în seed).
function byOrder(a, b) {
  const ao = Number.isFinite(a.order) ? a.order : Number.MAX_SAFE_INTEGER;
  const bo = Number.isFinite(b.order) ? b.order : Number.MAX_SAFE_INTEGER;
  if (ao !== bo) return ao - bo;
  return String(a.id).localeCompare(String(b.id));
}

// Formatul 'YYYY-MM-DD HH:MM:SS' (UTC), afișat direct în interfață.
function nowString() {
  return new Date().toISOString().slice(0, 19).replace('T', ' ');
}

// ============ CONTOARE ============

async function countCollection(name) {
  const snap = await col(name).count().get();
  return snap.data().count || 0;
}

async function countQuestions() {
  return countCollection('questions');
}

async function countQuestionsByExam(examId) {
  const snap = await col('questions').where('exam_id', '==', examId).count().get();
  return snap.data().count || 0;
}

// ============ MATERII ============

async function getSubjects() {
  const snap = await col('subjects').get();
  return snap.docs.map(toModel).sort(byOrder);
}

async function getSubject(id) {
  if (!isValidDocId(id)) return null;
  const snap = await col('subjects').doc(id).get();
  return toModel(snap);
}

// ============ SETURI DE EXAMEN ============

async function getExams() {
  const snap = await col('exams').get();
  return snap.docs.map(toModel).sort(byOrder);
}

async function getExam(id) {
  if (!isValidDocId(id)) return null;
  const snap = await col('exams').doc(id).get();
  return toModel(snap);
}

async function getExamsBySubject(subjectId) {
  if (!isValidDocId(subjectId)) return [];
  const snap = await col('exams').where('subject_id', '==', subjectId).get();
  return snap.docs.map(toModel).sort(byOrder);
}

// ============ ÎNTREBĂRI ============

async function getQuestionsByExam(examId) {
  if (!isValidDocId(examId)) return [];
  const snap = await col('questions').where('exam_id', '==', examId).get();
  return snap.docs.map(toModel).sort(byOrder);
}

async function getQuestion(id) {
  if (!isValidDocId(id)) return null;
  const snap = await col('questions').doc(id).get();
  return toModel(snap);
}

// ============ UTILIZATORI ============

async function getUserByUsername(username) {
  const snap = await col('users').where('username', '==', String(username)).limit(1).get();
  return snap.empty ? null : toModel(snap.docs[0]);
}

async function getUserById(id) {
  if (!isValidDocId(id)) return null;
  const snap = await col('users').doc(id).get();
  return toModel(snap);
}

async function createUser({ username, password_hash }) {
  const existing = await getUserByUsername(username);
  if (existing) {
    const err = new Error('Utilizatorul există deja');
    err.code = 'USERNAME_EXISTS';
    throw err;
  }
  const ref = await col('users').add({
    username,
    password_hash,
    created_at: nowString()
  });
  return { id: ref.id };
}

// ============ ÎNCERCĂRI ============

async function createAttempt({ user_id = null, exam_id, answers, score, total, city = null }) {
  const ref = await col('attempts').add({
    user_id: user_id || null,
    exam_id,
    answers: typeof answers === 'string' ? answers : JSON.stringify(answers || {}),
    score,
    total,
    city: city || null,
    created_at: nowString()
  });
  return { id: ref.id };
}

async function getAttempt(id) {
  if (!isValidDocId(id)) return null;
  const snap = await col('attempts').doc(id).get();
  return toModel(snap);
}

function sortAttemptsDesc(rows) {
  return rows.sort((a, b) => {
    const ta = String(a.created_at || '');
    const tb = String(b.created_at || '');
    if (ta !== tb) return tb.localeCompare(ta);
    return String(b.id).localeCompare(String(a.id));
  });
}

async function getAttempts() {
  const snap = await col('attempts').orderBy('created_at', 'desc').get();
  return sortAttemptsDesc(snap.docs.map(toModel));
}

async function getRecentAttempts(limit = 20) {
  const snap = await col('attempts').orderBy('created_at', 'desc').limit(limit).get();
  return sortAttemptsDesc(snap.docs.map(toModel));
}

// Doar câmpurile necesare pentru statistici (fără răspunsurile elevilor).
async function getAttemptsForStats() {
  const snap = await col('attempts').select('exam_id', 'score', 'total', 'city').get();
  return snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      exam_id: data.exam_id ?? null,
      score: Number(data.score) || 0,
      total: Number(data.total) || 0,
      city: data.city ?? null
    };
  });
}

// Încercare + titlul examenului + numele materiei (echivalentul JOIN-urilor SQL).
async function getAttemptWithContext(id) {
  const attempt = await getAttempt(id);
  if (!attempt) return null;
  const exam = await getExam(attempt.exam_id);
  if (!exam) return null;
  const subject = await getSubject(exam.subject_id);
  if (!subject) return null;
  return {
    ...attempt,
    exam_id: exam.id,
    exam_title: exam.title,
    subject_name: subject.name
  };
}

// ============ SEED ============

async function deleteCollectionDocs(name) {
  const snap = await col(name).get();
  const refs = snap.docs.map((d) => d.ref);
  for (let i = 0; i < refs.length; i += 400) {
    const batch = getDb().batch();
    refs.slice(i, i + 400).forEach((ref) => batch.delete(ref));
    await batch.commit();
  }
}

// Rescrie banca de exerciții (subjects, exams, questions) și șterge datele existente
// (inclusiv utilizatorii și încercările), ca la seed-ul complet.
// Scrie în loturi (limita Firestore este 500 de operații per batch).
async function replaceSeedData({ subjects, exams, questions }) {
  await init();
  const firestore = getDb();

  for (const name of ['attempts', 'questions', 'exams', 'subjects', 'users']) {
    await deleteCollectionDocs(name);
  }

  const ops = [];
  const subjectCol = firestore.collection('subjects');
  subjects.forEach((s) => {
    ops.push({ ref: subjectCol.doc(s.id), data: { name: s.name, type: s.type, order: s.order } });
  });
  const examCol = firestore.collection('exams');
  exams.forEach((e) => {
    ops.push({
      ref: examCol.doc(e.id),
      data: { subject_id: e.subject_id, title: e.title, year: e.year, order: e.order }
    });
  });
  const questionCol = firestore.collection('questions');
  questions.forEach((q) => {
    ops.push({ ref: questionCol.doc(), data: { ...q } });
  });

  for (let i = 0; i < ops.length; i += 400) {
    const batch = firestore.batch();
    ops.slice(i, i + 400).forEach((op) => batch.set(op.ref, op.data));
    await batch.commit();
  }
}

module.exports = {
  init,
  countCollection,
  countQuestions,
  countQuestionsByExam,
  getSubjects,
  getSubject,
  getExams,
  getExam,
  getExamsBySubject,
  getQuestionsByExam,
  getQuestion,
  getUserByUsername,
  getUserById,
  createUser,
  createAttempt,
  getAttempt,
  getAttempts,
  getRecentAttempts,
  getAttemptsForStats,
  getAttemptWithContext,
  replaceSeedData
};
