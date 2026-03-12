import React from 'react';

function TaskCard({ task, onEdit, onDelete, onToggleDone, onTransfer, canTransfer }) {
  const isOverdue = !task.done && task.due_date && new Date(task.due_date) < new Date();

  return (
    <div className={`task-card${task.done ? ' done' : ''}${isOverdue ? ' overdue' : ''}`}>
      <div className="task-card-header">
        <label className="task-done-check">
          <input
            type="checkbox"
            checked={!!task.done}
            onChange={onToggleDone}
          />
          <span className="task-title">{task.title}</span>
        </label>
        <span className="task-category tag">{task.category}</span>
      </div>

      {task.description && (
        <p className="task-description">{task.description}</p>
      )}

      <div className="task-meta">
        <span>📅 {task.due_date}</span>
        {task.done_date && <span>✅ Done: {task.done_date}</span>}
        {task.depend_task_title && (
          <span>🔗 Depends on: <em>{task.depend_task_title}</em></span>
        )}
      </div>

      <div className="task-actions">
        <button className="btn-icon" onClick={onEdit} title="Edit task">✏️ Edit</button>
        <button className="btn-icon" onClick={onDelete} title="Delete task">🗑️ Delete</button>
        {canTransfer && (
          <button className="btn-icon" onClick={onTransfer} title="Transfer task">↗️ Transfer</button>
        )}
      </div>
    </div>
  );
}

export default TaskCard;
