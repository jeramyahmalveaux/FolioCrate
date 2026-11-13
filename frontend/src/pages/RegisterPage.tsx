import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { registerUser } from '../api/authApi';

interface RegisterPageProps {
  onShowLogin: () => void;
}

export default function RegisterPage({
  onShowLogin,
}: RegisterPageProps) {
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
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Registration failed'
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (registeredEmail) {
    return (
      <main>
        <h1>Account created!</h1>
        <p role="status">
          Your account for {registeredEmail} was created successfully.
        </p>
        <button type="button" onClick={onShowLogin}>
          Go to Sign In
        </button>
      </main>
    );
  }

  return (
    <main>
      <h1>Create your FolioCrate account</h1>
      <p>Sign up to start managing your documents.</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div>
          <label htmlFor="register-password">Password</label>
          <input
            id="register-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>

        <div>
          <label htmlFor="confirm-password">Confirm Password</label>
          <input
            id="confirm-password"
            type="password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            autoComplete="new-password"
            required
          />
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating account...' : 'Create Account'}
        </button>

        {error && <p role="alert">{error}</p>}
      </form>

      <p>Already have an account?</p>
      <button type="button" onClick={onShowLogin}>
        Sign In
      </button>
    </main>
  );
}