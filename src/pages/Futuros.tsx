import { useState } from 'react';
import { useData } from '../context/DataContext';
import { EntryRow, Empty } from '../components/Rows';
import { futures } from '../lib/calc';
import { brl, monthShort } from '../lib/format';
import type { Installment } from '../types';

export function Futuros() {
  const { cards, people, expenses } = useData();
  const [fCard, setFCard] = useState('');
  const [fPerson, setFPerson] = useState('');

  let list = futures(expenses, cards);
  if (fCard) list = list.filter(i => i.expense.cardId === fCard);
  if (fPerson) list = list.filter(i => (fPerson === 'eu' ? !i.expense.personId : i.expense.personId === fPerson));
  const groups: Record<string, Installment[]> = {};
  list.forEach(i => (groups[i.invoice] ??= []).push(i));
  const keys = Object.keys(groups).sort();

  return (
    <>
      <header className="top"><div><h1>Futuros</h1><p>Parcelas dos próximos meses</p></div></header>
      <div className="filters">
        <select value={fCard} onChange={e => setFCard(e.target.value)}>
          <option value="">Todos os cartões</option>
          {cards.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={fPerson} onChange={e => setFPerson(e.target.value)}>
          <option value="">Todas as pessoas</option><option value="eu">Eu</option>
          {people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </div>
      {keys.length ? <div className="timeline">{keys.map(k => (
        <div className="tl-month" key={k}>
          <div className="tl-head"><b>{monthShort(k)}</b><span className="money">{brl(groups[k].reduce((s, i) => s + i.amount, 0))}</span></div>
          <div className="list">{groups[k].map(i => <EntryRow key={i.expense.id + i.n} i={i} showCard />)}</div>
        </div>
      ))}</div> : <Empty icon="📅">Nenhuma parcela futura</Empty>}
    </>
  );
}
