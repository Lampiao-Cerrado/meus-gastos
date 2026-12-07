import { useEffect, useRef, useState } from 'react';
import { useUI } from '../context/UIContext';
import { SheetHead } from '../components/SheetHead';

/** Pergunta simples em folha (substitui prompt()). */
export function AskSheet({ title, placeholder = '', numeric = false, initial = '', onOk }: {
  title: string; placeholder?: string; numeric?: boolean; initial?: string; onOk: (v: string) => void;
}) {
  const { closeSheet } = useUI();
  const [v, setV] = useState(initial);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { const t = setTimeout(() => ref.current?.focus(), 300); return () => clearTimeout(t); }, []);
  const ok = () => { if (!v.trim()) return ref.current?.focus(); closeSheet(); onOk(v.trim()); };
  return (
    <>
      <SheetHead title={title} />
      <div className="sheet-body">
        <input ref={ref} className="input" value={v} placeholder={placeholder} inputMode={numeric ? 'decimal' : 'text'}
          onChange={e => setV(e.target.value)} onKeyDown={e => e.key === 'Enter' && ok()} />
      </div>
      <div className="sheet-foot"><button className="btn" onClick={ok}>Salvar</button></div>
    </>
  );
}
