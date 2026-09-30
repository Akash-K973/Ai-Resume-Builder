import React, { useState } from 'react';
import Auth from './components/Auth';
import Dashboard from './components/Dashboard';

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('resume_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const handleLoginSuccess = (userData) => {
    setUser(userData);
    localStorage.setItem('resume_user', JSON.stringify(userData));
  };

  const handleLogout = async () => {
    try {
      await fetch('/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    }
    setUser(null);
    localStorage.removeItem('resume_user');
  };

  return (
    <div className="container">
      {/* Decorative background glow bubbles for styling */}
      <div className="glow-bubble" style={{ width: '400px', height: '400px', top: '5%', left: '5%', background: 'rgba(249, 115, 22, 0.12)' }}></div>
      <div className="glow-bubble" style={{ width: '500px', height: '500px', bottom: '5%', right: '5%', background: 'rgba(251, 146, 60, 0.1)' }}></div>

      {!user ? (
        <Auth onLoginSuccess={handleLoginSuccess} />
      ) : (
        <Dashboard user={user} onLogout={handleLogout} />
      )}
    </div>
  );
}

export default App;