import { useState } from 'react';
import type { SubmitEvent } from 'react';
import { loginUser } from '../api/authApi';
import type { AuthUser } from '../api/authApi';

interface LoginPageProps {
  onLogin: (user: AuthUser) => void;
  onShowRegister?: () => void;
}

export default function LoginPage({ onLogin, onShowRegister }: LoginPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const user = await loginUser(email, password);
      onLogin(user);
    } catch (error) {
      setError(
        error instanceof Error ? error.message : 'Something went wrong'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Welcome to FolioCrate</h1>
      <p>Sign in to manage your documents.</p>

      <form onSubmit={handleSubmit}>
        <div>
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </div>

        <div>
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="current-password"
            required
          />
        </div>

        <button type="submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign In'}
        </button>

        {error && <p role="alert">{error}</p>}
        {success && <p role="status">{success}</p>}
      </form>
      <p>
        Don't have an account?{' '}
        <button type="button" onClick={onShowRegister}>
          Register
        </button>
      </p>
    </main>
  );
}