import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { loginUser } from '../api/authApi';
import type { AuthUser } from '../api/authApi';
import AuthLayout from '../components/AuthLayout';
import PasswordField from '../components/PasswordField';
import Icon from '../components/Icon';
interface LoginPageProps {
    onLogin: (user: AuthUser) => void;
    onShowRegister?: () => void;
}
export default function LoginPage({ onLogin, onShowRegister }: LoginPageProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setLoading(true);
        setError('');
        try {
            const user = await loginUser(email, password);
            onLogin(user);
        }
        catch (error) {
            setError(error instanceof Error ? error.message : 'Something went wrong');
        }
        finally {
            setLoading(false);
        }
    }
    return (<AuthLayout>
      <span className="eyebrow">WELCOME BACK</span>
      <h2>Make yourself at home.</h2>
      <p className="auth-description">Sign in to your FolioCrate workspace.</p>

      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com"/>
        </div>

        <PasswordField id="password" value={password} onChange={setPassword} autoComplete="current-password"/>

        <button className="button primary auth-submit" type="submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}<Icon name="arrow" size={18}/>
        </button>

        {error && <p className="feedback error" role="alert">{error}</p>}
      </form>
      <p className="auth-switch">
        Don't have an account?{' '}
        <button className="text-button" type="button" onClick={onShowRegister}>
          Create an account
        </button>
      </p>
    </AuthLayout>);
}
