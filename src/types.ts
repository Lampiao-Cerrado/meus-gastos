export type CardColor = 'roxo' | 'azul' | 'laranja' | 'verde' | 'rosa' | 'vermelho' | 'grafite';

export interface Profile {
  nome: string;
  sobrenome: string;
  email: string;
  budget: number;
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
