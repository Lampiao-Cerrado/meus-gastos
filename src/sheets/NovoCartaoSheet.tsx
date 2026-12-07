import { useState } from 'react';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { SheetHead } from '../components/SheetHead';
import { COLORS, grad } from '../lib/format';
import { addCard } from '../services/db';
import type { CardColor } from '../types';

export function NovoCartaoSheet({ onCreated }: { onCreated?: (id: string) => void }) {
  const { uid } = useData();
  const { closeSheet, toast } = useUI();
  const [name, setName] = useState('');
  const [color, setColor] = useState<CardColor>('roxo');
  const [due, setDue] = useState('');
  const [err, setErr] = useState('');

  const save = () => {
    const d = parseInt(due, 10);
    if (!name.trim()) return setErr('Informe o nome do cartão');
    if (!(d >= 1 && d <= 31)) return setErr('Dia do vencimento entre 1 e 31');
    const id = addCard(uid, { name: name.trim(), color, dueDay: d });
    closeSheet(); toast('Cartão cadastrado');
    onCreated?.(id);
  };

  return (
    <>
      <SheetHead title="Novo cartão" />
      <div className="sheet-body">
        <div className="cc wide" style={{ background: grad(color), height: 130, marginBottom: 18 }}>
          <div className="cc-top"><span>{name || 'Nome do cartão'}</span><span className="chip-glass">vence dia {due || '--'}</span></div>
          <div><small>Fatura atual</small><div className="val">R$ 0,00</div></div>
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
            value={due} onChange={e => { setDue(e.target.value); setErr(''); }} /></div>
        {err && <p className="err">{err}</p>}
      </div>
      <div className="sheet-foot"><button className="btn" onClick={save}>Salvar cartão</button></div>
    </>
  );
}
