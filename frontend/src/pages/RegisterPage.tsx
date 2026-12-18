import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { registerUser } from '../api/authApi';
import AuthLayout from '../components/AuthLayout';
import PasswordField from '../components/PasswordField';
import Icon from '../components/Icon';
interface RegisterPageProps {
    onShowLogin: () => void;
}
export default function RegisterPage({ onShowLogin, }: RegisterPageProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [registeredEmail, setRegisteredEmail] = useState('');
    async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
        event.preventDefault();
        setError('');
        if (password !== confirmPassword) {
            setError('Passwords do not match.');
            return;
        }
        setSubmitting(true);
        try {
            const user = await registerUser(email, password);
            setRegisteredEmail(user.email);
            setPassword('');
            setConfirmPassword('');
        }
        catch (err) {
            setError(err instanceof Error ? err.message : 'Registration failed');
        }
        finally {
            setSubmitting(false);
        }
    }
    if (registeredEmail) {
        return (<AuthLayout>
        <span className="registration-check"><Icon name="check" size={32}/></span>
        <h2>You're right at home.</h2>
        <p role="status">
          Your account for {registeredEmail} was created successfully.
        </p>
        <button className="button primary auth-submit" type="button" onClick={onShowLogin}>
          Go to Sign In
        </button>
      </AuthLayout>);
    }
    return (<AuthLayout>
      <span className="eyebrow">A FRESH START</span>
      <h2>A space of your own.</h2>
      <p className="auth-description">Create an account and bring your files together.</p>

      <form onSubmit={handleSubmit}>
        <div className="form-field">
          <label htmlFor="register-email">Email</label>
          <input id="register-email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="email" required placeholder="you@example.com"/>
        </div>

        <PasswordField id="register-password" value={password} onChange={setPassword} autoComplete="new-password" minLength={8}/>
        <p className="field-hint">Use at least 8 characters.</p>
        <PasswordField id="confirm-password" label="Confirm password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password"/>

        <button className="button primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}<Icon name="arrow" size={18}/>
        </button>

        {error && <p className="feedback error" role="alert">{error}</p>}
      </form>

      <p className="auth-switch">Already have an account? <button className="text-button" type="button" onClick={onShowLogin}>Sign in</button></p>
    </AuthLayout>);
}
