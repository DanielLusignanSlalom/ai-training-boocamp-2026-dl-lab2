import React, { useState, useEffect } from 'react';

const CATEGORIES = ['General', 'Work', 'Personal', 'Shopping', 'Health', 'Finance'];

function TaskForm({ task, tasks, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'General',
    due_date: '',
    depend_on_task: '',
  });

  useEffect(() => {
    if (task) {
      setForm({
        title: task.title || '',
        description: task.description || '',
        category: task.category || 'General',
        due_date: task.due_date || '',
        depend_on_task: task.depend_on_task || '',
      });
    }
  }, [task]);

  const change = (field) => (e) =>
    setForm((f) => ({ ...f, [field]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      depend_on_task: form.depend_on_task ? parseInt(form.depend_on_task) : null,
    });
  };

  const otherTasks = tasks.filter((t) => t.id !== task?.id);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal">
        <h2>{task ? 'Edit Task' : 'New Task'}</h2>
        <form onSubmit={handleSubmit} className="task-form">
          <label>
            Title *
            <input
              type="text"
              value={form.title}
              onChange={change('title')}
              placeholder="Task title"
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={change('description')}
              placeholder="Optional description"
              rows={3}
            />
          </label>

          <div className="form-row">
            <label>
              Category *
              <select value={form.category} onChange={change('category')} required>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>

            <label>
              Due Date *
              <input
                type="date"
                value={form.due_date}
                onChange={change('due_date')}
                required
              />
            </label>
          </div>

          <label>
            Depends on Task
            <select value={form.depend_on_task} onChange={change('depend_on_task')}>
              <option value="">— None —</option>
              {otherTasks.map((t) => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </label>

          <div className="modal-actions">
            <button type="button" className="btn-secondary" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {task ? 'Save Changes' : 'Add Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TaskForm;
