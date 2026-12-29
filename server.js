const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const bodyParser = require('body-parser');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const db = require('./db');
const { getDb } = require('./db');

const app = express();
const PORT = process.env.PORT || 3000;

// ============ ADMIN CREDENTIALS ============
const ADMIN_USER = 'admin';
const ADMIN_PASS = 'parola123';

// Middleware
app.use(cors());
app.use(morgan('dev'));
app.use(express.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// View engine
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// In-memory admin sessions (simple, for demo)
const adminSessions = new Map();

// ============ MIDDLEWARE AUTH ADMIN ============
function isAdminAuthenticated(req, res, next) {
  const token = req.cookies?.admin_token || req.headers.authorization?.replace('Bearer ', '');
  if (token && adminSessions.has(token)) {
    return next();
  }
  return res.redirect('/admin/login');
}

function generateAdminToken() {
  return crypto.randomBytes(32).toString('hex');
}

// ============ ROUTES - FRONTEND ============

// Homepage - beautiful modern Romanian interface
app.get('/', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM subjects ORDER BY name`, (err, subjects) => {
    if (err) {
      console.error(err);
      return res.send('Eroare la incarcarea subiectelor');
    }
    res.render('index', { 
      subjects, 
      title: 'Evaluare Națională - Pregătește-te gratis' 
    });
  });
});

// Exam page - beautiful modern interface
app.get('/exam/:examId', (req, res) => {
  const database = getDb();
  const examId = req.params.examId;
  
  database.get(`SELECT e.*, s.name as subject_name FROM exams e JOIN subjects s ON e.subject_id = s.id WHERE e.id = ?`, [examId], (err, exam) => {
    if (err || !exam) {
      return res.send('Examenul nu a fost găsit');
    }
    
    database.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [examId], (err, questions) => {
      if (err) {
        console.error(err);
        return res.send('Eroare la incarcarea întrebărilor');
      }
      
      res.render('exam', { 
        exam, 
        questions, 
        title: `${exam.title} - ${exam.subject_name}` 
      });
    });
  });
});

// Results page
app.get('/result/:attemptId', (req, res) => {
  const database = getDb();
  const attemptId = req.params.attemptId;
  
  database.get(`SELECT a.*, e.title as exam_title FROM attempts a JOIN exams e ON a.exam_id = e.id WHERE a.id = ?`, [attemptId], (err, attempt) => {
    if (err || !attempt) {
      return res.send('Rezultatul nu a fost găsit');
    }
    
    res.render('result', { 
      attempt, 
      title: 'Rezultatul tău' 
    });
  });
});

// ============ AUTH ROUTES ============

app.post('/api/auth/register', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Utilizatorul și parola sunt necesare' });
  }

  const database = getDb();
  try {
    const result = database.run(
      `INSERT INTO users (username, password_hash) VALUES (?, ?)`,
      [username, password]
    );
    res.status(201).json({ message: 'Utilizator înregistrat cu succes', userId: result.lastID });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT') {
      return res.status(409).json({ error: 'Utilizatorul există deja' });
    }
    res.status(500).json({ error: 'Eroare internă server' });
  }
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Utilizatorul și parola sunt necesare' });
  }

  const database = getDb();
  database.get(`SELECT * FROM users WHERE username = ?`, [username], (err, user) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    if (!user) return res.status(401).json({ error: 'Date incorecte' });
    if (user.password_hash !== password) return res.status(401).json({ error: 'Date incorecte' });

    const token = generateToken();
    res.json({ token, user: { id: user.id, username: user.username } });
  });
});

// ============ ADMIN ROUTES ============

// Admin login page
app.get('/admin/login', (req, res) => {
  res.render('admin-login', { title: 'Autentificare Admin' });
});

// Admin login POST
app.post('/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (username === ADMIN_USER && password === ADMIN_PASS) {
    const token = generateAdminToken();
    adminSessions.set(token, { username, loginTime: new Date() });
    res.cookie('admin_token', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000 });
    return res.redirect('/admin');
  }
  res.render('admin-login', { title: 'Autentificare Admin', error: 'Utilizator sau parolă incorectă' });
});

// Admin dashboard
app.get('/admin', isAdminAuthenticated, (req, res) => {
  const database = getDb();
  
  // Stats
  database.get(`SELECT COUNT(*) as totalUsers FROM users`, (err, userStats) => {
    database.get(`SELECT COUNT(*) as totalExams FROM exams`, (err, examStats) => {
      database.get(`SELECT COUNT(*) as totalAttempts FROM attempts`, (err, attemptStats) => {
        database.get(`SELECT AVG(score) as avgScore, MAX(score) as maxScore FROM attempts`, (err, scoreStats) => {
          database.all(`SELECT a.*, u.username, e.title as exam_title FROM attempts a LEFT JOIN users u ON a.user_id = u.id LEFT JOIN exams e ON a.exam_id = e.id ORDER BY a.created_at DESC LIMIT 20`, (err, recentAttempts) => {
            database.all(`SELECT s.name as subject_name, COUNT(a.id) as attempts_count, AVG(a.score) as avg_score FROM attempts a JOIN exams e ON a.exam_id = e.id JOIN subjects s ON e.subject_id = s.id GROUP BY s.id ORDER BY attempts_count DESC LIMIT 10`, (err, subjectStats) => {
              res.render('admin-dashboard', {
                title: 'Panou Admin',
                totalUsers: userStats.totalUsers,
                totalExams: examStats.totalExams,
                totalAttempts: attemptStats.totalAttempts,
                avgScore: Math.round((scoreStats.avgScore || 0) * 10) / 10,
                maxScore: scoreStats.maxScore || 0,
                recentAttempts: recentAttempts || [],
                subjectStats: subjectStats || []
              });
            });
          });
        });
      });
    });
  });
});

// Admin API - stats
app.get('/api/admin/stats', isAdminAuthenticated, (req, res) => {
  const database = getDb();
  database.get(`SELECT COUNT(*) as totalUsers FROM users`, (err, userStats) => {
    database.get(`SELECT COUNT(*) as totalExams FROM exams`, (err, examStats) => {
      database.get(`SELECT COUNT(*) as totalAttempts FROM attempts`, (err, attemptStats) => {
        database.get(`SELECT AVG(score) as avgScore FROM attempts`, (err, scoreStats) => {
          res.json({
            totalUsers: userStats.totalUsers,
            totalExams: examStats.totalExams,
            totalAttempts: attemptStats.totalAttempts,
            avgScore: Math.round((scoreStats.avgScore || 0) * 10) / 10
          });
        });
      });
    });
  });
});

// Admin API - all attempts
app.get('/api/admin/attempts', isAdminAuthenticated, (req, res) => {
  const database = getDb();
  database.all(`SELECT a.*, u.username, e.title as exam_title FROM attempts a LEFT JOIN users u ON a.user_id = u.id LEFT JOIN exams e ON a.exam_id = e.id ORDER BY a.created_at DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json(rows);
  });
});

