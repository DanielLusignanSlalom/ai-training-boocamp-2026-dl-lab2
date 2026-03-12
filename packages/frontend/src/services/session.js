const SESSION_KEY = 'todo_session';

export const getSession = () => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
};

export const setSession = (user) =>
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));

export const clearSession = () => localStorage.removeItem(SESSION_KEY);
