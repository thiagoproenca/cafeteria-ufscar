import { useMemo, useState } from 'react';
import type { Product } from '../services/products';
import { brl, emojiFor, num } from '../lib/format';
import { Stepper } from './ui';

export function useCart(products: Product[], initial: Record<string, number> = {}) {
  const [qty, setQty] = useState<Record<string, number>>(initial);
  const add = (id: string) => setQty((q) => ({ ...q, [id]: (q[id] ?? 0) + 1 }));
  const remove = (id: string) => setQty((q) => {
    const next = { ...q };
    if ((next[id] ?? 0) <= 1) delete next[id]; else next[id] -= 1;
    return next;
  });
  const clear = () => setQty({});
  const lines = useMemo(
    () => products.filter((p) => qty[p.id]).map((p) => ({ product: p, quantity: qty[p.id] })),
    [products, qty],
  );
  const count = lines.reduce((s, l) => s + l.quantity, 0);
  const total = lines.reduce((s, l) => s + num(l.product.price) * l.quantity, 0);
  return { qty, add, remove, clear, lines, count, total };
}

export function Catalog({ products, qty, onAdd, onRemove, compact }: {
  products: Product[]; qty: Record<string, number>;
  onAdd: (id: string) => void; onRemove: (id: string) => void; compact?: boolean;
}) {
  const [term, setTerm] = useState('');
  const visible = products.filter((p) => p.name.toLowerCase().includes(term.trim().toLowerCase()));
  return (
    <>
      {products.length > 6 && (
        <label className="search">
          <span className="sr">Buscar item</span>
          <input type="search" placeholder="Buscar no cardápio" value={term} onChange={(e) => setTerm(e.target.value)} />
        </label>
      )}
      {visible.length === 0 ? <p className="muted">Nenhum item encontrado.</p> : (
        <div className={`menu-grid ${compact ? 'menu-compact' : ''}`}>
          {visible.map((p) => {
            const n = qty[p.id] ?? 0;
            return (
              <article key={p.id} className="dish">
                <div className="dish-tile" aria-hidden="true">{emojiFor(p.name)}</div>
                <div className="dish-info">
                  <h3>{p.name}</h3>
                  <p>{brl(p.price)}</p>
                  {p.description && !compact && <p className="dish-desc">{p.description}</p>}
                </div>
                <div className="dish-action">
                  {n > 0 ? <Stepper value={n} onInc={() => onAdd(p.id)} onDec={() => onRemove(p.id)} />
                    : <button type="button" className="add-btn" onClick={() => onAdd(p.id)} aria-label={`Adicionar ${p.name}`}>+</button>}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </>
  );
}