// Admin API - subjects performance
app.get('/api/admin/subjects', isAdminAuthenticated, (req, res) => {
  const database = getDb();
  database.all(`SELECT s.name as subject_name, COUNT(a.id) as attempts_count, AVG(a.score) as avg_score, MAX(a.score) as max_score FROM attempts a JOIN exams e ON a.exam_id = e.id JOIN subjects s ON e.subject_id = s.id GROUP BY s.id ORDER BY attempts_count DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json(rows);
  });
});

// Admin logout
app.post('/admin/logout', (req, res) => {
  const token = req.cookies?.admin_token;
  if (token) adminSessions.delete(token);
  res.clearCookie('admin_token');
  res.redirect('/admin/login');
});

// ============ API ROUTES ============

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/api/subjects', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM subjects ORDER BY name`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json(rows);
  });
});

app.get('/api/subjects/:id/exams', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM exams WHERE subject_id = ? ORDER BY year DESC`, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json(rows);
  });
});

app.get('/api/exams/:examId', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM exams WHERE id = ?`, [req.params.examId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    if (rows.length === 0) return res.status(404).json({ error: 'Examen negasit' });
    res.json(rows[0]);
  });
});

app.get('/api/exams/:examId/questions', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [req.params.examId], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json(rows);
  });
});

