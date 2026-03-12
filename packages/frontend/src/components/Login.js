import React, { useState } from 'react';

function Login({ onLogin }) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim()) {
      setError('Username is required');
      return;
    }
    setLoading(true);
    try {
      await onLogin(username.trim());
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>TODO App</h1>
        <p>Enter your username to sign in or create an account</p>
        <form onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder="Your username"
            value={username}
            onChange={(e) => { setUsername(e.target.value); setError(''); }}
            autoFocus
          />
          {error && <p className="error-text">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Loading…' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default Login;
