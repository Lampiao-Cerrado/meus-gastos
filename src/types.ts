export type CardColor = 'roxo' | 'azul' | 'laranja' | 'verde' | 'rosa' | 'vermelho' | 'grafite';

export interface Profile {
  nome: string;
  sobrenome: string;
  email: string;
  /** orçamento padrão, usado nos meses sem valor próprio */
  budget: number;
  /** valor próprio de cada mês: { '2027-01': 3500 } */
  budgets?: Record<string, number>;
  descriptions: string[];
  createdAt?: number;
}

export interface Card {
  id: string;
  name: string;
  color: CardColor;
  dueDay: number;
  /** faturas marcadas como pagas: { '2026-12': '2026-12-07' } */
  paid?: Record<string, string>;
  createdAt?: number;
}

export interface Person {
  id: string;
  name: string;
  createdAt?: number;
}

export interface Item {
  name: string;
  value: number | null;
}

export interface Expense {
  id: string;
  desc: string;
  /** valor total da compra (em andamento: valor da parcela × total de parcelas) */
  total: number;
  /** gasto fixo mensal (sempre seu, sem cartão) */
  fixed: boolean;
  cardId: string | null;
  personId: string | null;
  installments: number;
  /**
   * Compra já em andamento: número da parcela que cai na fatura da data do lançamento.
   * Ex.: 8 → 8/12 nesta fatura, 9/12 na próxima... Ausente ou 1 = compra nova.
   */
  startAt?: number;
  /** primeira fatura escolhida pela pessoa (AAAA-MM), nas datas próximas do fechamento. Vazio = calculada. */
  invoice?: string | null;
  /** AAAA-MM-DD */
  date: string;
  paid: boolean;
  items: Item[];
  createdAt: number;
}

export interface Installment {
  expense: Expense;
  n: number;
  of: number;
  amount: number;
  /** mês da fatura: AAAA-MM */
  invoice: string;
  /** mês do calendário em que a parcela conta no orçamento */
  calMonth: string;
}
