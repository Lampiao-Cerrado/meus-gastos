import { useData } from '../context/DataContext';
import { currentInvoiceKey, dueDateOf, invoice } from '../lib/calc';
import { brl, grad, monthShort } from '../lib/format';
import type { Card } from '../types';

export function CreditCard({ card, wide = false, month, onClick }: { card: Card; wide?: boolean; month?: string; onClick?: () => void }) {
  const { expenses, cards } = useData();
  const k = month ?? currentInvoiceKey(card), inv = invoice(card, k, expenses, cards);
  return (
    <button className={`cc active ${wide ? 'wide' : ''}`} style={{ background: grad(card.color) }} onClick={onClick}>
      <div className="cc-top">
        <span>{card.name}</span>
        <span className="chip-glass">{inv.paidAt ? 'Paga ✓' : wide ? `vence ${dueDateOf(card, k)}` : dueDateOf(card, k)}</span>
      </div>
      <div><small>Fatura de {monthShort(k)}</small><div className="val money">{brl(inv.total)}</div></div>
    </button>
  );
}
