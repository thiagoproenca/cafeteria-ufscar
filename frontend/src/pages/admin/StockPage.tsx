import { useState } from 'react';
import { Badge, Button, ErrorBox, Loading } from '../../components/ui';
import type { Ingredient } from '../../services/inventory';
import { registerEntry, updateMinimum } from '../../services/stock';
import { errMsg, num } from '../../lib/format';
import type { Role } from '../../lib/rbac';

function Row({ item, canManage, onChanged, onError }: {
  item: Ingredient; canManage: boolean; onChanged: () => void; onError: (m: string) => void;
}) {
  const [add, setAdd] = useState('');
  const [busy, setBusy] = useState(false);
  const current = num(item.current_quantity);
  const min = num(item.minimum_quantity);
  const low = current <= min;
  const pct = Math.min(100, min > 0 ? (current / (min * 3)) * 100 : 100);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true); onError('');
    try { await fn(); onChanged(); } catch (e) { onError(errMsg(e)); } finally { setBusy(false); }
  }

  return (
    <div className="stock-row">
      <div>
        <h3>{item.name}</h3>
        <span className="muted">{current.toLocaleString('pt-BR')} {item.unit_code} em estoque</span>
      </div>
      <div>
        <div className="inline" style={{ justifyContent: 'space-between' }}>
          {low ? <Badge tone="red">Estoque baixo</Badge> : <Badge tone="green">Em dia</Badge>}
          <label className="muted inline">Mínimo
            {canManage ? (
              <input type="number" min={0} step="any" defaultValue={min} disabled={busy}
                onBlur={(e) => {
                  const v = Number(e.target.value);
                  if (Number.isFinite(v) && v >= 0 && v !== min) void run(() => updateMinimum(item.id, v));
                }} />
            ) : <strong>{min.toLocaleString('pt-BR')} {item.unit_code}</strong>}
          </label>
        </div>
        <div className={`bar ${low ? 'low' : ''}`}><i style={{ width: `${pct}%` }} /></div>
      </div>
      {canManage ? (
        <form className="inline" onSubmit={(e) => {
          e.preventDefault();
          const n = Number(add);
          if (n > 0) void run(async () => { await registerEntry(item.id, n, 'Reposição de estoque'); setAdd(''); });
        }}>
          <input type="number" min={0} step="any" placeholder={item.unit_code} value={add}
            onChange={(e) => setAdd(e.target.value)} aria-label={`Quantidade a repor de ${item.name}`} />
          <Button size="sm" variant="secondary" type="submit" disabled={busy || !(Number(add) > 0)}>Repor</Button>
        </form>
      ) : <span />}
    </div>
  );
}

export default function StockPage({ role, ingredients, loading, error, reload }: {
  role: Role; ingredients: Ingredient[]; loading: boolean; error: string; reload: () => Promise<void>;
}) {
  const [actionError, setActionError] = useState('');
  const sorted = ingredients.filter((i) => i.is_active).sort((a, b) =>
    Number(num(b.current_quantity) <= num(b.minimum_quantity)) - Number(num(a.current_quantity) <= num(a.minimum_quantity))
    || a.name.localeCompare(b.name));
  return (
    <>
      <div className="page-head"><h1>Estoque</h1></div>
      <p className="muted" style={{ marginBottom: 12 }}>Os insumos são baixados automaticamente quando um pedido é concluído.</p>
      {actionError && <div className="err" role="alert">{actionError}</div>}
      {loading && <Loading label="Carregando estoque…" />}
      {error && <ErrorBox message={error} onRetry={() => void reload()} />}
      {!loading && !error && sorted.length === 0 && <p className="muted">Nenhum ingrediente cadastrado.</p>}
      <div>{sorted.map((i) => <Row key={i.id} item={i} canManage={role === 'admin'}
        onChanged={() => void reload()} onError={setActionError} />)}</div>
    </>
  );
}
