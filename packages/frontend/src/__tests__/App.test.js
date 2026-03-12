import React, { act } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { rest } from 'msw';
import { setupServer } from 'msw/node';
import App from '../App';

// ─── Mock data ────────────────────────────────────────────────────────────
const mockUser = { id: 1, username: 'testuser', created_at: '2026-01-01T00:00:00.000Z' };

const mockUsers = [
  { id: 1, username: 'testuser', created_at: '2026-01-01T00:00:00.000Z' },
  { id: 2, username: 'alice',    created_at: '2026-01-01T00:00:00.000Z' },
];

const mockTasks = [
  {
    id: 1, title: 'Task 1', description: 'First task', category: 'Work',
    due_date: '2026-06-01', done: 0, done_date: null,
    depend_on_task: null, depend_task_title: null,
    owner_id: 1, owner_name: 'testuser',
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 2, title: 'Task 2', description: 'Second task', category: 'Personal',
    due_date: '2026-07-01', done: 0, done_date: null,
    depend_on_task: null, depend_task_title: null,
    owner_id: 1, owner_name: 'testuser',
    created_at: '2026-01-01T00:00:00.000Z', updated_at: '2026-01-01T00:00:00.000Z',
  },
];

// ─── Mock server ──────────────────────────────────────────────────────────
const server = setupServer(
  rest.post('/api/users', (req, res, ctx) =>
    res(ctx.status(200), ctx.json(mockUser))
  ),
  rest.get('/api/users', (req, res, ctx) =>
    res(ctx.status(200), ctx.json(mockUsers))
  ),
  rest.get('/api/tasks', (req, res, ctx) =>
    res(ctx.status(200), ctx.json(mockTasks))
  ),
);

beforeAll(() => server.listen());
beforeEach(() => localStorage.clear());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ─── Tests ────────────────────────────────────────────────────────────────
describe('App Component', () => {
  test('renders login page when no session is stored', async () => {
    await act(async () => { render(<App />); });
    expect(screen.getByText('TODO App')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Your username')).toBeInTheDocument();
  });

  test('shows task board after successful login', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByPlaceholderText('Your username'), 'testuser');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => {
      expect(screen.getByText('Logout')).toBeInTheDocument();
    });
  });

  test('displays tasks after login', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByPlaceholderText('Your username'), 'testuser');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => {
      expect(screen.getByText('Task 1')).toBeInTheDocument();
      expect(screen.getByText('Task 2')).toBeInTheDocument();
    });
  });

  test('shows login page again after logout', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByPlaceholderText('Your username'), 'testuser');
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => { expect(screen.getByText('Logout')).toBeInTheDocument(); });
    await user.click(screen.getByText('Logout'));
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Your username')).toBeInTheDocument();
    });
  });

  test('shows validation error when username is empty', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(screen.getByRole('button', { name: /continue/i }));
    await waitFor(() => {
      expect(screen.getByText('Username is required')).toBeInTheDocument();
    });
  });
});
