import type { OrderStatus } from '../services/orders';
import type { PaymentMethod } from '../services/payments';
import type { Role } from './rbac';

export const STATUS_LABEL: Record<OrderStatus, string> = {
  open: 'Em aberto', in_preparation: 'Em preparo', ready: 'Pronto', completed: 'Concluído', cancelled: 'Cancelado',
};
export const STATUS_TONE: Record<OrderStatus, string> = {
  open: 'blue', in_preparation: 'amber', ready: 'green', completed: 'gray', cancelled: 'red',
};
export const METHOD_LABEL: Record<PaymentMethod, string> = { cash: 'Dinheiro', pix: 'Pix', card: 'Cartão' };
export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Administrador', attendant: 'Atendente / Caixa', kitchen: 'Cozinha',
};
