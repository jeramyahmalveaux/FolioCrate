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
        return <main className="session-state"><span className="brand">FolioCrate.</span><span className="spinner"/><p role="status">Opening your workspace…</p></main>;
    }
    if (sessionError) {
        return <main className="session-state"><span className="brand">FolioCrate.</span><p className="feedback error" role="alert">{sessionError}</p><button className="button primary" onClick={() => window.location.reload()}>Try again</button></main>;
    }
    if (user) {
        return (<DashboardPage user={user} onLogout={() => {
                setUser(null);
                setShowRegister(false);
            }}/>);
    }
    if (showRegister) {
        return (<RegisterPage onShowLogin={() => setShowRegister(false)}/>);
    }
    return (<LoginPage onLogin={setUser} onShowRegister={() => setShowRegister(true)}/>);
}
export default App;
