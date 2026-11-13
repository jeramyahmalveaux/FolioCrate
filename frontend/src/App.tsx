import { useEffect, useState } from 'react';

import type { AuthUser } from './api/authApi';
import { getCurrentUser } from './api/authApi';

import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import RegisterPage from './pages/RegisterPage';

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [showRegister, setShowRegister] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then((currentUser) => {
        if (!cancelled) {
          setUser(currentUser);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSessionError('Unable to check your session. Please refresh.');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setCheckingSession(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (checkingSession) {
    return <p>Checking session...</p>;
  }

  if (sessionError) {
    return <p role="alert">{sessionError}</p>;
  }

  if (user) {
  return (
    <DashboardPage
      user={user}
      onLogout={() => {
        setUser(null);
        setShowRegister(false);
      }}
    />
  );
}

if (showRegister) {
  return (
    <RegisterPage
      onShowLogin={() => setShowRegister(false)}
    />
  );
}

return (
  <LoginPage
    onLogin={setUser}
    onShowRegister={() => setShowRegister(true)}
  />
);
}

export default App;