const sqlite3 = require('sqlite3');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const DB_PATH = process.env.DB_PATH
  ? path.resolve(__dirname, process.env.DB_PATH)
  : path.join(__dirname, 'exam.db');

// O singură conexiune partajată pentru toată aplicația.
const conn = new sqlite3.Database(DB_PATH);

// Wrapper-e cu Promise peste API-ul cu callback al sqlite3.
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    conn.run(sql, params, function (err) {
      if (err) return reject(err);
      resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    conn.all(sql, params, (err, rows) => (err ? reject(err) : resolve(rows)));
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    conn.get(sql, params, (err, row) => (err ? reject(err) : resolve(row)));
  });
}

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
  )`,
  `CREATE TABLE IF NOT EXISTS subjects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL DEFAULT 'evaluare-nationala'
  )`,
  `CREATE TABLE IF NOT EXISTS exams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    subject_id INTEGER NOT NULL,
    title TEXT NOT NULL,
    year INTEGER,
    FOREIGN KEY (subject_id) REFERENCES subjects(id)
  )`,
  `CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    exam_id INTEGER NOT NULL,
    type TEXT NOT NULL,
    question TEXT NOT NULL,
    options TEXT NOT NULL,
    correct TEXT NOT NULL,
    hints TEXT,
    explanation TEXT,
    FOREIGN KEY (exam_id) REFERENCES exams(id)
  )`,
  `CREATE TABLE IF NOT EXISTS attempts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER,
    exam_id INTEGER,
    answers TEXT,
    score REAL,
    total INTEGER,
    created_at TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (exam_id) REFERENCES exams(id)
  )`
];

let initPromise = null;

// Creează tabelele dacă nu există. Se apelează o singură dată la pornire.
function init() {
  if (!initPromise) {
    initPromise = (async () => {
      for (const sql of SCHEMA) await run(sql);
    })();
  }
  return initPromise;
}

module.exports = { DB_PATH, run, all, get, init };
