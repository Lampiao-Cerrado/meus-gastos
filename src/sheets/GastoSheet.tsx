/* Folha do botão central: novo gasto (ou edição). */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { Icon } from '../components/Icon';
import { SheetHead } from '../components/SheetHead';
import { installmentValue, invoiceKeyFor, invoiceOptions, isOngoing, startOf } from '../lib/calc';
import { addMonths, today } from '../lib/dates';
import { brl, monthShort, solid } from '../lib/format';
import { addPerson, saveExpense } from '../services/db';
import type { Expense } from '../types';
import { NovoCartaoSheet } from './NovoCartaoSheet';

export interface Draft {
  id?: string; cents: number; desc: string; cardId: string | null; other: boolean;
  personId: string | null; installments: number; date: string;
  /** compra já em andamento: `cents` passa a ser o valor DA PARCELA */
  ongoing: boolean;
  /** parcela que cai na fatura atual (ex.: 8 de 12) */
  startAt: number;
  /** fatura escolhida quando a data cai na margem do fechamento */
  invoice?: string | null;
}

const FIXO = 'fixo';

/** Campo numérico com − e + (usado em "parcela atual" e "total de parcelas"). */
function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (n: number) => void }) {
  const set = (n: number) => onChange(Math.min(max, Math.max(min, n || min)));
  const b = { width: 40, height: 40, borderRadius: 12, background: 'var(--primary-soft)', color: 'var(--primary)', fontSize: 20, fontWeight: 800 } as const;
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <small className="muted" style={{ fontSize: 12, fontWeight: 600 }}>{label}</small>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, background: 'var(--surface)', borderRadius: 16, padding: 6, boxShadow: 'var(--shadow)' }}>
        <button style={b} onClick={() => set(value - 1)} aria-label={`Diminuir ${label}`}>−</button>
        <input inputMode="numeric" value={value} onChange={e => set(parseInt(e.target.value.replace(/\D/g, ''), 10))}
          style={{ flex: 1, minWidth: 0, textAlign: 'center', border: 0, outline: 0, fontSize: 20, fontWeight: 800, background: 'transparent' }} />
        <button style={b} onClick={() => set(value + 1)} aria-label={`Aumentar ${label}`}>+</button>
      </div>
    </div>
  );
}

