import type { Table } from '../services/orders';
import { Segmented } from './ui';

export type ServiceType = 'counter' | 'table';

export function Destination({ serviceType, tableId, tables, onChange }: {
  serviceType: ServiceType; tableId: string; tables: Table[]; onChange: (s: ServiceType, tableId: string) => void;
}) {
  const hasTables = tables.length > 0;
  return (
    <div className="dest">
      <Segmented value={serviceType} onChange={(s) => onChange(s, '')}
        options={[{ value: 'counter', label: 'Balcão' }, ...(hasTables ? [{ value: 'table' as const, label: 'Mesa' }] : [])]} />
      {serviceType === 'table' && (
        <label className="field">
          <span>Mesa</span>
          <select value={tableId} onChange={(e) => onChange('table', e.target.value)}>
            <option value="">Escolha a mesa</option>
            {[...tables].sort((a, b) => a.number - b.number).map((t) => <option key={t.id} value={t.id}>Mesa {t.number}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}
