import { useState, type FormEvent } from 'react';
import { Badge, Button, Empty, ErrorBox, Loading, Modal, Segmented } from '../../components/ui';
import { usePolling } from '../../hooks/usePolling';
import {
  createEmployee, createUser, deactivateEmployee, listEmployees, type EmployeeRow,
} from '../../services/employees';
import { addShift, addTask, listShifts, listTasks, removeShift, toggleTask } from '../../services/schedule';
import { errMsg, WEEKDAYS } from '../../lib/format';
import { ROLE_LABEL } from '../../lib/labels';
import type { Role } from '../../lib/rbac';

type Tab = 'people' | 'shifts' | 'tasks';

function AccessModal({ employee, onClose, onSaved }: { employee: EmployeeRow; onClose: () => void; onSaved: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('attendant');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await createUser({ employeeId: employee.id, email: email.trim(), password, role });
      onSaved();
      onClose();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Criar acesso · ${employee.name}`} onClose={onClose}>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          <span>E-mail</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">
          <span>Senha (8 a 72 caracteres)</span>
          <input
            type="password"
            minLength={8}
            maxLength={72}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <label className="field">
          <span>Papel</span>
          <select value={role} onChange={(e) => setRole(e.target.value as Role)}>
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
        </label>
        {error && <div className="err" role="alert">{error}</div>}
        <Button type="submit" block disabled={busy}>{busy ? 'Criando…' : 'Criar acesso'}</Button>
      </form>
    </Modal>
  );
}

export default function TeamPage() {
  const [tab, setTab] = useState<Tab>('people');
  const employees = usePolling(listEmployees);
  const shifts = usePolling(listShifts);
  const tasks = usePolling(listTasks);

  const allEmployees = employees.data ?? [];
  const active = allEmployees.filter((e) => Boolean(e.is_active));

  const nameOf = (id: string) => {
    const found = allEmployees.find((e) => e.id === id);
    if (!found) return 'Colaborador removido';
    return found.is_active ? found.name : `${found.name} (Inativo)`;
  };

  const [name, setName] = useState('');
  const [access, setAccess] = useState<EmployeeRow | null>(null);
  const [error, setError] = useState('');
  const [emp, setEmp] = useState('');
  const [day, setDay] = useState(1);
  const [start, setStart] = useState('08:00');
  const [end, setEnd] = useState('16:00');
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('');

  async function guard(fn: () => Promise<unknown>) {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errMsg(e));
    }
  }

  // Garante que o ID selecionado ainda pertence a um colaborador ativo
  const selectedEmp = active.some((e) => e.id === emp) ? emp : (active[0]?.id ?? '');
  const selectedAssignee = active.some((e) => e.id === assignee) ? assignee : (active[0]?.id ?? '');

  return (
    <>
      <div className="page-head"><h1>Equipe</h1></div>
      <div className="tabs">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: 'people', label: 'Colaboradores' },
            { value: 'shifts', label: 'Escalas' },
            { value: 'tasks', label: 'Tarefas' },
          ]}
        />
      </div>

      {error && <div className="err" role="alert" style={{ marginBottom: 16 }}>{error}</div>}
      {employees.error && <ErrorBox message={employees.error} onRetry={employees.reload} />}

      {tab === 'people' && (
        <div className="stack">
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return;
              void guard(async () => {
                await createEmployee(name.trim());
                setName('');
                await employees.reload();
              });
            }}
          >
            <label className="field">
              <span>Novo colaborador</span>
              <input
                value={name}
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nome completo"
              />
            </label>
            <Button type="submit" disabled={!name.trim()}>Cadastrar</Button>
          </form>

          {employees.loading ? (
            <Loading />
          ) : allEmployees.length === 0 ? (
            <Empty title="Nenhum colaborador" hint="Cadastre o primeiro acima." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Nome</th>
                    <th>Acesso</th>
                    <th style={{ textAlign: 'right' }}>Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {allEmployees.map((e) => {
                    const roleText = e.role ? (ROLE_LABEL[e.role] ?? e.role) : null;
                    return (
                      <tr key={e.id} className={!e.is_active ? 'row-inactive' : undefined}>
                        <td>
                          <div className="emp-cell">
                            <div className="emp-title">
                              <strong>{e.name || 'Sem nome'}</strong>
                              {!e.is_active && <Badge tone="red">Inativo</Badge>}
                            </div>
                            <span className="muted">
                              {e.email ? e.email : 'Sem conta de acesso'}
                            </span>
                          </div>
                        </td>
                        <td>
                          {roleText ? (
                            <Badge tone={e.role === 'admin' ? 'blue' : 'gray'}>{roleText}</Badge>
                          ) : (
                            <span className="muted">Sem acesso</span>
                          )}
                        </td>
                        <td>
                          <div className="actions actions-end">
                            {e.is_active ? (
                              <>
                                {!e.user_id && (
                                  <Button size="sm" variant="secondary" onClick={() => setAccess(e)}>
                                    Criar acesso
                                  </Button>
                                )}
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() =>
                                    window.confirm(`Desativar ${e.name}?`) &&
                                    void guard(async () => {
                                      await deactivateEmployee(e.id);
                                      await employees.reload();
                                    })
                                  }
                                >
                                  Desativar
                                </Button>
                              </>
                            ) : (
                              <span className="muted">Cadastro inativo</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'shifts' && (
        <div className="stack">
          <p className="muted">Escalas e tarefas ficam salvas neste navegador até a API oferecer esse recurso.</p>
          {active.length === 0 && !employees.loading ? (
            <Empty
              title="Nenhum colaborador ativo"
              hint="Cadastre ou ative um colaborador na aba Colaboradores antes de criar escalas."
            />
          ) : (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                if (!selectedEmp) return;
                void guard(async () => {
                  await addShift({ employeeId: selectedEmp, weekday: day, start, end });
                  await shifts.reload();
                });
              }}
            >
              <label className="field">
                <span>Colaborador</span>
                <select value={selectedEmp} onChange={(e) => setEmp(e.target.value)} disabled={active.length === 0}>
                  {active.map((x) => (
                    <option key={x.id} value={x.id}>{x.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Dia</span>
                <select value={day} onChange={(e) => setDay(Number(e.target.value))}>
                  {WEEKDAYS.map((w, i) => (
                    <option key={w} value={i}>{w}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Entrada</span>
                <input type="time" value={start} onChange={(e) => setStart(e.target.value)} />
              </label>
              <label className="field">
                <span>Saída</span>
                <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
              </label>
              <Button type="submit" disabled={!selectedEmp || start >= end}>Adicionar turno</Button>
            </form>
          )}

          {(shifts.data ?? []).length === 0 ? (
            <Empty title="Nenhum turno cadastrado" hint="Adicione o primeiro turno acima." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Dia</th>
                    <th>Colaborador</th>
                    <th>Horário</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {[...(shifts.data ?? [])]
                    .sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start))
                    .map((s) => (
                      <tr key={s.id}>
                        <td>{WEEKDAYS[s.weekday] ?? '—'}</td>
                        <td><strong>{nameOf(s.employeeId)}</strong></td>
                        <td>{s.start} – {s.end}</td>
                        <td style={{ textAlign: 'right' }}>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() =>
                              void guard(async () => {
                                await removeShift(s.id);
                                await shifts.reload();
                              })
                            }
                          >
                            Remover
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {tab === 'tasks' && (
        <div className="stack">
          {active.length === 0 && !employees.loading ? (
            <Empty
              title="Nenhum colaborador ativo"
              hint="Cadastre ou ative um colaborador na aba Colaboradores para atribuir tarefas."
            />
          ) : (
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault();
                if (!title.trim() || !selectedAssignee) return;
                void guard(async () => {
                  await addTask({ title: title.trim(), employeeId: selectedAssignee });
                  setTitle('');
                  await tasks.reload();
                });
              }}
            >
              <label className="field" style={{ flex: 2 }}>
                <span>Tarefa</span>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex.: repor copos no balcão"
                />
              </label>
              <label className="field">
                <span>Responsável</span>
                <select
                  value={selectedAssignee}
                  onChange={(e) => setAssignee(e.target.value)}
                  disabled={active.length === 0}
                >
                  {active.map((x) => (
                    <option key={x.id} value={x.id}>{x.name}</option>
                  ))}
                </select>
              </label>
              <Button type="submit" disabled={!title.trim() || !selectedAssignee}>Atribuir</Button>
            </form>
          )}

          {(tasks.data ?? []).length === 0 ? (
            <Empty title="Sem tarefas" hint="Atribua a primeira tarefa operacional." />
          ) : (
            <div>
              {(tasks.data ?? []).map((t) => (
                <label key={t.id} className={`task ${t.done ? 'done-t' : ''}`}>
                  <input
                    type="checkbox"
                    checked={t.done}
                    onChange={() =>
                      void guard(async () => {
                        await toggleTask(t.id);
                        await tasks.reload();
                      })
                    }
                  />
                  <span style={{ flex: 1 }}>{t.title}</span>
                  <Badge>{nameOf(t.employeeId)}</Badge>
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {access && (
        <AccessModal
          employee={access}
          onClose={() => setAccess(null)}
          onSaved={() => void employees.reload()}
        />
      )}
    </>
  );
}