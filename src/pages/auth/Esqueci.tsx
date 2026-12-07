import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { authMessage, resetPassword } from '../../services/auth';
import { AuthShell, Field, validEmail } from './AuthShell';

export function Esqueci() {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async (ev?: FormEvent) => {
    ev?.preventDefault();
    const e = !email.trim() ? 'Informe seu e-mail' : !validEmail(email) ? 'E-mail inválido' : '';
    setErr(e); if (e) return;
    setBusy(true);
    try { await resetPassword(email); setSent(true); } catch (x) { setErr(authMessage(x)); } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Recuperar senha" sub="Enviaremos um link para criar uma nova senha" back="/login"
      foot={<>Lembrou a senha? <Link className="link" to="/login">Entrar</Link></>}>
      {sent ? (
        <div className="success">
          <div className="ok"><Icon name="mail" /></div>
          <h2>Verifique seu e-mail</h2>
          {/* Mesma mensagem exista ou não a conta: não revela quem está cadastrado */}
          <p>Se existir uma conta com <b>{email.trim()}</b>, você vai receber um link para criar uma nova senha.<br />Não chegou? Confira a caixa de spam.</p>
          <Link className="btn" to="/login">Voltar para o login</Link>
          <button className="link" style={{ marginTop: 14 }} disabled={busy} onClick={() => send()}>Reenviar link</button>
        </div>
      ) : (
        <form onSubmit={send} noValidate>
          <Field label="E-mail da conta" icon="mail" type="email" placeholder="seu@email.com" autoComplete="email" inputMode="email"
            value={email} onChange={e => { setEmail(e.target.value); setErr(''); }} error={err} />
          <button className="btn" disabled={busy}>{busy ? <span className="spin" /> : 'Enviar link'}</button>
        </form>
      )}
    </AuthShell>
  );
}
