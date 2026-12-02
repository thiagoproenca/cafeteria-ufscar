
import type { AuthUser } from '../services/auth';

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

        <button onClick={onLogout}>Sair</button>
      </section>
    </main>
  );
}

export default Dashboard;
