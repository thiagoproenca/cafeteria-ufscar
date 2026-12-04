
import { useState } from 'react';
import { ErrorBox, Loading, Button } from '../../components/ui';
import { loadSalesData, type SalesReport } from '../../services/reports';
import { brl } from '../../lib/format';

interface Row {
  label: string;
  value: number;
  text: string;
}

function formatDateInput(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 8);

  if (digits.length <= 2) return digits;
  if (digits.length <= 4) {
    return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  }

  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function parseBrazilianDate(value: string): string | null {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);

  if (!match) return null;

  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));

  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return null;
  }

  return `${year}-${month}-${day}`;
}

function addOneDay(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + 1));

  return [
    date.getUTCFullYear(),
    String(date.getUTCMonth() + 1).padStart(2, '0'),
    String(date.getUTCDate()).padStart(2, '0'),
  ].join('-');
}

function Bars({ rows, peak = false }: { rows: Row[]; peak?: boolean }) {
  const max = Math.max(1, ...rows.map((row) => row.value));
  const highest = Math.max(0, ...rows.map((row) => row.value));

  if (!rows.length) {
    return <p className="muted">Sem dados no período.</p>;
  }

  return (
    <div>
      {rows.map((row) => (
        <div
          key={row.label}
          className={`hbar ${peak && row.value === highest && row.value > 0 ? 'peak' : ''}`}
        >
          <span>{row.label}</span>
          <div className="bar">
            <i style={{ width: `${(row.value / max) * 100}%` }} />
          </div>
          <b>{row.text}</b>
        </div>
      ))}
    </div>
  );
}

const paymentLabels: Record<string, string> = {
  cash: 'Dinheiro',
  pix: 'Pix',
  card: 'Cartão',
};

export default function ReportsPage() {
  const [startDate, setStartDate] = useState('04/12/2026');
  const [endDate, setEndDate] = useState('04/12/2026');
  const [report, setReport] = useState<SalesReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function generateReport() {
    const start = parseBrazilianDate(startDate);
    const end = parseBrazilianDate(endDate);

    if (!start || !end || start > end) {
      setError('Informe um intervalo válido no formato dd/mm/aaaa.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await loadSalesData(start, addOneDay(end));
      setReport(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar relatório.');
    } finally {
      setLoading(false);
    }
  }

  const periods: Row[] = report
    ? [{
        label: 'Total do período',
        value: report.revenue,
        text: brl(report.revenue),
      }]
    : [];

  const paymentRows: Row[] = report?.paymentMethods.map((payment) => ({
    label: paymentLabels[payment.payment_method] ?? payment.payment_method,
    value: payment.amount,
    text: `${brl(payment.amount)} · ${payment.percentage.toFixed(2).replace('.', ',')}%`,
  })) ?? [];

  const productRows: Row[] = report?.productSales.map((product) => ({
    label: product.productName,
    value: Number(product.quantity),
    text: `${product.quantity} un.`,
  })) ?? [];

  const hourlyRows: Row[] = report?.hourlySales.map((item) => ({
    label: item.label,
    value: Number(item.orderCount),
    text: `${item.orderCount} pedido(s)`,
  })) ?? [];

  const highestQuantity = Math.max(
    0,
    ...productRows.map((row) => row.value),
  );

  const lowestQuantity = Math.min(
    ...productRows.map((row) => row.value),
  );

  const bestProducts = productRows.filter(
    (row) => row.value === highestQuantity && highestQuantity > 0,
  );

  const worstProducts = productRows.filter(
    (row) => row.value === lowestQuantity && lowestQuantity > 0,
  );

  const peakHour = hourlyRows.length > 0
    ? [...hourlyRows].sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))[0]
    : null;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Relatórios</h1>
          <p className="muted" style={{ marginTop: 6 }}>
            Acompanhe o desempenho de vendas da cafeteria.
          </p>
        </div>
      </div>

      <section className="card card-white" style={{ marginBottom: 24 }}>
        <h2>Período de análise</h2>

        <div className="row">
          <label className="field">
            Data inicial
            <input
              type="text"
              inputMode="numeric"
              placeholder="dd/mm/aaaa"
              maxLength={10}
              value={startDate}
              onChange={(event) => setStartDate(formatDateInput(event.target.value))}
            />
          </label>

          <label className="field">
            Data final
            <input
              type="text"
              inputMode="numeric"
              placeholder="dd/mm/aaaa"
              maxLength={10}
              value={endDate}
              onChange={(event) => setEndDate(formatDateInput(event.target.value))}
            />
          </label>

          <Button onClick={generateReport} disabled={loading}>
            Gerar relatório
          </Button>
        </div>
      </section>

      {loading && <Loading label="Calculando relatórios..." />}
      {error && <ErrorBox message={error} onRetry={generateReport} />}

      {report && !loading && (
        <>
          <div className="kpis">
            <div className="kpi">
              <span>Faturamento total</span>
              <strong>{brl(report.revenue)}</strong>
            </div>

            <div className="kpi">
              <span>Pedidos concluídos</span>
              <strong>{report.orderCount}</strong>
            </div>

            <div className="kpi">
              <span>Ticket médio</span>
              <strong>{brl(report.averageTicket)}</strong>
            </div>
          </div>

          <div className="split">
            <section className="card card-white">
              <h2>Faturamento no período</h2>
              <Bars rows={periods} />
            </section>

            <section className="card card-white">
              <h2>Formas de pagamento</h2>
              <Bars rows={paymentRows} />
              <p className="muted">
                Distribuição dos pagamentos aprovados por valor.
              </p>
            </section>
          </div>

          <div className="split" style={{ marginTop: 24 }}>
            <section className="card card-white">
              <h2>Produtos mais e menos vendidos</h2>

              {bestProducts.length > 0 && worstProducts.length > 0 ? (
                <>
                  <div className="kpis">
                    <div className="kpi">
                      <span>Mais vendido</span>
                      <strong>
                        {bestProducts.map((product) => product.label).join(', ')}
                      </strong>
                      <span>{bestProducts[0].text} cada</span>
                    </div>

                    <div className="kpi">
                      <span>Menos vendido</span>
                      <strong>
                        {worstProducts.map((product) => product.label).join(', ')}
                      </strong>
                      <span>{worstProducts[0].text} cada</span>
                    </div>
                  </div>

                  <h3 style={{ marginTop: 20 }}>Vendas por produto</h3>
                  <Bars rows={productRows} peak />
                </>
              ) : (
                <p className="muted">Sem vendas de produtos no período.</p>
              )}
            </section>

            <section className="card card-white">
              <h2>Horários de maior movimento</h2>

              {peakHour ? (
                <>
                  <div className="kpi" style={{ marginBottom: 20 }}>
                    <span>Horário de pico</span>
                    <strong>{peakHour.label}</strong>
                    <span>{peakHour.text}</span>
                  </div>

                  <h3>Pedidos por horário</h3>
                  <Bars rows={hourlyRows} peak />
                </>
              ) : (
                <p className="muted">Sem pedidos concluídos no período.</p>
              )}
            </section>
          </div>
        </>
      )}
    </>
  );
}
