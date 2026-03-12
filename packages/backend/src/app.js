const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const Database = require('better-sqlite3');

const app = express();
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// In-memory SQLite — portable embedded database, no external server required
const db = new Database(':memory:');
db.pragma('foreign_keys = ON');

db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    username    TEXT    NOT NULL UNIQUE,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    title          TEXT    NOT NULL,
    description    TEXT    NOT NULL DEFAULT '',
    category       TEXT    NOT NULL DEFAULT 'General',
    due_date       TEXT    NOT NULL,
    depend_on_task INTEGER REFERENCES tasks(id) ON DELETE SET NULL,
    done           INTEGER NOT NULL DEFAULT 0,
    done_date      TEXT,
    owner_id       INTEGER NOT NULL REFERENCES users(id),
    created_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  );
`);

// Seed demo users
const seedUser = db.prepare('INSERT OR IGNORE INTO users (username) VALUES (?)');
['alice', 'bob'].forEach(u => seedUser.run(u));

// Reusable JOIN query for task responses
const TASK_SELECT = `
  SELECT t.*,
         u.username  AS owner_name,
         d.title     AS depend_task_title
  FROM   tasks t
  JOIN   users u ON t.owner_id       = u.id
  LEFT JOIN tasks d ON t.depend_on_task = d.id`;

// ─── Health ──────────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.status(200).json({ status: 'ok', message: 'Backend server is running' });
});

// ─── USERS ───────────────────────────────────────────────────────────────────

// GET /api/users — list all users
app.get('/api/users', (req, res) => {
  try {
    const users = db.prepare('SELECT * FROM users ORDER BY username').all();
    res.json(users);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// POST /api/users — register or login (upsert by username)
app.post('/api/users', (req, res) => {
  const { username } = req.body || {};
  if (!username || typeof username !== 'string' || username.trim() === '') {
    return res.status(400).json({ error: 'Username is required' });
  }
  const name = username.trim().toLowerCase();
  try {
    db.prepare('INSERT OR IGNORE INTO users (username) VALUES (?)').run(name);
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(name);
    res.status(200).json(user);
  } catch (err) {
    res.status(500).json({ error: 'Failed to register user' });
  }
});

// ─── TASKS ───────────────────────────────────────────────────────────────────

// GET /api/tasks?userId=X — tasks for a user, sorted by due_date ASC, category ASC
app.get('/api/tasks', (req, res) => {
  const userId = parseInt(req.query.userId);
  if (isNaN(userId)) {
    return res.status(400).json({ error: 'userId query parameter is required' });
  }
  try {
    const tasks = db.prepare(
      `${TASK_SELECT} WHERE t.owner_id = ? ORDER BY t.due_date ASC, t.category ASC`
    ).all(userId);
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// POST /api/tasks — create a new task
app.post('/api/tasks', (req, res) => {
  const { title, description, category, due_date, depend_on_task, owner_id } = req.body || {};
  if (!title || typeof title !== 'string' || title.trim() === '') {
    return res.status(400).json({ error: 'Title is required' });
  }
  if (!category || typeof category !== 'string' || category.trim() === '') {
    return res.status(400).json({ error: 'Category is required' });
  }
  if (!due_date) {
    return res.status(400).json({ error: 'Due date is required' });
  }
  if (!owner_id || isNaN(parseInt(owner_id))) {
    return res.status(400).json({ error: 'owner_id is required' });
  }
  try {
    const result = db.prepare(
      `INSERT INTO tasks (title, description, category, due_date, depend_on_task, owner_id)
       VALUES (?, ?, ?, ?, ?, ?)`
    ).run(
      title.trim(),
      description != null ? String(description).trim() : '',
      category.trim(),
      due_date,
      depend_on_task != null ? parseInt(depend_on_task) : null,
      parseInt(owner_id)
    );
    const task = db.prepare(`${TASK_SELECT} WHERE t.id = ?`).get(result.lastInsertRowid);
    res.status(201).json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// PUT /api/tasks/:id — update a task (partial; only provided fields are changed)
app.put('/api/tasks/:id', (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Valid task ID is required' });
  }
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }
  const { title, description, category, due_date, depend_on_task, done } = req.body || {};
  const newDone      = done !== undefined ? (done ? 1 : 0) : existing.done;
  const justDone     = newDone === 1 && existing.done === 0;
  const newDoneDate  = justDone
    ? new Date().toISOString().split('T')[0]
    : (newDone ? existing.done_date : null);
  try {
    db.prepare(
      `UPDATE tasks
         SET title          = ?,
             description    = ?,
             category       = ?,
             due_date       = ?,
             depend_on_task = ?,
             done           = ?,
             done_date      = ?,
             updated_at     = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      title    != null ? String(title).trim()    : existing.title,
      description != null ? String(description).trim() : existing.description,
      category != null ? String(category).trim() : existing.category,
      due_date ?? existing.due_date,
      depend_on_task !== undefined ? (depend_on_task || null) : existing.depend_on_task,
      newDone,
      newDoneDate,
      id
    );
    const task = db.prepare(`${TASK_SELECT} WHERE t.id = ?`).get(id);
    res.json(task);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// DELETE /api/tasks/:id
app.delete('/api/tasks/:id', (req, res) => {
  const id = parseInt(req.params.id);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Valid task ID is required' });
  }
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }
  try {
    db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
    res.json({ message: 'Task deleted', id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// POST /api/tasks/:id/transfer — transfer ownership to another user
app.post('/api/tasks/:id/transfer', (req, res) => {
  const id       = parseInt(req.params.id);
  const toUserId = parseInt((req.body || {}).toUserId);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'Valid task ID is required' });
  }
  if (isNaN(toUserId)) {
    return res.status(400).json({ error: 'toUserId is required' });
  }
  const existing = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Task not found' });
  }
  const targetUser = db.prepare('SELECT * FROM users WHERE id = ?').get(toUserId);
  if (!targetUser) {
    return res.status(404).json({ error: 'Target user not found' });
  }
  try {
    db.prepare(
      'UPDATE tasks SET owner_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?'
    ).run(toUserId, id);
    res.json({ message: `Task transferred to ${targetUser.username}`, taskId: id, toUserId });
  } catch (err) {
    res.status(500).json({ error: 'Failed to transfer task' });
  }
});

module.exports = { app, db };