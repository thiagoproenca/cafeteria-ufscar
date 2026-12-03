import { useState } from 'react';
import { Button, Modal } from '../../components/ui';
import { errMsg } from '../../lib/format';

export default function CancelModal({ title, onConfirm, onClose }: {
  title: string; onConfirm: (reason: string) => Promise<void>; onClose: () => void;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit() {
    setBusy(true); setError('');
    try { await onConfirm(reason.trim()); onClose(); }
    catch (e) { setError(errMsg(e)); setBusy(false); }
  }

  return (
    <Modal title={title} onClose={onClose}
      footer={<><Button variant="secondary" onClick={onClose}>Voltar</Button>
        <Button variant="danger" disabled={!reason.trim() || busy} onClick={submit}>{busy ? 'Cancelando…' : 'Confirmar cancelamento'}</Button></>}>
      <div className="stack">
        <label className="field"><span>Motivo (obrigatório)</span>
          <textarea rows={3} value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} placeholder="Ex.: cliente desistiu" /></label>
        {error && <div className="err" role="alert">{error}</div>}
      </div>
    </Modal>
  );
}
