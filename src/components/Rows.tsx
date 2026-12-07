import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { installmentValue, isOngoing, startOf } from '../lib/calc';
import { brl, dateBR, solid } from '../lib/format';
import type { Expense, Installment } from '../types';
import { ExpenseDetail } from '../sheets/ExpenseDetail';

function useOpenDetail() {
  const { openSheet } = useUI();
  return (id: string) => openSheet(<ExpenseDetail id={id} />);
}

/** Linha de parcela (fatura, futuros). */
export function EntryRow({ i, showCard = false }: { i: Installment; showCard?: boolean }) {
  const { people, cards } = useData();
  const open = useOpenDetail();
  const e = i.expense, p = people.find(x => x.id === e.personId), c = cards.find(x => x.id === e.cardId);
  return (
    <button className="row" onClick={() => open(e.id)}>
      <div className="av">{e.desc[0]?.toUpperCase()}</div>
      <div className="grow">
        <div className="title">{e.desc}</div>
        <div className="sub">
          {p ? <span className="tag">{p.name}</span> : <span className="tag gray">Eu</span>}
          {showCard && c ? <span><i className="cdot" style={{ background: solid(c.color) }} /> {c.name}</span> : <span>{dateBR(e.date).slice(0, 5)}</span>}
          {i.of > 1 && <span>· {i.n}/{i.of}</span>}
        </div>
      </div>
      <div className="amount money">{brl(i.amount)}{i.of > 1 && <small>de {brl(e.total)}</small>}</div>
    </button>
  );
}

/** Linha do histórico: último valor adicionado e para onde foi. */
export function HistoryRow({ e }: { e: Expense }) {
  const { people, cards } = useData();
  const open = useOpenDetail();
  const p = people.find(x => x.id === e.personId), c = cards.find(x => x.id === e.cardId);
  const ongoing = isOngoing(e);
  return (
    <button className="row" onClick={() => open(e.id)}>
      <div className="av" style={e.fixed ? { background: '#FFF4E0', color: '#B45309' } : undefined}>{e.desc[0]?.toUpperCase()}</div>
      <div className="grow">
        <div className="title">{e.desc}</div>
        <div className="sub">
          {e.fixed ? <span className="tag fixo">Fixo · mensal</span>
            : c && <span><i className="cdot" style={{ background: solid(c.color) }} /> {c.name}</span>}
          {p && <span className="tag">{p.name}</span>}
          {ongoing && <span className="tag gray">Em andamento</span>}
          <span>· {dateBR(e.date).slice(0, 5)}</span>
        </div>
      </div>
      <div className="amount money">
        {ongoing ? brl(installmentValue(e)) : brl(e.total)}
        {ongoing ? <small>{startOf(e)}/{e.installments} em diante</small> : e.installments > 1 && <small>{e.installments}x</small>}
      </div>
    </button>
  );
}

export function Empty({ icon, children }: { icon: string; children: React.ReactNode }) {
  return <div className="list empty"><div className="em">{icon}</div>{children}</div>;
}
