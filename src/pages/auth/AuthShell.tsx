import { useState, type ReactNode, type InputHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import { Icon, type IconName } from '../../components/Icon';

export function AuthShell({ title, sub, back, children, foot }: { title: string; sub: string; back?: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <main className="screen auth-screen">
      <div className="auth-hero">
        {back && <Link className="auth-back" to={back}><Icon name="back" /></Link>}
        <div className="auth-logo"><Icon name="wallet" /></div>
        <h1>{title}</h1><p>{sub}</p>
      </div>
      <div className="auth-card">{children}</div>
      {foot && <p className="auth-foot">{foot}</p>}
    </main>
  );
}

export function Field({ label, icon, error, type = 'text', ...rest }: {
  label: string; icon: IconName; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  const [show, setShow] = useState(false);
  const isPass = type === 'password';
  return (
    <div className="field">
      <label>{label}</label>
      <div className="inp-wrap">
        <span className="inp-ico"><Icon name={icon} /></span>
        <input className={`input ${error ? 'bad' : ''}`} type={isPass && show ? 'text' : type} {...rest} />
        {isPass && <button type="button" className="eye" onClick={() => setShow(s => !s)} aria-label="Mostrar senha"><Icon name={show ? 'eyeOff' : 'eye'} /></button>}
      </div>
      {error && <small className="err">{error}</small>}
    </div>
  );
}

export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());
