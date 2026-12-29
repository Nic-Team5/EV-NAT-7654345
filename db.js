const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

// Path to SQLite file (in-memory by default, but we'll write to a local file)
const DB_PATH = path.join(__dirname, 'exam.db');

function getDb() {
  let db;
  try {
    // Try existing file first; if not found, create in-memory
    const fileExists = fs.existsSync(DB_PATH);
    if (fileExists) {
      return new sqlite3.Database(DB_PATH);
    } else {
      db = new sqlite3.Database(DB_PATH);
      db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        created_at TEXT DEFAULT (datetime('now'))
      )`);
      db.run(`CREATE TABLE IF NOT EXISTS subjects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL UNIQUE,
        type TEXT NOT NULL DEFAULT 'evaluare-nationala'
      )`);
      db.run(`CREATE TABLE IF NOT EXISTS exams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        subject_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        year INTEGER,
        FOREIGN KEY (subject_id) REFERENCES subjects(id)
      )`);
      db.run(`CREATE TABLE IF NOT EXISTS questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        exam_id INTEGER NOT NULL,
        type TEXT NOT NULL,
        question TEXT NOT NULL,
        options TEXT NOT NULL,
        correct TEXT NOT NULL,
        hints TEXT,
        explanation TEXT,
        FOREIGN KEY (exam_id) REFERENCES exams(id)
      )`);
      db.run(`CREATE TABLE IF NOT EXISTS attempts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        exam_id INTEGER,
        answers TEXT,
        score REAL,
        total INTEGER,
        created_at TEXT DEFAULT (datetime('now')),
        FOREIGN KEY (user_id) REFERENCES users(id),
        FOREIGN KEY (exam_id) REFERENCES exams(id)
      )`);
    }
  } catch (err) {
    console.error('Database error:', err.message);
  }
  return db;
}

module.exports = { getDb };
