import { Link, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { CreditCard } from '../components/CreditCard';
import { Icon } from '../components/Icon';
import { Empty, HistoryRow } from '../components/Rows';
import { SheetHead } from '../components/SheetHead';
import { budgetInfo, history, receivableThisMonth } from '../lib/calc';
import { thisMonth } from '../lib/dates';
import { brl, monthLong } from '../lib/format';
import { setBudget } from '../services/db';
import { AskSheet } from '../sheets/AskSheet';
import { NovoCartaoSheet } from '../sheets/NovoCartaoSheet';

export function BudgetAsk() {
  const { uid, profile } = useData();
  const { toast } = useUI();
  return <AskSheet title="Orçamento mensal" numeric placeholder="Ex.: 3000" initial={profile.budget ? String(profile.budget) : ''}
    onOk={v => { setBudget(uid, parseFloat(v.replace(/\./g, '').replace(',', '.')) || 0); toast('Orçamento atualizado'); }} />;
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
  const b = budgetInfo(profile.budget, expenses, cards);
  const hist = history(expenses, 8);
  const mes = monthLong(thisMonth()).split(' ')[0].toLowerCase();
  const newCard = () => openSheet(<NovoCartaoSheet />, { tall: true });

  return (
    <>
      <header className="top">
        <div><h1>Meus Gastos</h1><p>{monthLong(thisMonth())}</p></div>
        <Link className="icon-btn" to="/perfil" aria-label="Perfil"><Icon name="gear" /></Link>
      </header>

      <section className="hero" onClick={() => openSheet(<BudgetAsk />)}>
        <small>{profile.budget ? 'Restante do orçamento' : 'Toque para definir seu orçamento'}</small>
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
        <div className="grow"><small>A receber em {mes}</small><b className="money">{brl(receivableThisMonth(expenses, cards))}</b></div>
        <Icon name="next" />
      </Link>

      <div className="section-head"><h2>Meus cartões</h2><button className="link" onClick={newCard}><Icon name="plus" /> Cadastrar</button></div>
      <div className="cards-row">
        {cards.map(c => <CreditCard key={c.id} card={c} onClick={() => navigate(`/cartoes/${c.id}`)} />)}
        {(cards.length % 2 === 1 || !cards.length) && <button className="cc-add" onClick={newCard}>+ Cadastrar<br />cartão</button>}
      </div>

      <div className="section-head"><h2>Histórico</h2><span className="muted" style={{ fontSize: 13 }}>últimos adicionados</span></div>
      {hist.length ? <div className="list">{hist.map(e => <HistoryRow key={e.id} e={e} />)}</div>
        : <Empty icon="🧾">Nenhum gasto ainda. Toque no + para adicionar.</Empty>}
    </>
  );
}
