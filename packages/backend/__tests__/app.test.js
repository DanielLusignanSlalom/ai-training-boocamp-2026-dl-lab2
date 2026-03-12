const request = require('supertest');
const { app, db } = require('../src/app');

afterAll(() => {
  if (db) db.close();
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

const createUser = async (username = 'user_' + Date.now()) => {
  const res = await request(app).post('/api/users').send({ username });
  expect(res.status).toBe(200);
  return res.body;
};

const createTask = async (overrides = {}) => {
  const user = await createUser();
  const res = await request(app).post('/api/tasks').send({
    title: 'Test Task',
    category: 'Work',
    due_date: '2026-06-01',
    owner_id: user.id,
    ...overrides,
  });
  expect(res.status).toBe(201);
  return res.body;
};

// ─── Health ───────────────────────────────────────────────────────────────────

describe('GET /', () => {
  it('returns ok status', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});

// ─── Users ────────────────────────────────────────────────────────────────────

describe('GET /api/users', () => {
  it('returns an array of users including seeded ones', async () => {
    const res = await request(app).get('/api/users');
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body[0]).toHaveProperty('id');
    expect(res.body[0]).toHaveProperty('username');
  });
});

describe('POST /api/users', () => {
  it('registers a new user', async () => {
    const res = await request(app).post('/api/users').send({ username: 'charlie_' + Date.now() });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('id');
    expect(res.body).toHaveProperty('username');
  });

  it('returns existing user on re-login', async () => {
    const tag = Date.now();
    await request(app).post('/api/users').send({ username: 'repeat_' + tag });
    const res = await request(app).post('/api/users').send({ username: 'repeat_' + tag });
    expect(res.status).toBe(200);
    expect(res.body.username).toBe('repeat_' + tag);
  });

  it('normalises username to lowercase', async () => {
    const tag = Date.now();
    const res = await request(app).post('/api/users').send({ username: 'Upper_' + tag });
    expect(res.status).toBe(200);
    expect(res.body.username).toBe('upper_' + tag);
  });

  it('returns 400 when username is missing', async () => {
    const res = await request(app).post('/api/users').send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('returns 400 when username is blank', async () => {
    const res = await request(app).post('/api/users').send({ username: '   ' });
    expect(res.status).toBe(400);
  });
});

// ─── Tasks — read ─────────────────────────────────────────────────────────────

describe('GET /api/tasks', () => {
  it('returns tasks for a user', async () => {
    const task = await createTask();
    const res = await request(app).get(`/api/tasks?userId=${task.owner_id}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    const found = res.body.find(t => t.id === task.id);
    expect(found).toBeTruthy();
    expect(found).toHaveProperty('owner_name');
    expect(found).toHaveProperty('depend_task_title');
  });

  it('returns 400 when userId is missing', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(400);
  });
});

// ─── Tasks — create ───────────────────────────────────────────────────────────

describe('POST /api/tasks', () => {
  it('creates a task with all fields', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/tasks').send({
      title: 'Buy groceries',
      description: 'Milk, eggs, bread',
      category: 'Personal',
      due_date: '2026-06-15',
      owner_id: user.id,
    });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('Buy groceries');
    expect(res.body.category).toBe('Personal');
    expect(res.body.done).toBe(0);
    expect(res.body.owner_name).toBe(user.username);
  });

  it('returns 400 when title is missing', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/tasks').send({
      category: 'Work', due_date: '2026-06-01', owner_id: user.id,
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when due_date is missing', async () => {
    const user = await createUser();
    const res = await request(app).post('/api/tasks').send({
      title: 'Task', category: 'Work', owner_id: user.id,
    });
    expect(res.status).toBe(400);
  });

  it('returns 400 when owner_id is missing', async () => {
    const res = await request(app).post('/api/tasks').send({
      title: 'Task', category: 'Work', due_date: '2026-06-01',
    });
    expect(res.status).toBe(400);
  });
});

// ─── Tasks — update ───────────────────────────────────────────────────────────

describe('PUT /api/tasks/:id', () => {
  it('updates title and category', async () => {
    const task = await createTask();
    const res = await request(app)
      .put(`/api/tasks/${task.id}`)
      .send({ title: 'Updated Title', category: 'Personal' });
    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated Title');
    expect(res.body.category).toBe('Personal');
  });

  it('sets done_date when marking done', async () => {
    const task = await createTask();
    const res = await request(app).put(`/api/tasks/${task.id}`).send({ done: true });
    expect(res.status).toBe(200);
    expect(res.body.done).toBe(1);
    expect(res.body.done_date).toBeTruthy();
  });

  it('clears done_date when marking undone', async () => {
    const task = await createTask();
    await request(app).put(`/api/tasks/${task.id}`).send({ done: true });
    const res = await request(app).put(`/api/tasks/${task.id}`).send({ done: false });
    expect(res.status).toBe(200);
    expect(res.body.done).toBe(0);
    expect(res.body.done_date).toBeNull();
  });

  it('returns 404 for non-existent task', async () => {
    const res = await request(app).put('/api/tasks/999999').send({ title: 'X' });
    expect(res.status).toBe(404);
  });
});

// ─── Tasks — delete ───────────────────────────────────────────────────────────

describe('DELETE /api/tasks/:id', () => {
  it('deletes an existing task', async () => {
    const task = await createTask();
    const res = await request(app).delete(`/api/tasks/${task.id}`);
    expect(res.status).toBe(200);
    expect(res.body.id).toBe(task.id);
  });

  it('returns 404 for non-existent task', async () => {
    const res = await request(app).delete('/api/tasks/999999');
    expect(res.status).toBe(404);
  });
});

// ─── Tasks — transfer ─────────────────────────────────────────────────────────

describe('POST /api/tasks/:id/transfer', () => {
  it('transfers task to another user', async () => {
    const user1 = await createUser();
    const user2 = await createUser();
    const taskRes = await request(app).post('/api/tasks').send({
      title: 'Transfer Task', category: 'Work', due_date: '2026-07-01', owner_id: user1.id,
    });
    const task = taskRes.body;
    const res = await request(app)
      .post(`/api/tasks/${task.id}/transfer`)
      .send({ toUserId: user2.id });
    expect(res.status).toBe(200);
    expect(res.body.toUserId).toBe(user2.id);
  });

  it('returns 404 when target user does not exist', async () => {
    const task = await createTask();
    const res = await request(app)
      .post(`/api/tasks/${task.id}/transfer`)
      .send({ toUserId: 999999 });
    expect(res.status).toBe(404);
  });

  it('returns 404 when task does not exist', async () => {
    const res = await request(app)
      .post('/api/tasks/999999/transfer')
      .send({ toUserId: 1 });
    expect(res.status).toBe(404);
  });
});
