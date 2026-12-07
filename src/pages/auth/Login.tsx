import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { GoogleLogo } from '../../components/Icon';
import { authMessage, login, loginGoogle } from '../../services/auth';
import { AuthShell, Field, validEmail } from './AuthShell';

export function Login() {
  const [email, setEmail] = useState(''); const [pass, setPass] = useState('');
  const [err, setErr] = useState<{ email?: string; pass?: string; form?: string }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    const e = { email: !email.trim() ? 'Informe seu e-mail' : !validEmail(email) ? 'E-mail inválido' : '', pass: !pass ? 'Informe sua senha' : '' };
    setErr(e);
    if (e.email || e.pass) return;
    setBusy(true);
    try { await login(email, pass); } catch (x) { setErr({ pass: authMessage(x) }); setBusy(false); }
  };
  const google = async () => { try { await loginGoogle(); } catch (x) { setErr({ form: authMessage(x) }); } };

  return (
    <AuthShell title="Meus Gastos" sub="Anote seus gastos em segundos"
      foot={<>Não tem conta? <Link className="link" to="/cadastro">Criar conta</Link></>}>
      <form onSubmit={submit} noValidate>
        <Field label="E-mail" icon="mail" type="email" placeholder="seu@email.com" autoComplete="email" inputMode="email"
          value={email} onChange={e => { setEmail(e.target.value); setErr({}); }} error={err.email} />
        <Field label="Senha" icon="lock" type="password" placeholder="Sua senha" autoComplete="current-password"
          value={pass} onChange={e => { setPass(e.target.value); setErr({}); }} error={err.pass} />
        <Link className="link forgot" to="/esqueci">Esqueci minha senha</Link>
        <button className="btn" disabled={busy}>{busy ? <span className="spin" /> : 'Entrar'}</button>
      </form>
      <div className="or"><span>ou</span></div>
      <button className="btn ghost google" onClick={google}><GoogleLogo /> Continuar com Google</button>
      {err.form && <small className="err" style={{ textAlign: 'center' }}>{err.form}</small>}
    </AuthShell>
  );
}
