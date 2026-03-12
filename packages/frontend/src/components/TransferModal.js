import React, { useState } from 'react';

function TransferModal({ task, users, onTransfer, onCancel }) {
  const [selectedUserId, setSelectedUserId] = useState(
    users.length > 0 ? String(users[0].id) : ''
  );

  if (users.length === 0) {
    return (
      <div className="modal-overlay" role="dialog" aria-modal="true">
        <div className="modal">
          <h2>Transfer Task</h2>
          <p>No other users available to transfer to.</p>
          <div className="modal-actions">
            <button className="btn-secondary" onClick={onCancel}>Close</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true">
      <div className="modal">
        <h2>Transfer Task</h2>
        <p>
          Transfer <strong>{task.title}</strong> to:
        </p>
        <select
          value={selectedUserId}
          onChange={(e) => setSelectedUserId(e.target.value)}
          className="transfer-select"
        >
          {users.map((u) => (
            <option key={u.id} value={u.id}>{u.username}</option>
          ))}
        </select>
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button
            className="btn-primary"
            onClick={() => onTransfer(parseInt(selectedUserId))}
            disabled={!selectedUserId}
          >
            Transfer
          </button>
        </div>
      </div>
    </div>
  );
}

export default TransferModal;
