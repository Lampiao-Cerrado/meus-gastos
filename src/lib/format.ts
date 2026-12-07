import type { CardColor } from '../types';

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
const MESES_L = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export const brl = (v: number) => (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
export const monthShort = (k: string) => { const [y, m] = k.split('-').map(Number); return `${MESES[m - 1]}/${y}`; };
export const monthLong = (k: string) => { const [y, m] = k.split('-').map(Number); return `${MESES_L[m - 1]} ${y}`; };
export const dateBR = (s: string) => s.split('-').reverse().join('/');

export const COLORS: Record<CardColor, [string, string]> = {
  roxo: ['#8B5CF6', '#5B21B6'], azul: ['#3B82F6', '#1E3A8A'], laranja: ['#FB923C', '#C2410C'],
  verde: ['#34D399', '#047857'], rosa: ['#F472B6', '#9D174D'], vermelho: ['#F87171', '#991B1B'],
  grafite: ['#475569', '#0F172A'],
};
export const grad = (c: CardColor) => { const [a, b] = COLORS[c] ?? COLORS.roxo; return `linear-gradient(135deg, ${a}, ${b})`; };
export const solid = (c: CardColor) => (COLORS[c] ?? COLORS.roxo)[0];
