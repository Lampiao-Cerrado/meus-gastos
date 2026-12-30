import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { CreditCard } from '../components/CreditCard';
import { Icon } from '../components/Icon';
import { Empty, HistoryRow } from '../components/Rows';
import { SheetHead } from '../components/SheetHead';
import { allInstallments, budgetInfo, history, payMonth, receivableThisMonth, stepMonth } from '../lib/calc';
import { addMonths, thisMonth } from '../lib/dates';
import { brl, monthLong, monthShort } from '../lib/format';
import { setBudget, setMonthBudget } from '../services/db';
import { AskSheet } from '../sheets/AskSheet';
import { NovoCartaoSheet } from '../sheets/NovoCartaoSheet';

/** Com `month`, altera só aquele mês; sem ele, o orçamento padrão. */
export function BudgetAsk({ month }: { month?: string }) {
  const { uid, profile } = useData();
  const { toast } = useUI();
  const current = (month ? profile.budgets?.[month] : undefined) ?? profile.budget;
  return <AskSheet title={month ? `Orçamento de ${monthLong(month)}` : 'Orçamento padrão'} numeric placeholder="Ex.: 3000"
    initial={current ? String(current).replace('.', ',') : ''}
    onOk={v => {
      const value = parseFloat(v.replace(/\./g, '').replace(',', '.')) || 0;
      if (month) setMonthBudget(uid, month, value);
      if (!month || !profile.budget) setBudget(uid, value);   // o primeiro valor informado vira o padrão
      toast('Orçamento atualizado');
    }} />;
}

function FixedSheet() {
  const { expenses } = useData();
  const list = expenses.filter(e => e.fixed);
  return (
    <>
      <SheetHead title="Gastos fixos" />
      <div className="sheet-body">
        {list.length ? <div className="list">{list.map(e => <HistoryRow key={e.id} e={e} />)}</div>
          : <Empty icon="📌">Nenhum fixo. No + escolha o pagamento "Fixo".</Empty>}
        <p className="hint" style={{ marginTop: 14 }}>Entram todo mês no orçamento. Exclua para parar de contar.</p>
      </div>
    </>
  );
}

export function Inicio() {
  const { profile, cards, expenses } = useData();
  const { openSheet } = useUI();
  const navigate = useNavigate();
  const now = addMonths(payMonth(cards), -1);   // orçamento em uso
  const [picked, setBm] = useState('');   // vazio = orçamento em uso
  const bm = picked || now;
  const due = addMonths(bm, 1);   // mês em que as faturas deste orçamento vencem
  const b = budgetInfo(profile.budgets?.[bm] ?? profile.budget, expenses, cards, bm);
  // meses com alguma fatura ou gasto fixo
  const withData = [...allInstallments(expenses, cards).map(i => addMonths(i.invoice, -1)), ...expenses.filter(e => e.fixed).map(e => e.date.slice(0, 7))];
  const prev = stepMonth(withData, bm, -1, now);
  const next = stepMonth(withData, bm, 1, now)!;
  const hist = history(expenses, 8);
  const mes = monthLong(due).split(' ')[0].toLowerCase();
  const newCard = () => openSheet(<NovoCartaoSheet />, { tall: true });

  return (
    <>
      <header className="top">
        <div><h1>Meus Gastos</h1><p>{monthLong(thisMonth())}</p></div>
        <Link className="icon-btn" to="/perfil" aria-label="Perfil"><Icon name="gear" /></Link>
      </header>

      <div className="month-nav">
        <button disabled={!prev} style={{ opacity: prev ? 1 : .25 }} onClick={() => prev && setBm(prev)} aria-label="Mês anterior"><Icon name="back" /></button>
        <b>Orçamento {monthShort(bm)}</b>
        <button onClick={() => setBm(next)} aria-label="Próximo mês"><Icon name="next" /></button>
      </div>

      <section className="hero" onClick={() => openSheet(<BudgetAsk month={bm} />)}>
        <small>{b.budget ? `Restante · paga as contas de ${mes}` : 'Toque para definir seu orçamento'}</small>
        <div className="big money">{brl(b.left)}</div>
        <div className={`bar ${b.pct > 80 ? 'warn' : ''}`}><i style={{ width: `${b.pct}%` }} /></div>
        <div className="hero-row">
          <div><small>Orçamento</small><b className="money">{brl(b.budget)}</b></div>
          <div style={{ textAlign: 'center' }} onClick={ev => { ev.stopPropagation(); openSheet(<FixedSheet />); }}>
            <small>Fixos</small><b className="money">{brl(b.fixed)}</b></div>
          <div style={{ textAlign: 'right' }}><small>Meus gastos</small><b className="money">{brl(b.spent)}</b></div>
        </div>
      </section>

      <Link className="pill" to="/pessoas">
        <div className="dot"><Icon name="arrowIn" /></div>
        <div className="grow"><small>A receber em {mes}</small><b className="money">{brl(receivableThisMonth(expenses, cards, undefined, due))}</b></div>
        <Icon name="next" />
      </Link>

      <div className="section-head"><h2>Meus cartões</h2><button className="link" onClick={newCard}><Icon name="plus" /> Cadastrar</button></div>
      <div className="cards-row">
        {cards.map(c => <CreditCard key={c.id} card={c} month={due} onClick={() => navigate(`/cartoes/${c.id}`, { state: { month: due } })} />)}
        {(cards.length % 2 === 1 || !cards.length) && <button className="cc-add" onClick={newCard}>+ Cadastrar<br />cartão</button>}
      </div>

      <div className="section-head"><h2>Histórico</h2><span className="muted" style={{ fontSize: 13 }}>últimos adicionados</span></div>
      {hist.length ? <div className="list">{hist.map(e => <HistoryRow key={e.id} e={e} />)}</div>
        : <Empty icon="🧾">Nenhum gasto ainda. Toque no + para adicionar.</Empty>}
    </>
  );
}
