import { useMemo, useState } from 'react';
import { ErrorBox, Loading, Segmented } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import { loadSalesData, type Period } from '../../services/reports';
import { brl, num } from '../../lib/format';

interface Row { label: string; value: number; text: string }
const pad = (n: number) => String(n).padStart(2, '0');

function Bars({ rows, peak }: { rows: Row[]; peak?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const top = Math.max(0, ...rows.map((r) => r.value));
  if (rows.length === 0) return <p className="muted">Sem vendas no período.</p>;
  return (
    <div>
      {rows.map((r) => (
        <div key={r.label} className={`hbar ${peak && r.value === top && top > 0 ? 'peak' : ''}`}>
          <span>{r.label}</span><div className="bar"><i style={{ width: `${(r.value / max) * 100}%` }} /></div><b>{r.text}</b>
        </div>
      ))}
    </div>
  );
}

export default function ReportsPage() {
  const [period, setPeriod] = useState<Period>('day');
  const sales = usePolling(() => loadSalesData(period), 0, [period]);

  const view = useMemo(() => {
    if (!sales.data) return null;
    const { orders, details } = sales.data;
    const revenue = orders.reduce((s, o) => s + num(o.total), 0);

    const byPeriod = new Map<string, number>();
    const hours = new Map<number, number>();
    orders.forEach((o) => {
      const d = new Date(o.created_at);
      const key = period === 'day' ? `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}` : `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
      byPeriod.set(key, (byPeriod.get(key) ?? 0) + num(o.total));
      hours.set(d.getHours(), (hours.get(d.getHours()) ?? 0) + 1);
    });
    const periods: Row[] = [...byPeriod.entries()].sort().map(([k, v]) => ({
      label: period === 'day' ? `${k.slice(8)}/${k.slice(5, 7)}`
        : new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }),
      value: v, text: brl(v),
    }));

    const items = new Map<string, number>();
    details.forEach((o) => o.items.filter((i) => !i.is_cancelled).forEach((i) => items.set(i.product_name, (items.get(i.product_name) ?? 0) + i.quantity)));
    const top: Row[] = [...items.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([label, value]) => ({ label, value, text: `${value} un` }));

    const peaks: Row[] = Array.from({ length: 14 }, (_, i) => i + 7).map((h) => ({
      label: `${pad(h)}h`, value: hours.get(h) ?? 0, text: String(hours.get(h) ?? 0),
    }));
    return { count: orders.length, revenue, ticket: orders.length ? revenue / orders.length : 0, periods, top, peaks };
  }, [sales.data, period]);

  return (
    <>
      <div className="page-head">
        <h1>Relatórios</h1>
        <div style={{ width: 260 }}>
          <Segmented value={period} onChange={setPeriod} options={[{ value: 'day', label: 'Diário' }, { value: 'month', label: 'Mensal' }]} />
        </div>
      </div>
      <p className="muted" style={{ marginBottom: 16 }}>
        {period === 'day' ? 'Últimos 14 dias' : 'Últimos 3 meses'}, considerando pedidos concluídos.
      </p>

      {sales.loading && <Loading label="Calculando relatórios…" />}
      {sales.error && <ErrorBox message={sales.error} onRetry={sales.reload} />}
      {view && !sales.loading && (
        <>
          <div className="kpis">
            <div className="kpi"><span>Faturamento</span><strong>{brl(view.revenue)}</strong></div>
            <div className="kpi"><span>Pedidos concluídos</span><strong>{view.count}</strong></div>
            <div className="kpi"><span>Ticket médio</span><strong>{brl(view.ticket)}</strong></div>
          </div>
          <div className="split">
            <section className="card card-white"><h2>Faturamento por {period === 'day' ? 'dia' : 'mês'}</h2><Bars rows={view.periods} /></section>
            <section className="card card-white"><h2>Itens mais vendidos</h2><Bars rows={view.top} />
              {sales.data?.sampled && <p className="muted">Calculado sobre os 150 pedidos mais recentes do período.</p>}</section>
            <section className="card card-white" style={{ gridColumn: '1 / -1' }}><h2>Horários de pico</h2>
              <p className="muted">Pedidos por hora do dia. O pico fica em azul.</p><Bars rows={view.peaks} peak /></section>
          </div>
        </>
      )}
    </>
  );
}
