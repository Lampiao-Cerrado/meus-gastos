/* Regras de negócio. Funções puras: recebem os dados e calculam. */
import type { Card, Expense, Installment, Person } from '../types';
import { addMonths, daysIn, isoDate, pad, thisMonth, today } from './dates';

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

/** A fatura fecha quantos dias antes do vencimento (mude aqui se precisar). */
export const DIAS_FECHAMENTO = 7;

/** Data de fechamento (AAAA-MM-DD) da fatura que vence no mês k. */
export function closingDateOf(dueDay: number, k: string) {
  const [y, m] = k.split('-').map(Number);
  const due = Math.min(dueDay, daysIn(y, m - 1));
  return isoDate(new Date(y, m - 1, due - DIAS_FECHAMENTO));
}

/** Fatura em que a compra entra: a primeira que ainda não fechou (no dia do fechamento já vai para a próxima). */
export function invoiceKeyFor(dateStr: string, dueDay: number) {
  let k = dateStr.slice(0, 7);
  while (dateStr >= closingDateOf(dueDay, k)) k = addMonths(k, 1);
  return k;
}

/** Cada banco fecha entre 10 e 7 dias antes do vencimento. */
const MARGEM_MAXIMA = 10;

/**
 * Se a data cai na margem de dúvida, devolve as duas faturas possíveis; senão, null.
 * Compra em andamento: a dúvida vai até o vencimento (a parcela pode ser a da fatura que já fechou).
 */
export function invoiceOptions(dateStr: string, dueDay: number, ongoing: boolean): [string, string] | null {
  for (let off = 0; off <= 2; off++) {
    const k = addMonths(dateStr.slice(0, 7), off);
    const [y, m] = k.split('-').map(Number);
    const due = Math.min(dueDay, daysIn(y, m - 1));
    const from = isoDate(new Date(y, m - 1, due - MARGEM_MAXIMA));
    const to = isoDate(new Date(y, m - 1, ongoing ? due : due - DIAS_FECHAMENTO));
    if (dateStr >= from && dateStr <= to) return [k, addMonths(k, 1)];
  }
  return null;
}

/**
 * Próximo mês a mostrar ao tocar nas setas. Meses passados sem nada são pulados;
 * de `now` em diante todos aparecem. Devolve null quando não há mês anterior.
 */
export function stepMonth(withData: string[], from: string, dir: -1 | 1, now: string): string | null {
  if (dir === 1) {
    if (from >= now) return addMonths(from, 1);
    return withData.filter(k => k > from && k < now).sort()[0] ?? now;
  }
  if (from > now) return addMonths(from, -1);
  return withData.filter(k => k < from).sort().pop() ?? null;
}

export const currentInvoiceKey = (card: Card) => invoiceKeyFor(today(), card.dueDay);

export function dueDateOf(card: Card, k: string) {
  const [y, m] = k.split('-').map(Number);
  return `${pad(Math.min(card.dueDay, daysIn(y, m - 1)))}/${pad(m)}`;
}

/** Primeira parcela registrada no app (compra em andamento começa no meio). */
export const startOf = (e: Expense) => Math.min(Math.max(e.startAt ?? 1, 1), e.installments || 1);
export const isOngoing = (e: Expense) => startOf(e) > 1;
/** Valor de cada parcela. */
export const installmentValue = (e: Expense) => Math.round((e.total * 100) / (e.installments || 1)) / 100;

/**
 * Divide o gasto em parcelas (centavos que sobram vão para a 1ª).
 * Compra em andamento gera só da parcela `startAt` em diante: a parcela `startAt`
 * cai na fatura da data do lançamento e as seguintes nos meses seguintes.
 * Fixos não geram parcelas.
 */
export function installmentsOf(e: Expense, cards: Card[]): Installment[] {
  if (e.fixed) return [];
  const card = cards.find(c => c.id === e.cardId);
  if (!card) return [];
  const n = e.installments || 1, start = startOf(e);
  const cents = Math.round(e.total * 100);
  const base = Math.floor(cents / n), rest = cents - base * n;
  const first = e.invoice || invoiceKeyFor(e.date, card.dueDay);
  const out: Installment[] = [];
  for (let i = start; i <= n; i++) {
    const off = i - start;
    out.push({
      expense: e, n: i, of: n,
      amount: (base + (i === 1 ? rest : 0)) / 100,
      invoice: addMonths(first, off),
      calMonth: addMonths(e.date.slice(0, 7), off),
    });
  }
  return out;
}

/** Quanto ainda falta pagar da compra (em andamento: só as parcelas restantes). */
export function remainingTotal(e: Expense) {
  const n = e.installments || 1, start = startOf(e);
  if (start === 1) return e.total;
  return Math.round(installmentValue(e) * (n - start + 1) * 100) / 100;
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

/**
 * Mês das faturas que estão para vencer: o atual até passar o último vencimento, depois o próximo.
 * O salário de um mês paga as contas do mês seguinte, então o orçamento em uso é o do mês anterior a este.
 */
export function payMonth(cards: Card[]) {
  const last = Math.max(0, ...cards.map(c => c.dueDay));
  const day = Number(today().slice(8));
  const [y, m] = thisMonth().split('-').map(Number);
  return day <= Math.min(last, daysIn(y, m - 1)) ? thisMonth() : addMonths(thisMonth(), 1);
}

/** Orçamento (salário) do mês m: paga seus gastos nas faturas que vencem no mês seguinte + fixos. */
export function budgetInfo(budget: number, exps: Expense[], cards: Card[], m = thisMonth()) {
  const spent = sum(allInstallments(exps, cards).filter(i => !i.expense.personId && i.invoice === addMonths(m, 1)).map(i => i.amount));
  const fixed = sum(exps.filter(e => e.fixed && e.date.slice(0, 7) <= m).map(e => e.total));
  const used = spent + fixed;
  return { budget, spent, fixed, left: budget - used, pct: budget ? Math.min(100, (used / budget) * 100) : 0 };
}

/** Pendente total de uma pessoa (todas as compras não pagas, só o que falta). */
export function personInfo(pid: string, exps: Expense[]) {
  const list = exps.filter(e => e.personId === pid).sort((a, b) => b.date.localeCompare(a.date));
  return { exps: list, pending: sum(list.filter(e => !e.paid).map(remainingTotal)) };
}

/** A receber nas faturas que vencem no mês m: parcelas de terceiros ainda não pagas. Sem pid = todas as pessoas. */
export function receivableThisMonth(exps: Expense[], cards: Card[], pid?: string, m = payMonth(cards)) {
  return sum(allInstallments(exps, cards)
    .filter(i => i.expense.personId && (!pid || i.expense.personId === pid) && !i.expense.paid && i.invoice === m)
    .map(i => i.amount));
}

/** Total pendente de todas as pessoas (todas as parcelas). */
export const receivable = (people: Person[], exps: Expense[]) => sum(people.map(p => personInfo(p.id, exps).pending));

export const history = (exps: Expense[], n = 8) => [...exps].sort((a, b) => b.createdAt - a.createdAt).slice(0, n);

export function futures(exps: Expense[], cards: Card[]) {
  return allInstallments(exps, cards).filter(i => {
    const c = cards.find(x => x.id === i.expense.cardId);
    return c && i.invoice > currentInvoiceKey(c);
  });
}
