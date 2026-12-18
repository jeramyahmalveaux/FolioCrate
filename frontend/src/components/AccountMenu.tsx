import { useEffect, useRef, useState } from 'react';
import { logoutUser } from '../api/authApi';
import Icon from './Icon';
export default function AccountMenu({ email, onLogout }: {
    email: string;
    onLogout: () => void;
}) {
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const root = useRef<HTMLDivElement>(null);
    const trigger = useRef<HTMLButtonElement>(null);
    const logout = useRef<HTMLButtonElement>(null);
    useEffect(() => {
        if (!open)
            return;
        logout.current?.focus();
        function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node))
            setOpen(false); }
        function escape(event: KeyboardEvent) { if (event.key === 'Escape') {
            setOpen(false);
            trigger.current?.focus();
        } }
        document.addEventListener('pointerdown', outside);
        document.addEventListener('keydown', escape);
        return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
    }, [open]);
    async function signOut() {
        setBusy(true);
        setError('');
        try {
            await logoutUser();
            onLogout();
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Unable to log out. Please try again.');
        }
        finally {
            setBusy(false);
        }
    }
    return <div className="account" ref={root} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget))
        setOpen(false); }}>
    <button className="account-trigger" aria-label={`Account for ${email}`} ref={trigger} aria-expanded={open} aria-controls="account-menu" onClick={() => setOpen(!open)}>
      <span className="avatar">{email.slice(0, 1).toUpperCase()}</span><span className="account-email">{email}</span><Icon name="chevron" size={17}/>
    </button>
    {open && <div className="account-menu" id="account-menu"><span className="eyebrow">SIGNED IN AS</span><p>{email}</p><button ref={logout} onClick={signOut} disabled={busy}><Icon name="logout" size={18}/>{busy ? 'Logging out…' : 'Logout'}</button>{error && <p className="feedback error" role="alert">{error}</p>}</div>}
  </div>;
}
