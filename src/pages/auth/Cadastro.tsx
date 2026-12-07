import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { GoogleLogo } from '../../components/Icon';
import { authMessage, loginGoogle, register } from '../../services/auth';
import { AuthShell, Field, validEmail } from './AuthShell';

type Errs = Partial<Record<'nome' | 'sobrenome' | 'email' | 'pass' | 'pass2' | 'terms' | 'form', string>>;

export function Cadastro() {
  const [v, setV] = useState({ nome: '', sobrenome: '', email: '', pass: '', pass2: '' });
  const [terms, setTerms] = useState(false);
  const [err, setErr] = useState<Errs>({});
  const [busy, setBusy] = useState(false);
  const on = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement>) => { setV(p => ({ ...p, [k]: e.target.value })); setErr(x => ({ ...x, [k]: '' })); };

  const s = v.pass, score = !s ? 0 : s.length < 6 ? 1 : (/\d/.test(s) && /[a-zA-Z]/.test(s) && s.length >= 8) ? 3 : 2;

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e: Errs = {
      nome: !v.nome.trim() ? 'Informe seu nome' : '',
      sobrenome: !v.sobrenome.trim() ? 'Informe seu sobrenome' : '',
      email: !v.email.trim() ? 'Informe seu e-mail' : !validEmail(v.email) ? 'E-mail inválido' : '',
      pass: v.pass.length < 6 ? 'A senha precisa ter pelo menos 6 caracteres' : '',
      pass2: v.pass2 !== v.pass ? 'As senhas não conferem' : '',
      terms: terms ? '' : 'É preciso aceitar a política para continuar',
    };
    setErr(e);
    if (Object.values(e).some(Boolean)) return;
    setBusy(true);
    try { await register(v.nome, v.sobrenome, v.email, v.pass); }
    catch (x) { const m = authMessage(x); setErr(m.includes('e-mail') ? { email: m } : { form: m }); setBusy(false); }
  };
  const google = async () => { try { await loginGoogle(); } catch (x) { setErr({ form: authMessage(x) }); } };

  return (
    <AuthShell title="Criar conta" sub="Seus dados ficam visíveis só para você" back="/login"
      foot={<>Já tem conta? <Link className="link" to="/login">Entrar</Link></>}>
      <form onSubmit={submit} noValidate>
        <div className="split" style={{ marginBottom: 0, gap: 10 }}>
          <Field label="Nome" icon="user" placeholder="Nome" autoComplete="given-name" value={v.nome} onChange={on('nome')} error={err.nome} />
          <Field label="Sobrenome" icon="user" placeholder="Sobrenome" autoComplete="family-name" value={v.sobrenome} onChange={on('sobrenome')} error={err.sobrenome} />
        </div>
        <Field label="E-mail" icon="mail" type="email" placeholder="seu@email.com" autoComplete="email" inputMode="email" value={v.email} onChange={on('email')} error={err.email} />
        <Field label="Senha" icon="lock" type="password" placeholder="Mínimo de 6 caracteres" autoComplete="new-password" value={v.pass} onChange={on('pass')} error={err.pass} />
        <div className={`meter s${score}`}><i /><i /><i /></div>
        <Field label="Confirmar senha" icon="lock" type="password" placeholder="Repita a senha" autoComplete="new-password" value={v.pass2} onChange={on('pass2')} error={err.pass2} />
        <label className="check">
          <input type="checkbox" checked={terms} onChange={e => { setTerms(e.target.checked); setErr(x => ({ ...x, terms: '' })); }} />
          <span>Li e aceito a <Link className="link" to="/privacidade">Política de Privacidade</Link></span>
        </label>
        {err.terms && <small className="err" style={{ margin: '-10px 0 14px' }}>{err.terms}</small>}
        <button className="btn" disabled={busy}>{busy ? <span className="spin" /> : 'Criar conta'}</button>
        {err.form && <small className="err" style={{ textAlign: 'center' }}>{err.form}</small>}
      </form>
      <div className="or"><span>ou</span></div>
      <button className="btn ghost google" onClick={google}><GoogleLogo /> Cadastrar com Google</button>
    </AuthShell>
  );
}
