# National Exam Server

A complex Node.js server for national exam evaluation similar to potide10.ro, designed for Evaluare Națională and Bacalaureat exams in Romania.

## Features

- REST API for exam management
- Multiple question types: single choice, multiple choice, boolean, text, numeric
- Step-by-step tutor feature
- Progress tracking
- Auth system (register/login)
- Widget embeddable endpoint
- SQLite database for persistence
- Comprehensive question management

## Prerequisites

- Node.js (v14+)
- npm (v6+)

## Setup

1. Install dependencies:
```bash
npm install
```

2. Create a .env file based on env.example:
```bash
cp env.example .env
```

3. Seed the database with sample data:
```bash
npm run seed
```

4. Start the server:
```bash
npm start
```

Or in development mode with auto-restart:
```bash
npm run dev
```

## API Endpoints

### Health Check
- `GET /api/health` - Returns server status

### Subjects
- `GET /api/subjects` - List all subjects
- `GET /api/subjects/:id` - Get subject details
- `GET /api/subjects/:id/exams` - List exams for subject

### Exams
- `GET /api/exams/:examId` - Get exam details
- `GET /api/exams/:examId/questions` - List questions for exam

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login and get token

### Exam Attempts
- `POST /api/exams/:examId/attempts` - Submit exam answers
- `GET /api/attempts/:id` - Get attempt details
- `GET /api/attempts` - List user's attempts

### Progress
- `GET /api/progress` - Get user progress

### Tutor
- `GET /api/exams/:examId/tutor` - Get exam tutor path

### Widget
- `GET /widget/:examId` - Get embeddable widget HTML

## Question Types

1. **single** - Single choice (radio button)
2. **multiple** - Multiple choice (checkbox)
3. **boolean** - True/False
4. **text** - Short answer (text comparison)
5. **number** - Numeric answer (with tolerance)

## Running Tests

```bash
npm test
```

## License

MIT License

## Contributing

Feel free to fork and contribute to this project.