app.post('/api/exams/:examId/attempts', (req, res) => {
  const examId = req.params.examId;
  const { answers, userId } = req.body;
  if (!answers) return res.status(400).json({ error: 'Raspunsurile sunt necesare' });

  const database = getDb();
  database.all(`SELECT * FROM questions WHERE exam_id = ?`, [examId], (err, questions) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });

    let score = 0;
    let total = questions.length;

    for (const q of questions) {
      const answer = answers[q.id] || null;
      let isCorrect = false;

      if (q.type === 'single' || q.type === 'multiple') {
        const correctIndices = JSON.parse(q.correct);
        const selectedIndices = JSON.parse(answer || '[]');
        if (q.type === 'single') {
          if (selectedIndices.length === 1 && correctIndices[0] === selectedIndices[0]) {
            isCorrect = true;
          }
        } else {
          if (JSON.stringify(selectedIndices.sort()) === JSON.stringify(correctIndices.sort())) {
            isCorrect = true;
          }
        }
      } else if (q.type === 'boolean') {
        const correctValue = JSON.parse(q.correct);
        if (answer === correctValue.toString()) isCorrect = true;
      } else if (q.type === 'text') {
        const correctAnswer = JSON.parse(q.correct);
        if (answer && answer.toLowerCase().trim() === correctAnswer.toLowerCase().trim()) isCorrect = true;
      } else if (q.type === 'number') {
        const correctNumber = parseFloat(JSON.parse(q.correct));
        const answerNumber = parseFloat(answer);
        if (!isNaN(answerNumber) && Math.abs(answerNumber - correctNumber) < 0.001) isCorrect = true;
      }

      if (isCorrect) score += 1;
    }

    database.run(
      `INSERT INTO attempts (user_id, exam_id, answers, score, total) VALUES (?, ?, ?, ?, ?)`,
      [userId || null, examId, JSON.stringify(answers), score, total],
      function(err) {
        if (err) return res.status(500).json({ error: 'Eroare la salvare' });
        res.json({ score, total, attemptId: this.lastID, percentage: Math.round((score / total) * 100) });
      }
    );
  });
});

app.get('/api/attempts/:id', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM attempts WHERE id = ?`, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    if (rows.length === 0) return res.status(404).json({ error: 'Rezultat negasit' });
    res.json(rows[0]);
  });
});

app.get('/api/attempts', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM attempts ORDER BY created_at DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json(rows);
  });
});

app.get('/api/progress', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM attempts ORDER BY created_at DESC`, (err, rows) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json({ user: { id: 1, username: 'elev' }, attempts: rows });
  });
});

app.get('/api/exams/:examId/tutor', (req, res) => {
  const database = getDb();
  database.all(`SELECT * FROM questions WHERE exam_id = ? ORDER BY id`, [req.params.examId], (err, questions) => {
    if (err) return res.status(500).json({ error: 'Eroare server' });
    res.json({
      exam: { title: 'Evaluare Națională', subject: 'Subiect' },
      questions: questions.map(q => ({ id: q.id, type: q.type, question: q.question, hints: q.hints ? JSON.parse(q.hints) : [] }))
    });
  });
});

// ============ ERROR HANDLING ============
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Ceva nu a mers bine!' });
});

// ============ START SERVER ============
app.listen(PORT, () => {
  console.log(`Server ruleaza pe portul ${PORT}`);
  console.log(`Acceseaza: http://localhost:${PORT}`);
  console.log(`Admin: http://localhost:${PORT}/admin/login`);
  console.log(`Utilizator admin: ${ADMIN_USER}`);
  console.log(`Parola admin: ${ADMIN_PASS}`);
});
