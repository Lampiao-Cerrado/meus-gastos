import { useUI } from '../context/UIContext';
import { Icon } from './Icon';

export function SheetHead({ title }: { title: string }) {
  const { closeSheet } = useUI();
  return (
    <div className="sheet-head">
      <h3>{title}</h3>
      <button className="x" onClick={closeSheet} aria-label="Fechar"><Icon name="x" /></button>
    </div>
  );
}
