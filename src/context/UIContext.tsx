import { createContext, Fragment, useCallback, useContext, useRef, useState, type ReactNode } from 'react';

interface SheetState { node: ReactNode; tall: boolean; open: boolean; k: number }
interface UI {
  openSheet: (node: ReactNode, opts?: { tall?: boolean }) => void;
  closeSheet: () => void;
  /** fecha a folha atual e abre outra depois da animação */
  swapSheet: (node: ReactNode, opts?: { tall?: boolean }) => void;
  toast: (msg: string) => void;
}

const Ctx = createContext<UI | null>(null);

export function UIProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetState>({ node: null, tall: false, open: false, k: 0 });
  const [msg, setMsg] = useState<{ text: string; show: boolean }>({ text: '', show: false });
  const t = useRef<number | undefined>(undefined);

  const openSheet = useCallback((node: ReactNode, o?: { tall?: boolean }) => {
    setSheet(s => ({ node, tall: !!o?.tall, open: false, k: s.k + 1 }));   // k novo = formulário novo, sem reaproveitar estado
    requestAnimationFrame(() => requestAnimationFrame(() => setSheet(s => ({ ...s, open: true }))));
  }, []);
  const closeSheet = useCallback(() => setSheet(s => ({ ...s, open: false })), []);
  const swapSheet = useCallback((node: ReactNode, o?: { tall?: boolean }) => {
    setSheet(s => ({ ...s, open: false }));
    setTimeout(() => openSheet(node, o), 280);
  }, [openSheet]);
  const toast = useCallback((text: string) => {
    setMsg({ text, show: true });
    clearTimeout(t.current);
    t.current = window.setTimeout(() => setMsg(m => ({ ...m, show: false })), 1800);
  }, []);

  return (
    <Ctx.Provider value={{ openSheet, closeSheet, swapSheet, toast }}>
      {children}
      <div className={`backdrop ${sheet.open ? 'show' : ''}`} onClick={closeSheet} />
      <section className={`sheet ${sheet.open ? 'show' : ''} ${sheet.tall ? 'tall' : ''}`}><Fragment key={sheet.k}>{sheet.node}</Fragment></section>
      <div className={`toast ${msg.show ? 'show' : ''}`}>{msg.text}</div>
    </Ctx.Provider>
  );
}

export function useUI() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUI fora do UIProvider');
  return v;
}
