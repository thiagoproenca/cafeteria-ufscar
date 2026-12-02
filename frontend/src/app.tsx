import { useEffect, useState } from 'react';
import {
  login,
  logout,
  getCurrentUser,
  type AuthUser,
} from './services/auth';

import Dashboard from './components/Dashboard';

function App() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getCurrentUser()
        .then(setUser)
        .catch(() => setUser(null));
  }, []);

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setLoading(true);

    try {
      const result = await login(email, password);
      setUser(result.user);
      setPassword('');
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : 'Erro ao realizar login.',
      );
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    logout();
    setUser(null);
    setEmail('');
    setPassword('');
  }

  if (user) {
    return (
      <Dashboard
      user={user}
      onLogout={handleLogout}
      />
    );
  }

  return (
    <main>
      <h1>Sistema de Gestão para a Cafeteria UFSCar</h1>
      <h2>Login</h2>

      <form onSubmit={handleLogin}>
        <div>
          <label htmlFor="email">E-mail</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div>
          <label htmlFor="password">Senha</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && <p>{error}</p>}

        <button type="submit" disabled={loading}>
          {loading ? 'Entrando...' : 'Entrar'}
        </button>
      </form>
    </main>
  );
}

export default App;
