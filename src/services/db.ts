/* Acesso ao Firestore. Estrutura:
   usuarios/{uid}            → perfil (nome, orçamento, descrições)
   usuarios/{uid}/cartoes    → cartões
   usuarios/{uid}/pessoas    → pessoas
   usuarios/{uid}/gastos     → gastos
   As gravações não usam await: com o cache offline elas valem na hora
   e sobem para o servidor quando houver internet. */
import {
  arrayUnion, collection, deleteDoc, deleteField, doc, FieldPath, getDoc, getDocs, onSnapshot, setDoc,
  updateDoc, writeBatch, type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db } from './firebase';
import type { Card, Expense, Item, Person, Profile } from '../types';
import { today } from '../lib/dates';

const userRef = (uid: string) => doc(db, 'usuarios', uid);
const col = (uid: string, name: 'cartoes' | 'pessoas' | 'gastos') => collection(db, 'usuarios', uid, name);
const newId = (uid: string, name: 'cartoes' | 'pessoas' | 'gastos') => doc(col(uid, name)).id;
const fail = (e: unknown) => console.error('[Firestore]', e);

export const DEFAULT_DESCRIPTIONS = ['Mercado', 'Farmácia', 'Combustível', 'Lanche', 'Padaria'];

/** Cria o perfil no primeiro acesso (cadastro ou Google). */
export async function ensureProfile(user: User, names: { nome: string; sobrenome: string }) {
  const ref = userRef(user.uid);
  if ((await getDoc(ref)).exists()) return;
  const p: Profile = {
    nome: names.nome.trim(), sobrenome: names.sobrenome.trim(), email: user.email ?? '',
    budget: 0, descriptions: DEFAULT_DESCRIPTIONS, createdAt: Date.now(),
  };
  await setDoc(ref, p);
}

/* ---------- Assinaturas em tempo real ---------- */
export function subscribe(uid: string, on: {
  profile: (p: Profile | null) => void; cards: (c: Card[]) => void; people: (p: Person[]) => void; expenses: (e: Expense[]) => void;
}): Unsubscribe {
  const byCreated = <T extends { createdAt?: number }>(a: T, b: T) => (a.createdAt ?? 0) - (b.createdAt ?? 0);
  const subs = [
    onSnapshot(userRef(uid), s => on.profile(s.exists() ? (s.data() as Profile) : null), fail),
    onSnapshot(col(uid, 'cartoes'), s => on.cards(s.docs.map(d => ({ id: d.id, ...d.data() } as Card)).sort(byCreated)), fail),
    onSnapshot(col(uid, 'pessoas'), s => on.people(s.docs.map(d => ({ id: d.id, ...d.data() } as Person)).sort(byCreated)), fail),
    onSnapshot(col(uid, 'gastos'), s => on.expenses(s.docs.map(d => ({ id: d.id, ...d.data() } as Expense))), fail),
  ];
  return () => subs.forEach(u => u());
}

/* ---------- Perfil ---------- */
export const setBudget = (uid: string, budget: number) => { updateDoc(userRef(uid), { budget }).catch(fail); };
export const setNames = (uid: string, nome: string, sobrenome: string) => { updateDoc(userRef(uid), { nome, sobrenome }).catch(fail); };

export const setMonthBudget = (uid: string, month: string, budget: number) => { updateDoc(userRef(uid), { [`budgets.${month}`]: budget }).catch(fail); };

/* ---------- Cartões ---------- */
export function addCard(uid: string, c: Pick<Card, 'name' | 'color' | 'dueDay'>) {
  const id = newId(uid, 'cartoes');
  setDoc(doc(col(uid, 'cartoes'), id), { ...c, paid: {}, createdAt: Date.now() }).catch(fail);
  return id;
}
/** Altera nome, cor ou dia do vencimento. As faturas são recalculadas sozinhas. */
export function updateCard(uid: string, id: string, c: Pick<Card, 'name' | 'color' | 'dueDay'>) {
  updateDoc(doc(col(uid, 'cartoes'), id), { ...c }).catch(fail);
}
/** Apaga o cartão e todos os gastos feitos nele. */
export function deleteCard(uid: string, id: string, exps: Expense[]) {
  const b = writeBatch(db);
  exps.filter(e => e.cardId === id).forEach(e => b.delete(doc(col(uid, 'gastos'), e.id)));
  b.delete(doc(col(uid, 'cartoes'), id));
  b.commit().catch(fail);
}
export function toggleInvoicePaid(uid: string, card: Card, k: string) {
  const ref = doc(col(uid, 'cartoes'), card.id);
  if (card.paid?.[k]) updateDoc(ref, new FieldPath('paid', k), deleteField()).catch(fail);
  else setDoc(ref, { paid: { [k]: today() } }, { merge: true }).catch(fail);
}

