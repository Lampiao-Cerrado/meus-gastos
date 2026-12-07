/* Folha do botão central: novo gasto (ou edição). */
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { Icon } from '../components/Icon';
import { SheetHead } from '../components/SheetHead';
import { invoiceKeyFor } from '../lib/calc';
import { today } from '../lib/dates';
import { brl, monthShort, solid } from '../lib/format';
import { addPerson, saveExpense } from '../services/db';
import type { Expense } from '../types';
import { NovoCartaoSheet } from './NovoCartaoSheet';

export interface Draft {
  id?: string; cents: number; desc: string; cardId: string | null; other: boolean;
  personId: string | null; installments: number; date: string;
}

const FIXO = 'fixo';

export function GastoSheet({ existing, draft }: { existing?: Expense; draft?: Draft }) {
  const { uid, cards, people, profile } = useData();
  const { closeSheet, swapSheet, toast } = useUI();
  const navigate = useNavigate();
  const valRef = useRef<HTMLInputElement>(null);

  const [f, setF] = useState<Draft>(() => draft ?? (existing
    ? { id: existing.id, cents: Math.round(existing.total * 100), desc: existing.desc, cardId: existing.fixed ? FIXO : existing.cardId,
        other: !!existing.personId, personId: existing.personId, installments: existing.installments, date: existing.date }
    : { cents: 0, desc: '', cardId: cards[0]?.id ?? null, other: false, personId: null, installments: 1, date: today() }));
  const [newPerson, setNewPerson] = useState<string | null>(null);
  const set = (p: Partial<Draft>) => setF(prev => ({ ...prev, ...p }));

  useEffect(() => {
    if (existing || draft) return;
    const t = setTimeout(() => valRef.current?.focus(), 320);
    return () => clearTimeout(t);
  }, [existing, draft]);

  const fixo = f.cardId === FIXO;
  const card = cards.find(c => c.id === f.cardId);
  const hint = fixo ? 'Gasto fixo: entra todo mês no orçamento'
    : card ? `Entra na fatura ${card.name} de ${monthShort(invoiceKeyFor(f.date, card.dueDay))}` : 'Cadastre um cartão para continuar';

  const q = f.desc.trim().toLowerCase();
  const sugs = profile.descriptions.filter(d => !q || (d.toLowerCase().includes(q) && d.toLowerCase() !== q)).slice(0, 10);

  const save = () => {
    const err = !f.cents ? 'Informe o valor' : !f.desc.trim() ? 'Informe a descrição' : !f.cardId ? 'Escolha o pagamento'
      : !fixo && f.other && !f.personId ? 'Escolha a pessoa' : null;
    if (err) return toast(err);
    saveExpense(uid, {
      desc: f.desc.trim(), total: f.cents / 100, fixed: fixo, cardId: fixo ? null : f.cardId,
      personId: !fixo && f.other ? f.personId : null, installments: fixo ? 1 : f.installments, date: f.date,
    }, f.id, profile.descriptions);
    closeSheet();
    toast(f.id ? 'Gasto atualizado ✓' : fixo ? 'Fixo salvo ✓' : 'Gasto salvo ✓');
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
            {!sugs.length && q && <span className="hint" style={{ margin: 0 }}>"{f.desc}" será salva para as próximas vezes</span>}
          </div>
        </div>

        <div className="field"><label>Pagamento</label>
          <div className="chips scroll">
            {cards.map(c => (
              <button key={c.id} className={`chip ${c.id === f.cardId ? 'on' : ''}`} onClick={() => set({ cardId: c.id })}>
                <i className="cdot" style={{ background: solid(c.color), width: 10, height: 10 }} />{c.name}
              </button>
            ))}
            <button className={`chip ${fixo ? 'on' : ''}`} onClick={() => set({ cardId: FIXO })}>📌 Fixo</button>
            <button className="chip add" onClick={() => swapSheet(
              <NovoCartaoSheet onCreated={id => setTimeout(() => swapSheet(<GastoSheet draft={{ ...f, cardId: id }} />, { tall: true }), 0)} />, { tall: true })}>+ Novo</button>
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
            <div className="chips scroll">
              {Array.from({ length: 12 }, (_, i) => i + 1).map(n => (
                <button key={n} className={`chip ${n === f.installments ? 'on' : ''}`} onClick={() => set({ installments: n })}>
                  {n === 1 ? 'À vista' : `${n}x`} {n > 1 && f.cents > 0 && <small style={{ opacity: .7, fontWeight: 500 }}>{brl(f.cents / n / 100)}</small>}
                </button>
              ))}
            </div>
          </div>
        </>}

        <div className="field"><label>Data</label>
          <input className="input" type="date" value={f.date} onChange={e => set({ date: e.target.value || today() })} /></div>
      </div>
      <div className="sheet-foot"><button className="btn" onClick={save}><Icon name="check" /> Salvar</button></div>
    </>
  );
}
