import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { DEFAULT_DESCRIPTIONS, subscribe } from '../services/db';
import type { Card, Expense, Person, Profile } from '../types';

interface Data {
  uid: string;
  profile: Profile;
  cards: Card[];
  people: Person[];
  expenses: Expense[];
  ready: boolean;
}

const EMPTY_PROFILE: Profile = { nome: '', sobrenome: '', email: '', budget: 0, descriptions: DEFAULT_DESCRIPTIONS };
const Ctx = createContext<Data | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [d, setD] = useState<Omit<Data, 'uid' | 'ready'> & { loaded: Set<string> }>(
    { profile: EMPTY_PROFILE, cards: [], people: [], expenses: [], loaded: new Set() });

  useEffect(() => {
    setD({ profile: EMPTY_PROFILE, cards: [], people: [], expenses: [], loaded: new Set() });   // troca de conta: limpa tudo
    if (!user) return;
    const mark = (k: string) => (prev: typeof d) => ({ ...prev, loaded: new Set(prev.loaded).add(k) });
    return subscribe(user.uid, {
      profile: p => setD(prev => ({ ...mark('p')(prev), profile: p ?? EMPTY_PROFILE })),
      cards: cards => setD(prev => ({ ...mark('c')(prev), cards })),
      people: people => setD(prev => ({ ...mark('pe')(prev), people })),
      expenses: expenses => setD(prev => ({ ...mark('g')(prev), expenses })),
    });
  }, [user]);

  const value: Data = { uid: user?.uid ?? '', profile: d.profile, cards: d.cards, people: d.people, expenses: d.expenses, ready: d.loaded.size >= 4 };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useData() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useData fora do DataProvider');
  return v;
}