/** Apaga os lançamentos informados e limpa as marcas de "fatura paga" dos cartões. O limite do Firestore é 500 por lote. */
export function deleteCardExpenses(uid: string, exps: Expense[], cards: Card[]) {
  const refs = exps.map(e => doc(col(uid, 'gastos'), e.id));
  for (let i = 0; i < refs.length; i += 400) {
    const b = writeBatch(db);
    refs.slice(i, i + 400).forEach(r => b.delete(r));
    b.commit().catch(fail);
  }
  cards.forEach(c => updateDoc(doc(col(uid, 'cartoes'), c.id), { paid: {} }).catch(fail));
}

/* ---------- Pessoas ---------- */
export function addPerson(uid: string, name: string) {
  const id = newId(uid, 'pessoas');
  setDoc(doc(col(uid, 'pessoas'), id), { name: name.trim(), createdAt: Date.now() }).catch(fail);
  return id;
}
/** Apaga a pessoa e todas as compras lançadas para ela. */
export function deletePerson(uid: string, pid: string, exps: Expense[]) {
  const b = writeBatch(db);
  exps.filter(e => e.personId === pid).forEach(e => b.delete(doc(col(uid, 'gastos'), e.id)));
  b.delete(doc(col(uid, 'pessoas'), pid));
  b.commit().catch(fail);
}
export function setPersonPaid(uid: string, exps: Expense[], pid: string, paid: boolean) {
  const b = writeBatch(db);
  exps.filter(e => e.personId === pid).forEach(e => b.update(doc(col(uid, 'gastos'), e.id), { paid }));
  b.commit().catch(fail);
}

/* ---------- Gastos ---------- */
export type ExpenseInput = Pick<Expense, 'desc' | 'total' | 'fixed' | 'cardId' | 'personId' | 'installments' | 'startAt' | 'date' | 'invoice'>;

export function saveExpense(uid: string, data: ExpenseInput, id?: string, knownDescriptions: string[] = []) {
  if (!knownDescriptions.some(d => d.toLowerCase() === data.desc.toLowerCase()))
    updateDoc(userRef(uid), { descriptions: arrayUnion(data.desc) }).catch(fail);
  const clean = { ...data, startAt: data.startAt && data.startAt > 1 ? data.startAt : 1 };
  if (id) updateDoc(doc(col(uid, 'gastos'), id), { ...clean }).catch(fail);
  else {
    const nid = newId(uid, 'gastos');
    const e: Omit<Expense, 'id'> = { ...clean, paid: false, items: [], createdAt: Date.now() };
    setDoc(doc(col(uid, 'gastos'), nid), e).catch(fail);
  }
}
export const deleteExpense = (uid: string, id: string) => { deleteDoc(doc(col(uid, 'gastos'), id)).catch(fail); };
export const setItems = (uid: string, id: string, items: Item[]) => { updateDoc(doc(col(uid, 'gastos'), id), { items }).catch(fail); };

/* ---------- LGPD ---------- */
export async function exportUserData(uid: string) {
  const [p, c, pe, g] = await Promise.all([
    getDoc(userRef(uid)), getDocs(col(uid, 'cartoes')), getDocs(col(uid, 'pessoas')), getDocs(col(uid, 'gastos')),
  ]);
  const all = (s: typeof c) => s.docs.map(d => ({ id: d.id, ...d.data() }));
  return { exportadoEm: new Date().toISOString(), perfil: p.data() ?? null, cartoes: all(c), pessoas: all(pe), gastos: all(g) };
}

export async function wipeUserData(uid: string) {
  for (const name of ['gastos', 'pessoas', 'cartoes'] as const) {
    const snap = await getDocs(col(uid, name));
    for (let i = 0; i < snap.docs.length; i += 400) {
      const b = writeBatch(db);
      snap.docs.slice(i, i + 400).forEach(d => b.delete(d.ref));
      await b.commit();
    }
  }
  await deleteDoc(userRef(uid));
}
