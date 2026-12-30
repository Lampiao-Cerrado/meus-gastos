/* Cadastro de cartão. Com `existing`, vira a configuração do cartão: editar nome, cor, vencimento e excluir. */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { Icon } from '../components/Icon';
import { SheetHead } from '../components/SheetHead';
import { DIAS_FECHAMENTO } from '../lib/calc';
import { COLORS, grad } from '../lib/format';
import { addCard, deleteCard, updateCard } from '../services/db';
import type { Card, CardColor } from '../types';

export function NovoCartaoSheet({ existing, onCreated }: { existing?: Card; onCreated?: (id: string) => void }) {
  const { uid, expenses } = useData();
  const { closeSheet, toast } = useUI();
  const navigate = useNavigate();
  const [name, setName] = useState(existing?.name ?? '');
  const [color, setColor] = useState<CardColor>(existing?.color ?? 'roxo');
  const [due, setDue] = useState(existing ? String(existing.dueDay) : '');
  const [err, setErr] = useState('');

  const save = () => {
    const d = parseInt(due, 10);
    if (!name.trim()) return setErr('Informe o nome do cartão');
    if (!(d >= 1 && d <= 31)) return setErr('Dia do vencimento entre 1 e 31');
    const data = { name: name.trim(), color, dueDay: d };
    if (existing) {
      updateCard(uid, existing.id, data);
      closeSheet(); toast('Cartão atualizado ✓');
    } else {
      const id = addCard(uid, data);
      closeSheet(); toast('Cartão cadastrado');
      onCreated?.(id);
    }
  };

  const remove = () => {
    if (!existing) return;
    const n = expenses.filter(e => e.cardId === existing.id).length;
    const msg = n
      ? `Excluir o cartão ${existing.name}?\n\n${n} gasto(s) feitos nele também serão apagados, inclusive parcelas futuras. Não dá para desfazer.`
      : `Excluir o cartão ${existing.name}?`;
    if (!confirm(msg)) return;
    deleteCard(uid, existing.id, expenses);
    closeSheet(); toast('Cartão excluído');
    navigate('/cartoes');
  };

  return (
    <>
      <SheetHead title={existing ? 'Configurar cartão' : 'Novo cartão'} />
      <div className="sheet-body">
        <div className="cc wide" style={{ background: grad(color), height: 130, marginBottom: 18 }}>
          <div className="cc-top"><span>{name || 'Nome do cartão'}</span><span className="chip-glass">vence dia {due || '--'}</span></div>
          {existing ? <div><small>Prévia</small></div> : <div><small>Fatura atual</small><div className="val">R$ 0,00</div></div>}
        </div>
        <div className="field"><label>Nome</label>
          <input className="input" placeholder="Ex.: Nubank" value={name} onChange={e => { setName(e.target.value); setErr(''); }} /></div>
        <div className="field"><label>Cor</label>
          <div className="swatches">
            {(Object.keys(COLORS) as CardColor[]).map(c => (
              <button key={c} className={`sw ${c === color ? 'on' : ''}`} style={{ background: grad(c) }} onClick={() => setColor(c)} aria-label={c} />
            ))}
          </div></div>
        <div className="field"><label>Dia do vencimento</label>
          <input className="input" type="number" inputMode="numeric" min={1} max={31} placeholder="Ex.: 15"
            value={due} onChange={e => { setDue(e.target.value); setErr(''); }} />
          {existing && <p className="hint" style={{ textAlign: 'left', marginTop: 6 }}>Ao mudar o vencimento, as faturas são recalculadas.</p>}
          <p className="hint" style={{ textAlign: 'left', marginTop: 6 }}>O fechamento é automático: {DIAS_FECHAMENTO} dias antes do vencimento.</p>
        </div>
        {err && <p className="err">{err}</p>}
        {existing && <button className="btn danger" style={{ marginTop: 8 }} onClick={remove}><Icon name="trash" /> Excluir cartão</button>}
      </div>
      <div className="sheet-foot"><button className="btn" onClick={save}>{existing ? 'Salvar alterações' : 'Salvar cartão'}</button></div>
    </>
  );
}
