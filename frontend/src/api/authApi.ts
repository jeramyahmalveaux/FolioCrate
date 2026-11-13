export interface CsrfResponse {
  token: string;
  headerName: string;
  parameterName: string;
}

export interface AuthUser {
  email: string;
  userId: string;
}

export async function getCsrfToken(): Promise<CsrfResponse> {
  const response = await fetch('/api/auth/csrf', {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Failed to retrieve CSRF token');
  }

  return response.json();
}

export async function loginUser(
  email: string,
  password: string
): Promise<AuthUser> {

  const csrf = await getCsrfToken();

  const response = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    if (response.status === 401) {
      throw new Error('Invalid email or password');
    }

    throw new Error('Login failed. Please try again.');
  }

  return response.json();
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch('/api/auth/me', {
    credentials: 'include',
  });

  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error('Failed to check authentication');
  }

  return response.json();
}

export async function logoutUser(): Promise<void> {
  const csrf = await getCsrfToken();

  const response = await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: {
      [csrf.headerName]: csrf.token,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to log out');
  }
}

export async function registerUser(
  email: string,
  password: string
): Promise<AuthUser> {
  const csrf = await getCsrfToken();

  const response = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      [csrf.headerName]: csrf.token,
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    if (response.status === 409) {
      throw new Error('An account with this email already exists.');
    }

    if (response.status === 400) {
      throw new Error('Please check your email and password.');
    }

    throw new Error('Registration failed. Please try again.');
  }

  return response.json();
}