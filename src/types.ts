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
  total: number;
  /** gasto fixo mensal (sempre seu, sem cartão) */
  fixed: boolean;
  cardId: string | null;
  personId: string | null;
  installments: number;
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
