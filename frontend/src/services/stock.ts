import { http } from './http';

export const registerEntry = (ingredientId: string, quantity: number, reason: string) =>
  http('/api/inventory/movements', {
    method: 'POST',
    body: { ingredientId, quantityDelta: quantity, movementType: 'entry', reason },
  });

export const updateMinimum = (ingredientId: string, minimumQuantity: number) =>
  http(`/api/inventory/ingredients/${ingredientId}`, { method: 'PATCH', body: { minimumQuantity } });
