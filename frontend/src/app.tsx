import { usePath } from './router';
import TotemPage from './pages/TotemPage';
import AdminApp from './pages/admin/AdminApp';

function App() {
  const path = usePath();
  return path === '/admin' || path.startsWith('/admin/') ? <AdminApp /> : <TotemPage />;
}

export default App;
