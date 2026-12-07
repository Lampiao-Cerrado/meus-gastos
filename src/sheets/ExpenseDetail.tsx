import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { Icon } from '../components/Icon';
import { SheetHead } from '../components/SheetHead';
import { installmentsOf, installmentValue, isOngoing, remainingTotal, startOf } from '../lib/calc';
import { brl, dateBR, monthShort } from '../lib/format';
import { deleteExpense } from '../services/db';
import { GastoSheet } from './GastoSheet';

export function ExpenseDetail({ id }: { id: string }) {
  const { uid, expenses, cards, people } = useData();
  const { closeSheet, swapSheet, toast } = useUI();
  const e = expenses.find(x => x.id === id);
  if (!e) return <SheetHead title="Gasto removido" />;
  const c = cards.find(x => x.id === e.cardId), p = people.find(x => x.id === e.personId);
  const parcs = installmentsOf(e, cards);
  const ongoing = isOngoing(e), last = parcs[parcs.length - 1];

  return (
    <>
      <SheetHead title={e.desc} />
      <div className="sheet-body">
        <div className="value-input money" style={{ padding: '4px 0 2px' }}>{brl(ongoing ? remainingTotal(e) : e.total)}</div>
        <p className="hint">
          {e.fixed ? `Fixo mensal desde ${dateBR(e.date)}`
            : ongoing ? `Restante: ${parcs.length} parcelas de ${brl(installmentValue(e))} (compra de ${e.installments}x)`
            : `${e.installments > 1 ? `${e.installments}x de ${brl(parcs[0]?.amount ?? 0)}` : 'À vista'} · ${dateBR(e.date)}`}
        </p>
        <div className="list" style={{ marginTop: 18 }}>
          <div className="row"><div className="grow muted">Pagamento</div><b>{e.fixed ? 'Fixo (todo mês)' : c?.name ?? '-'}</b></div>
          <div className="row"><div className="grow muted">De quem</div><b>{p?.name ?? 'Minha'}</b></div>
          {parcs[0] && <div className="row"><div className="grow muted">{ongoing ? `Parcela ${startOf(e)}/${e.installments}` : '1ª fatura'}</div><b>{monthShort(parcs[0].invoice)}</b></div>}
          {ongoing && last && <div className="row"><div className="grow muted">Última ({last.n}/{last.of})</div><b>{monthShort(last.invoice)}</b></div>}
          {p && <div className="row"><div className="grow muted">Situação</div>
            {e.paid ? <span className="tag green">Pago ✓</span> : <span className="tag">Pendente</span>}</div>}
        </div>
      </div>
      <div className="sheet-foot btn-row" style={{ margin: 0 }}>
        <button className="btn danger" onClick={() => {
          if (!confirm('Excluir este gasto?')) return;
          deleteExpense(uid, e.id); closeSheet(); toast('Gasto excluído');
        }}><Icon name="trash" /> Excluir</button>
        <button className="btn" onClick={() => swapSheet(<GastoSheet existing={e} />, { tall: true })}><Icon name="edit" /> Editar</button>
      </div>
    </>
  );
}