export function GastoSheet({ existing, draft }: { existing?: Expense; draft?: Draft }) {
  const { uid, cards, people, profile } = useData();
  const { closeSheet, swapSheet, toast } = useUI();
  const navigate = useNavigate();
  const valRef = useRef<HTMLInputElement>(null);

  const [f, setF] = useState<Draft>(() => {
    if (draft) return draft;
    if (existing) {
      const ongoing = isOngoing(existing);
      return {
        id: existing.id, cents: Math.round((ongoing ? installmentValue(existing) : existing.total) * 100), desc: existing.desc,
        cardId: existing.fixed ? FIXO : existing.cardId, other: !!existing.personId, personId: existing.personId,
        installments: existing.installments, date: existing.date, ongoing, startAt: startOf(existing), invoice: existing.invoice,
      };
    }
    return { cents: 0, desc: '', cardId: cards[0]?.id ?? null, other: false, personId: null, installments: 1, date: today(), ongoing: false, startAt: 2 };
  });
  const [newPerson, setNewPerson] = useState<string | null>(null);
  const set = (p: Partial<Draft>) => setF(prev => ({ ...prev, ...p }));

  useEffect(() => {
    if (existing || draft) return;
    const t = setTimeout(() => valRef.current?.focus(), 320);
    return () => clearTimeout(t);
  }, [existing, draft]);

  const fixo = f.cardId === FIXO;
  const ongoing = !fixo && f.ongoing;
  const card = cards.find(c => c.id === f.cardId);
  const options = card ? invoiceOptions(f.date, card.dueDay, ongoing) : null;
  const chosen = options && f.invoice && options.includes(f.invoice) ? f.invoice : null;
  const firstInv = card ? chosen ?? invoiceKeyFor(f.date, card.dueDay) : null;
  const restantes = f.installments - f.startAt + 1;

  const hint = fixo ? 'Gasto fixo: entra todo mês no orçamento'
    : !card ? 'Cadastre um cartão para continuar'
    : options && !chosen ? 'Data perto do fechamento: escolha a fatura abaixo'
    : ongoing ? `Valor de cada parcela · ${f.startAt}/${f.installments} entra na fatura ${card.name} de ${monthShort(firstInv!)}`
    : `Entra na fatura ${card.name} de ${monthShort(firstInv!)}`;

  const q = f.desc.trim().toLowerCase();
  const sugs = profile.descriptions.filter(d => !q || (d.toLowerCase().includes(q) && d.toLowerCase() !== q)).slice(0, 10);

  const setMode = (on: boolean) => set(on
    ? { ongoing: true, installments: Math.max(f.installments, 2), startAt: Math.min(Math.max(f.startAt, 2), Math.max(f.installments, 2)) }
    : { ongoing: false, startAt: 1 });

  const save = () => {
    const err = !f.cents ? 'Informe o valor' : !f.desc.trim() ? 'Informe a descrição' : !f.cardId ? 'Escolha o pagamento'
      : !fixo && f.other && !f.personId ? 'Escolha a pessoa'
      : options && !chosen ? 'Escolha em qual fatura entra'
      : ongoing && (f.installments < 2 || f.startAt < 1 || f.startAt > f.installments) ? 'Confira as parcelas' : null;
    if (err) return toast(err);
    saveExpense(uid, {
      desc: f.desc.trim(),
      total: ongoing ? (f.cents * f.installments) / 100 : f.cents / 100,
      fixed: fixo, cardId: fixo ? null : f.cardId,
      personId: !fixo && f.other ? f.personId : null,
      installments: fixo ? 1 : f.installments,
      startAt: ongoing ? f.startAt : 1,
      date: f.date,
      invoice: chosen,
    }, f.id, profile.descriptions);
    closeSheet();
    toast(f.id ? 'Gasto atualizado ✓' : fixo ? 'Fixo salvo ✓' : ongoing ? `${restantes} parcelas lançadas ✓` : 'Gasto salvo ✓');
    navigate('/');
  };

  const confirmPerson = () => {
    if (!newPerson?.trim()) return;
    set({ personId: addPerson(uid, newPerson) });
    setNewPerson(null);
  };

  return (
    <>
      <SheetHead title={existing || f.id ? 'Editar gasto' : 'Novo gasto'} />
      <div className="sheet-body">
        <div className="field">
          <input ref={valRef} className="input value-input money" inputMode="numeric" autoComplete="off" value={brl(f.cents / 100)}
            onChange={e => set({ cents: parseInt(e.target.value.replace(/\D/g, '') || '0', 10) % 1e10 })} />
          <p className="hint">{hint}</p>
        </div>

        <div className="field"><label>Descrição</label>
          <input className="input" placeholder="O que foi comprado?" autoComplete="off" value={f.desc} onChange={e => set({ desc: e.target.value })} />
          <div className="chips scroll" style={{ marginTop: 10 }}>
            {sugs.map(d => <button key={d} className="chip" onClick={() => set({ desc: d })}>{d}</button>)}
            {!sugs.length && q && !profile.descriptions.some(d => d.toLowerCase() === q) && <span className="hint" style={{ margin: 0 }}>"{f.desc}" será salva para as próximas vezes</span>}
          </div>
        </div>

        <div className="field"><label>Pagamento</label>
          <div className="chips scroll">
            {cards.map(c => (
              <button key={c.id} className={`chip ${c.id === f.cardId ? 'on' : ''}`} onClick={() => set({ cardId: c.id, invoice: null })}>
                <i className="cdot" style={{ background: solid(c.color), width: 10, height: 10 }} />{c.name}
              </button>
            ))}
            <button className={`chip ${fixo ? 'on' : ''}`} onClick={() => set({ cardId: FIXO })}>📌 Fixo</button>
            <button className="chip add" onClick={() => swapSheet(
              <NovoCartaoSheet onCreated={id => setTimeout(() => swapSheet(<GastoSheet draft={{ ...f, cardId: id, invoice: null }} />, { tall: true }), 0)} />, { tall: true })}>+ Novo</button>
          </div>
        </div>

        {!fixo && <>
          <div className="field"><label>De quem é?</label>
            <div className="seg">
              <button className={!f.other ? 'on' : ''} onClick={() => set({ other: false, personId: null })}>🙋 Minha</button>
              <button className={f.other ? 'on' : ''} onClick={() => set({ other: true })}>👤 Outra pessoa</button>
            </div>
            {f.other && <div className="chips" style={{ marginTop: 10 }}>
              {people.map(p => <button key={p.id} className={`chip ${p.id === f.personId ? 'on' : ''}`} onClick={() => set({ personId: p.id })}>{p.name}</button>)}
              {newPerson === null
                ? <button className="chip add" onClick={() => setNewPerson('')}>+ Nova pessoa</button>
                : <span className="chip" style={{ padding: '4px 4px 4px 12px' }}>
                    <input autoFocus value={newPerson} placeholder="Nome" onChange={e => setNewPerson(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && confirmPerson()} style={{ border: 0, outline: 0, width: 110, background: 'transparent' }} />
                    <button className="tag" onClick={confirmPerson}>OK</button>
                  </span>}
            </div>}
          </div>

          <div className="field"><label>Parcelas</label>
            <div className="seg" style={{ marginBottom: 12 }}>
              <button className={!ongoing ? 'on' : ''} onClick={() => setMode(false)}>🛍️ Compra nova</button>
              <button className={ongoing ? 'on' : ''} onClick={() => setMode(true)}>⏳ Já em andamento</button>
            </div>

            {!ongoing ? (
              <div className="chips scroll">
                {Array.from({ length: 12 }, (_, i) => i + 1).map(n => (
                  <button key={n} className={`chip ${n === f.installments ? 'on' : ''}`} onClick={() => set({ installments: n })}>
                    {n === 1 ? 'À vista' : `${n}x`} {n > 1 && f.cents > 0 && <small style={{ opacity: .7, fontWeight: 500 }}>{brl(f.cents / n / 100)}</small>}
                  </button>
                ))}
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end' }}>
                  <Stepper label="Parcela deste mês" value={f.startAt} min={1} max={f.installments}
                    onChange={n => set({ startAt: n })} />
                  <b style={{ paddingBottom: 14, color: 'var(--muted)' }}>de</b>
                  <Stepper label="Total de parcelas" value={f.installments} min={2} max={72}
                    onChange={n => set({ installments: n, startAt: Math.min(f.startAt, n) })} />
                </div>
                {card && <div className="list" style={{ marginTop: 12, padding: '12px 14px', fontSize: 13.5, lineHeight: 1.6 }}>
                  Faltam <b>{restantes} parcela{restantes > 1 ? 's' : ''}</b>{f.cents > 0 && <> de <b>{brl(f.cents / 100)}</b> = <b>{brl((f.cents * restantes) / 100)}</b></>}
                  <br />
                  <span className="muted">
                    {f.startAt}/{f.installments} em {monthShort(firstInv!)}
                    {restantes > 1 && <> · {f.startAt + 1}/{f.installments} em {monthShort(addMonths(firstInv!, 1))}</>}
                    {restantes > 2 && <> · … · {f.installments}/{f.installments} em {monthShort(addMonths(firstInv!, restantes - 1))}</>}
                  </span>
                </div>}
              </>
            )}
          </div>
        </>}

        <div className="field"><label>Data</label>
          <input className="input" type="date" value={f.date} onChange={e => set({ date: e.target.value || today(), invoice: null })} />
          {ongoing && <p className="hint" style={{ textAlign: 'left', marginTop: 6 }}>Use a data de hoje: a parcela {f.startAt} entra na fatura escolhida para esta data.</p>}
        </div>

        {options && <div className="field">
          <label>{ongoing ? `A parcela ${f.startAt} entra em qual fatura?` : 'A compra vai para qual fatura?'}</label>
          <div className="seg">
            {options.map(k => <button key={k} className={chosen === k ? 'on' : ''} onClick={() => set({ invoice: k })}>{monthShort(k)}</button>)}
          </div>
        </div>}
      </div>
      <div className="sheet-foot"><button className="btn" onClick={save}><Icon name="check" /> Salvar</button></div>
    </>
  );
}
