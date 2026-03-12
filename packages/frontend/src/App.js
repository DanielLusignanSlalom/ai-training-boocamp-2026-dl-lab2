import React, { useState, useEffect, useCallback } from 'react';
import './App.css';
import Login from './components/Login';
import TaskBoard from './components/TaskBoard';
import { getSession, setSession, clearSession } from './services/session';
import * as api from './services/api';

function App() {
  const [session, setSessionState] = useState(() => getSession());
  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const handleLogin = useCallback(async (username) => {
    const user = await api.loginOrRegister(username);
    setSession(user);
    setSessionState(user);
  }, []);

  const handleLogout = useCallback(() => {
    clearSession();
    setSessionState(null);
    setTasks([]);
    setUsers([]);
  }, []);

  const fetchTasks = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [tasksData, usersData] = await Promise.all([
        api.getTasks(session.id),
        api.getUsers(),
      ]);
      setTasks(tasksData);
      setUsers(usersData);
      setError(null);
    } catch (err) {
      setError('Failed to load tasks: ' + err.message);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  if (!session) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <TaskBoard
      session={session}
      tasks={tasks}
      users={users}
      loading={loading}
      error={error}
      onLogout={handleLogout}
      onRefresh={fetchTasks}
      setTasks={setTasks}
    />
  );
}

export default App;
