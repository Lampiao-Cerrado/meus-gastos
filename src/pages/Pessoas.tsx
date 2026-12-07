import { useState, type FormEvent } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { Icon } from '../components/Icon';
import { Empty } from '../components/Rows';
import { personInfo, receivable } from '../lib/calc';
import { brl, dateBR, solid } from '../lib/format';
import { addPerson, setItems, setPersonPaid } from '../services/db';
import { AskSheet } from '../sheets/AskSheet';
import { ExpenseDetail } from '../sheets/ExpenseDetail';
import type { Expense, Person } from '../types';

export function Pessoas() {
  const { uid, people, expenses } = useData();
  const { openSheet, toast } = useUI();
  const list = people.map(p => ({ p, ...personInfo(p.id, expenses) })).sort((a, b) => b.pending - a.pending);

  return (
    <>
      <header className="top"><div><h1>Pessoas</h1><p>Quem está devendo para você</p></div>
        <button className="icon-btn" aria-label="Nova pessoa" onClick={() => openSheet(
          <AskSheet title="Nova pessoa" placeholder="Nome" onOk={n => { addPerson(uid, n); toast('Pessoa cadastrada'); }} />)}>
          <Icon name="plus" /></button></header>

      <section className="hero" style={{ background: 'linear-gradient(135deg,#10B981,#047857)', boxShadow: '0 18px 40px rgba(16,185,129,.28)' }}>
        <small>Total a receber</small><div className="big money" style={{ marginBottom: 4 }}>{brl(receivable(people, expenses))}</div>
        <small>{list.filter(x => x.pending > 0).length} pessoa(s) com valores pendentes</small>
      </section>

      <div className="section-head"><h2>Lista</h2></div>
      {list.length ? <div className="list">{list.map(({ p, pending, exps }) => (
        <Link key={p.id} className="row" to={`/pessoas/${p.id}`}>
          <div className="av" style={pending ? undefined : { background: 'var(--green-soft)', color: 'var(--green)' }}>{p.name[0]?.toUpperCase()}</div>
          <div className="grow"><div className="title">{p.name}</div><div className="sub">{exps.length} compra(s)</div></div>
          <div className="amount money">{pending ? brl(pending) : <span className="tag green">Quitado ✓</span>}</div>
        </Link>
      ))}</div> : <Empty icon="👥">Nenhuma pessoa cadastrada</Empty>}
    </>
  );
}

function share(p: Person, exps: Expense[], pending: number) {
  const lines = exps.filter(e => !e.paid).map(e => {
    const items = e.items.length ? '\n' + e.items.map(i => `   • ${i.name}${i.value != null ? ' ' + brl(i.value) : ''}`).join('\n') : '';
    return `▪️ ${dateBR(e.date)} - ${e.desc}: ${brl(e.total)}${items}`;
  });
  const msg = `Olá, ${p.name}! Segue o resumo das compras:\n\n${lines.join('\n') || 'Nenhuma pendência 🙂'}\n\n*Total pendente: ${brl(pending)}*`;
  window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
}

function Purchase({ e }: { e: Expense }) {
  const { uid, cards } = useData();
  const { openSheet } = useUI();
  const [open, setOpen] = useState(false);
  const [n, setN] = useState(''); const [v, setV] = useState('');
  const c = cards.find(x => x.id === e.cardId);

  const add = (ev: FormEvent) => {
    ev.preventDefault();
    if (!n.trim()) return;
    const value = parseFloat(v.replace(',', '.'));
    setItems(uid, e.id, [...e.items, { name: n.trim(), value: isNaN(value) ? null : value }]);
    setN(''); setV('');
  };

  return (
    <>
      <button className="row" onClick={() => setOpen(o => !o)}>
        <div className="av">{e.desc[0]?.toUpperCase()}</div>
        <div className="grow"><div className="title">{e.desc}</div>
          <div className="sub">
            {c && <span><i className="cdot" style={{ background: solid(c.color) }} /> {c.name}</span>}
            <span>· {dateBR(e.date)}</span>
            {e.installments > 1 && <span>· {e.installments}x</span>}
            {e.items.length > 0 && <span>· {e.items.length} item(ns)</span>}
          </div></div>
        <div className="amount money">{brl(e.total)}{e.paid && <small style={{ color: 'var(--green)' }}>Pago ✓</small>}</div>
      </button>
      {open && <div className="items">
        {e.items.length ? e.items.map((it, i) => (
          <div className="it" key={i}><span>{it.name}</span><span>{it.value != null && brl(it.value)}
            <button style={{ color: 'var(--muted)', marginLeft: 6 }} onClick={() => setItems(uid, e.id, e.items.filter((_, j) => j !== i))}>✕</button></span></div>
        )) : <p className="muted" style={{ fontSize: 13, padding: '6px 0' }}>Sem itens detalhados.</p>}
        <form onSubmit={add}>
          <input placeholder="Item (ex.: Queijo)" value={n} onChange={x => setN(x.target.value)} />
          <input className="v" inputMode="decimal" placeholder="R$" value={v} onChange={x => setV(x.target.value)} />
          <button>+</button>
        </form>
        <button className="link" style={{ marginTop: 10, fontSize: 13 }} onClick={() => openSheet(<ExpenseDetail id={e.id} />)}>
          <Icon name="edit" /> Editar compra</button>
      </div>}
    </>
  );
}

export function PessoaDetalhe() {
  const { id = '' } = useParams();
  const { uid, people, expenses } = useData();
  const { toast } = useUI();
  const p = people.find(x => x.id === id);
  if (!p) return <Navigate to="/pessoas" replace />;
  const { exps, pending } = personInfo(id, expenses);

  return (
    <>
      <header className="top"><div className="back"><Link className="icon-btn" to="/pessoas"><Icon name="back" /></Link>
        <div><h1 style={{ fontSize: 22 }}>{p.name}</h1><p>{exps.length} compra(s)</p></div></div></header>

      <section className="hero" style={pending ? undefined : { background: 'linear-gradient(135deg,#10B981,#047857)' }}>
        <small>Saldo pendente</small><div className="big money" style={{ marginBottom: 4 }}>{brl(pending)}</div>
        <small>{pending ? 'Toque numa compra para ver ou detalhar os itens' : 'Tudo quitado ✓'}</small>
      </section>

      <div className="btn-row">
        <button className="btn wa" onClick={() => share(p, exps, pending)}><Icon name="whats" /> WhatsApp</button>
        {pending > 0
          ? <button className="btn green" onClick={() => { setPersonPaid(uid, expenses, id, true); toast('Tudo marcado como pago ✓'); }}><Icon name="check" /> Marcar tudo pago</button>
          : exps.length > 0 && <button className="btn ghost" onClick={() => setPersonPaid(uid, expenses, id, false)}>Desmarcar pago</button>}
      </div>

      <div className="section-head" style={{ marginTop: 8 }}><h2>Compras</h2></div>
      {exps.length ? <div className="list">{exps.map(e => <Purchase key={e.id} e={e} />)}</div>
        : <Empty icon="🛒">Nenhuma compra ainda.<br />Use o botão + e escolha "Outra pessoa".</Empty>}
    </>
  );
}
