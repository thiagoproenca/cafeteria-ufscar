
import type { AuthUser } from '../services/auth';
import ProductsList from './ProductsLists';
import InventoryList from './InventoryList';
import OrdersList from './OrdersLists';
import KitchenOrders from './KitchenOrders';
import PaymentsList from './PaymentsLists';
import RecipesManager from './RecipesManager';

interface DashboardProps {
  user: AuthUser;
  onLogout: () => void;
}

function Dashboard({ user, onLogout }: DashboardProps) {
  const areas = {
    admin: [
      'Produtos e receitas',
      'Estoque',
      'Pedidos',
      'Funcionários',
      'Pagamentos',
    ],
    attendant: [
      'Produtos',
      'Pedidos',
      'Pagamentos',
    ],
    kitchen: [
      'Pedidos em preparação',
    ],
  };

  const titles = {
    admin: 'Painel administrativo',
    attendant: 'Atendimento',
    kitchen: 'Painel da cozinha',
  };

  return (
    <main>
      <h1>Sistema de Gestão para a Cafeteria UFSCar</h1>

      <section>
        <h2>{titles[user.role]}</h2>
        <p>Usuário: {user.name}</p>
        <p>Perfil: {user.role}</p>

        <h3>Áreas disponíveis</h3>

        <ul>
          {areas[user.role].map((area) => (
            <li key={area}>{area}</li>
          ))}
        </ul>

        {(user.role === 'admin' || user.role === 'attendant') && (
          <ProductsList />
        )}

        {user.role === 'admin' && <RecipesManager />}

        {user.role === 'admin' && <InventoryList />}

        {(user.role === 'admin' || user.role === 'attendant') && (
          <OrdersList />
        )}

        {user.role === 'kitchen' && <KitchenOrders />}

        {(user.role === 'admin' || user.role === 'attendant') && (
          <PaymentsList />
        )}

        <button onClick={onLogout}>Sair</button>
      </section>
    </main>
  );
}

export default Dashboard;
