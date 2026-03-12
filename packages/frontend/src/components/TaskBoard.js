import React, { useState } from 'react';
import TaskCard from './TaskCard';
import TaskForm from './TaskForm';
import TransferModal from './TransferModal';
import ConfirmDialog from './ConfirmDialog';
import * as api from '../services/api';

function TaskBoard({ session, tasks, users, loading, error, onLogout, onRefresh, setTasks }) {
  const [sortBy, setSortBy] = useState('due_date');
  const [showForm, setShowForm] = useState(false);
  const [editTask, setEditTask] = useState(null);
  const [transferTask, setTransferTask] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [actionError, setActionError] = useState(null);

  const otherUsers = users.filter((u) => u.id !== session.id);

  const sortedTasks = [...tasks].sort((a, b) => {
    if (sortBy === 'category') {
      const cmp = a.category.localeCompare(b.category);
      return cmp !== 0 ? cmp : a.due_date.localeCompare(b.due_date);
    }
    const cmp = a.due_date.localeCompare(b.due_date);
    return cmp !== 0 ? cmp : a.category.localeCompare(b.category);
  });

  const handleSaveTask = async (taskData) => {
    try {
      if (editTask) {
        const updated = await api.updateTask(editTask.id, taskData);
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      } else {
        const created = await api.createTask({ ...taskData, owner_id: session.id });
        setTasks((prev) => [...prev, created]);
      }
      setShowForm(false);
      setEditTask(null);
      setActionError(null);
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleToggleDone = async (task) => {
    if (!task.done && task.depend_on_task) {
      const dep = tasks.find((t) => t.id === task.depend_on_task);
      if (dep && !dep.done) {
        if (!window.confirm(`This task depends on "${dep.title}" which is not done yet. Continue anyway?`)) {
          return;
        }
      }
    }
    try {
      const updated = await api.updateTask(task.id, { done: !task.done });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!confirmDelete) return;
    try {
      await api.deleteTask(confirmDelete.id);
      setTasks((prev) => prev.filter((t) => t.id !== confirmDelete.id));
      setConfirmDelete(null);
      setActionError(null);
    } catch (err) {
      setActionError(err.message);
      setConfirmDelete(null);
    }
  };

  const handleTransfer = async (toUserId) => {
    if (!transferTask) return;
    try {
      await api.transferTask(transferTask.id, toUserId);
      setTasks((prev) => prev.filter((t) => t.id !== transferTask.id));
      setTransferTask(null);
      setActionError(null);
    } catch (err) {
      setActionError(err.message);
      setTransferTask(null);
    }
  };

  const openEdit = (task) => {
    setEditTask(task);
    setShowForm(true);
  };

  const openNew = () => {
    setEditTask(null);
    setShowForm(true);
  };

  // Build task list content
  let listContent;
  if (loading) {
    listContent = <p className="status-msg">Loading tasks…</p>;
  } else if (error) {
    listContent = <p className="status-msg error-text">{error}</p>;
  } else if (sortedTasks.length === 0) {
    listContent = <p className="status-msg">No tasks yet — add one!</p>;
  } else if (sortBy === 'category') {
    const groups = sortedTasks.reduce((acc, task) => {
      (acc[task.category] = acc[task.category] || []).push(task);
      return acc;
    }, {});
    listContent = Object.entries(groups).map(([cat, catTasks]) => (
      <div key={cat} className="category-group">
        <h3 className="category-label">{cat}</h3>
        {catTasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={() => openEdit(task)}
            onDelete={() => setConfirmDelete(task)}
            onToggleDone={() => handleToggleDone(task)}
            onTransfer={() => setTransferTask(task)}
            canTransfer={otherUsers.length > 0}
          />
        ))}
      </div>
    ));
  } else {
    listContent = sortedTasks.map((task) => (
      <TaskCard
        key={task.id}
        task={task}
        onEdit={() => openEdit(task)}
        onDelete={() => setConfirmDelete(task)}
        onToggleDone={() => handleToggleDone(task)}
        onTransfer={() => setTransferTask(task)}
        canTransfer={otherUsers.length > 0}
      />
    ));
  }

  return (
    <div className="app-container">
      <header className="app-header">
        <div className="header-left">
          <h1>TODO App</h1>
          <span className="user-badge">👤 {session.username}</span>
        </div>
        <div className="header-right">
          <button className="btn-secondary" onClick={onRefresh}>Refresh</button>
          <button className="btn-secondary" onClick={onLogout}>Logout</button>
        </div>
      </header>

      <main className="app-main">
        {actionError && (
          <div className="alert-error" role="alert">
            {actionError}
            <button onClick={() => setActionError(null)} aria-label="Dismiss">✕</button>
          </div>
        )}

        <div className="toolbar">
          <div className="sort-controls">
            <span>Sort by:</span>
            <button
              className={`btn-sort${sortBy === 'due_date' ? ' active' : ''}`}
              onClick={() => setSortBy('due_date')}
            >
              Due Date
            </button>
            <button
              className={`btn-sort${sortBy === 'category' ? ' active' : ''}`}
              onClick={() => setSortBy('category')}
            >
              Category
            </button>
          </div>
          <button className="btn-primary" onClick={openNew}>+ New Task</button>
        </div>

        <div className="task-list">{listContent}</div>
      </main>

      {showForm && (
        <TaskForm
          task={editTask}
          tasks={tasks}
          onSave={handleSaveTask}
          onCancel={() => { setShowForm(false); setEditTask(null); }}
        />
      )}

      {transferTask && (
        <TransferModal
          task={transferTask}
          users={otherUsers}
          onTransfer={handleTransfer}
          onCancel={() => setTransferTask(null)}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          message={`Delete "${confirmDelete.title}"? This cannot be undone.`}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setConfirmDelete(null)}
        />
      )}
    </div>
  );
}

export default TaskBoard;
