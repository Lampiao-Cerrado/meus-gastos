import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, Navigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { CreditCard } from '../components/CreditCard';
import { Icon } from '../components/Icon';
import { Empty, EntryRow } from '../components/Rows';
import { closingDateOf, currentInvoiceKey, dueDateOf, installmentsOf, invoice, stepMonth } from '../lib/calc';
import { brl, dateBR, grad, monthLong, monthShort } from '../lib/format';
import { deleteCardExpenses, toggleInvoicePaid } from '../services/db';
import { NovoCartaoSheet } from '../sheets/NovoCartaoSheet';

export function Cartoes() {
  const { uid, cards, expenses } = useData();
  const { openSheet, toast } = useUI();
  const navigate = useNavigate();
  const add = () => openSheet(<NovoCartaoSheet />, { tall: true });
  const noCartao = expenses.filter(e => e.cardId);
  const apagarTudo = () => {
    if (!confirm(`Apagar TODOS os ${noCartao.length} lançamento(s) de TODOS os cartões?\n\nInclui os seus, os de outras pessoas e as parcelas de todos os meses. Os cartões, as pessoas e os fixos continuam. Não dá para desfazer.`)) return;
    deleteCardExpenses(uid, noCartao, cards);
    toast('Lançamentos apagados');
  };
  return (
    <>
      <header className="top"><div><h1>Cartões</h1><p>{cards.length} cadastrado(s)</p></div>
        <button className="icon-btn" onClick={add} aria-label="Novo cartão"><Icon name="plus" /></button></header>
      {cards.map(c => <div key={c.id} style={{ marginBottom: 14 }}><CreditCard card={c} wide onClick={() => navigate(`/cartoes/${c.id}`)} /></div>)}
      <button className="cc-add" onClick={add} style={{ width: '100%', height: 84 }}>+ Cadastrar novo cartão</button>
      {noCartao.length > 0 && <button className="btn danger" style={{ marginTop: 16 }} onClick={apagarTudo}><Icon name="trash" /> Apagar lançamentos de todos os cartões</button>}
    </>
  );
}

type Filter = 'todos' | 'meus' | 'terceiros';

export function CartaoDetalhe() {
  const { id = '' } = useParams();
  const { uid, cards, expenses } = useData();
  const { openSheet, toast } = useUI();
  const card = cards.find(c => c.id === id);
  const location = useLocation();
  const [k, setK] = useState<string>(location.state?.month ?? '');   // vazio = fatura atual
  const [filter, setFilter] = useState<Filter>('todos');
  const lastDue = useRef(card?.dueDay);
  useEffect(() => {   // mudou o vencimento: volta para a fatura atual
    if (lastDue.current !== undefined && lastDue.current !== card?.dueDay) setK('');
    lastDue.current = card?.dueDay;
  }, [card?.dueDay]);
  if (!card) return <Navigate to="/cartoes" replace />;

  const key = k || currentInvoiceKey(card);
  const inv = invoice(card, key, expenses, cards);
  const entries = inv.entries.filter(i => filter === 'todos' || (filter === 'meus' ? !i.expense.personId : !!i.expense.personId));
  const isCurrent = key === currentInvoiceKey(card);
  const withData = expenses.filter(e => e.cardId === card.id).flatMap(e => installmentsOf(e, cards).map(i => i.invoice));
  const prev = stepMonth(withData, key, -1, currentInvoiceKey(card));
  const next = stepMonth(withData, key, 1, currentInvoiceKey(card))!;
  const pay = () => { toggleInvoicePaid(uid, card, key); toast(inv.paidAt ? 'Marcação removida' : 'Fatura marcada como paga ✓'); };

  const doCartao = expenses.filter(e => e.cardId === card.id);
  const apagar = () => {
    if (!confirm(`Apagar os ${doCartao.length} lançamento(s) do cartão ${card.name}?\n\nInclui os seus, os de outras pessoas e as parcelas de TODOS os meses, não só deste. O cartão continua cadastrado. Não dá para desfazer.`)) return;
    deleteCardExpenses(uid, doCartao, [card]);
    toast('Lançamentos apagados');
  };

  return (
    <>
      <header className="top"><div className="back"><Link className="icon-btn" to="/cartoes"><Icon name="back" /></Link>
        <div><h1 style={{ fontSize: 22 }}>{card.name}</h1><p>Vence todo dia {card.dueDay}</p></div></div>
        <button className="icon-btn" aria-label="Configurar cartão" onClick={() => openSheet(<NovoCartaoSheet existing={card} />, { tall: true })}>
          <Icon name="gear" /></button></header>

      <div className="hero" style={{ background: grad(card.color), boxShadow: '0 18px 40px rgba(18,19,26,.22)' }}>
        <small>Fatura de {monthLong(key)} {isCurrent && '· atual'}</small>
        <div className="big money">{brl(inv.total)}</div>
        <small>Fecha {dateBR(closingDateOf(card.dueDay, key)).slice(0, 5)} · Vence {dueDateOf(card, key)}</small>
      </div>

      <div className="month-nav">
        <button disabled={!prev} style={{ opacity: prev ? 1 : .25 }} onClick={() => prev && setK(prev)} aria-label="Mês anterior"><Icon name="back" /></button>
        <b>{monthShort(key)}</b>
        <button onClick={() => setK(next)} aria-label="Próximo mês"><Icon name="next" /></button>
      </div>

      <div className="split">
        <div className="stat"><small>Meus gastos</small><b className="money">{brl(inv.mine)}</b></div>
        <div className="stat"><small>De terceiros</small><b className="money">{brl(inv.others)}</b></div>
      </div>

      <div className="seg">
        {(['todos', 'meus', 'terceiros'] as Filter[]).map(f => (
          <button key={f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>{f[0].toUpperCase() + f.slice(1)}</button>
        ))}
      </div>

      <div style={{ marginTop: 14 }}>
        {entries.length ? <div className="list">{entries.map(i => <EntryRow key={i.expense.id + i.n} i={i} />)}</div>
          : <Empty icon="🧾">Nada por aqui neste mês</Empty>}
      </div>

      {inv.paidAt
        ? <div className="paid-banner"><Icon name="check" /> Fatura marcada como paga em {dateBR(inv.paidAt)}<button onClick={pay}>Desmarcar</button></div>
        : inv.total > 0 && <div style={{ marginTop: 16 }}><button className="btn green" onClick={pay}><Icon name="check" /> Marcar fatura como paga</button></div>}

      {doCartao.length > 0 && <button className="btn danger" style={{ marginTop: 16 }} onClick={apagar}><Icon name="trash" /> Apagar todos os lançamentos do cartão</button>}
    </>
  );
}
