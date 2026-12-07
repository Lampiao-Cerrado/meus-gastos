/* Regras de negócio (as mesmas do protótipo). Funções puras: recebem os dados e calculam. */
import type { Card, Expense, Installment, Person } from '../types';
import { addMonths, daysIn, monthKey, pad, thisMonth, today } from './dates';

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

/** Fatura em que a compra entra: vira no dia do vencimento (dia 31 → último dia do mês). */
export function invoiceKeyFor(dateStr: string, dueDay: number) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const due = Math.min(dueDay, daysIn(y, m - 1));
  return d < due ? monthKey(y, m - 1) : addMonths(monthKey(y, m - 1), 1);
}

export const currentInvoiceKey = (card: Card) => invoiceKeyFor(today(), card.dueDay);

export function dueDateOf(card: Card, k: string) {
  const [y, m] = k.split('-').map(Number);
  return `${pad(Math.min(card.dueDay, daysIn(y, m - 1)))}/${pad(m)}`;
}

/** Divide o gasto em parcelas (centavos que sobram vão para a 1ª). Fixos não geram parcelas. */
export function installmentsOf(e: Expense, cards: Card[]): Installment[] {
  if (e.fixed) return [];
  const card = cards.find(c => c.id === e.cardId);
  if (!card) return [];
  const cents = Math.round(e.total * 100), n = e.installments || 1;
  const base = Math.floor(cents / n), rest = cents - base * n;
  const first = invoiceKeyFor(e.date, card.dueDay);
  return Array.from({ length: n }, (_, i) => ({
    expense: e, n: i + 1, of: n,
    amount: (base + (i === 0 ? rest : 0)) / 100,
    invoice: addMonths(first, i),
    calMonth: addMonths(e.date.slice(0, 7), i),
  }));
}

export const allInstallments = (exps: Expense[], cards: Card[]) => exps.flatMap(e => installmentsOf(e, cards));

export function invoice(card: Card, k: string, exps: Expense[], cards: Card[]) {
  const entries = allInstallments(exps, cards)
    .filter(i => i.expense.cardId === card.id && i.invoice === k)
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date));
  const mine = sum(entries.filter(i => !i.expense.personId).map(i => i.amount));
  const others = sum(entries.filter(i => i.expense.personId).map(i => i.amount));
  return { entries, mine, others, total: mine + others, paidAt: card.paid?.[k] ?? null };
}

/** Orçamento do mês do calendário: seus gastos nos cartões + fixos. */
export function budgetInfo(budget: number, exps: Expense[], cards: Card[]) {
  const m = thisMonth();
  const spent = sum(allInstallments(exps, cards).filter(i => !i.expense.personId && i.calMonth === m).map(i => i.amount));
  const fixed = sum(exps.filter(e => e.fixed && e.date.slice(0, 7) <= m).map(e => e.total));
  const used = spent + fixed;
  return { budget, spent, fixed, left: budget - used, pct: budget ? Math.min(100, (used / budget) * 100) : 0 };
}

export function personInfo(pid: string, exps: Expense[]) {
  const list = exps.filter(e => e.personId === pid).sort((a, b) => b.date.localeCompare(a.date));
  return { exps: list, pending: sum(list.filter(e => !e.paid).map(e => e.total)) };
}

export const receivable = (people: Person[], exps: Expense[]) => sum(people.map(p => personInfo(p.id, exps).pending));

export const history = (exps: Expense[], n = 8) => [...exps].sort((a, b) => b.createdAt - a.createdAt).slice(0, n);

export function futures(exps: Expense[], cards: Card[]) {
  return allInstallments(exps, cards).filter(i => {
    const c = cards.find(x => x.id === i.expense.cardId);
    return c && i.invoice > currentInvoiceKey(c);
  });
}
