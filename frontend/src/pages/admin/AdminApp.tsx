import { useEffect, useState, type FormEvent } from 'react';
import { Link, navigate, usePath } from '../../router';
import { getCurrentUser, login, logout, type AuthUser } from '../../services/auth';
import { getIngredients } from '../../services/inventory';
import { usePolling } from '../../hooks/usePolling';
import { can, homePath, type Area } from '../../lib/rbac';
import { ROLE_LABEL } from '../../lib/labels';
import { errMsg, num } from '../../lib/format';
import { Button, Loading } from '../../components/ui';
import OrdersPage from './OrdersPage';
import KitchenPage from './KitchenPage';
import StockPage from './StockPage';
import MenuAdminPage from './MenuAdminPage';
import TeamPage from './TeamPage';
import ReportsPage from './ReportsPage';

function Login({ onLogin }: { onLogin: (u: AuthUser) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault(); setError(''); setBusy(true);
    try { onLogin((await login(email, password)).user); }
    catch (err) { setError(errMsg(err, 'Erro ao realizar login.')); }
    finally { setBusy(false); }
  }

  return (
    <main className="login">
      <div>
        <span className="brand">Cafeteria UFSCar</span>
        <h1 style={{ marginTop: 16 }}>Entrar</h1>
        <p className="muted" style={{ marginTop: 6 }}>Acesso exclusivo da equipe.</p>
      </div>
      <form className="stack" onSubmit={submit}>
        <label className="field"><span>E-mail</span>
          <input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label className="field"><span>Senha</span>
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {error && <div className="err" role="alert">{error}</div>}
        <Button type="submit" block disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
      </form>
      <Link to="/" className="muted">← Voltar ao totem</Link>
    </main>
  );
}

const ROUTES: { path: string; area: Area; label: string }[] = [
  { path: '/admin', area: 'orders', label: 'Pedidos' },
  { path: '/admin/cozinha', area: 'kitchen', label: 'Cozinha' },
  { path: '/admin/estoque', area: 'stock', label: 'Estoque' },
  { path: '/admin/cardapio', area: 'menu', label: 'Cardápio' },
  { path: '/admin/equipe', area: 'team', label: 'Equipe' },
  { path: '/admin/relatorios', area: 'reports', label: 'Relatórios' },
];

function Shell({ user, onLogout }: { user: AuthUser; onLogout: () => void }) {
  const path = usePath().replace(/\/+$/, '') || '/';
  const route = ROUTES.find((r) => r.path === path);
  const allowed = !!route && can(user.role, route.area);

  const hasStockAccess = can(user.role, 'stock');

  const stock = usePolling(
    () => hasStockAccess ? getIngredients() : Promise.resolve([]),
    hasStockAccess ? 30000 : 0,
  );
  
  const low = (stock.data ?? []).filter((i) => i.is_active && num(i.current_quantity) <= num(i.minimum_quantity));

  useEffect(() => { if (!allowed) navigate(homePath(user.role)); }, [allowed, user.role]);
  if (!allowed || !route) return null;

  return (
    <div className="admin">
      <aside className="side">
        <span className="brand">Cafeteria UFSCar</span>
        <nav className="nav" aria-label="Principal">
          {ROUTES.filter((r) => can(user.role, r.area)).map((r) => (
            <Link key={r.path} to={r.path} className={r.path === path ? 'active' : ''}>
              {r.label}{r.area === 'stock' && low.length > 0 && <span className="pill">{low.length}</span>}
            </Link>
          ))}
        </nav>
        <div className="me">
          <div><strong>{user.name}</strong>{ROLE_LABEL[user.role]}</div>
          <Button variant="secondary" size="sm" onClick={onLogout}>Sair</Button>
          <Link to="/" className="side-link">Abrir totem</Link>
        </div>
      </aside>
      <main className="main">
        {low.length > 0 && (
          <div className="alert" role="alert">
            <span>⚠️ Estoque baixo: {low.map((i) => i.name).join(', ')}.</span>
            {route.area !== 'stock' && can(user.role, 'stock') && <Link to="/admin/estoque" className="alert-link">Ver estoque</Link>}
          </div>
        )}
        {route.area === 'orders' && <OrdersPage role={user.role} />}
        {route.area === 'kitchen' && <KitchenPage />}
        {route.area === 'stock' && <StockPage role={user.role} ingredients={stock.data ?? []} loading={stock.loading}
          error={stock.error} reload={stock.reload} />}
        {route.area === 'menu' && <MenuAdminPage />}
        {route.area === 'team' && <TeamPage />}
        {route.area === 'reports' && <ReportsPage />}
      </main>
    </div>
  );
}

export default function AdminApp() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    getCurrentUser().then(setUser).catch(() => setUser(null)).finally(() => setChecking(false));
  }, []);

  if (checking) return <main className="login"><Loading /></main>;
  if (!user) return <Login onLogin={setUser} />;
  return <Shell user={user} onLogout={() => { logout(); setUser(null); }} />;
}
