/* Perfil + exigências da LGPD (exportar dados e excluir conta). */
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useUI } from '../context/UIContext';
import { Icon } from '../components/Icon';
import { SheetHead } from '../components/SheetHead';
import { brl } from '../lib/format';
import { authMessage, changePassword, deleteAccount, isPasswordUser, logout } from '../services/auth';
import { exportUserData, setNames } from '../services/db';
import { BudgetAsk } from './Inicio';

function NomeSheet() {
  const { uid, profile } = useData();
  const { closeSheet, toast } = useUI();
  const [nome, setNome] = useState(profile.nome);
  const [sobrenome, setSobrenome] = useState(profile.sobrenome);
  return (
    <>
      <SheetHead title="Editar nome" />
      <div className="sheet-body">
        <div className="field"><label>Nome</label><input className="input" value={nome} onChange={e => setNome(e.target.value)} /></div>
        <div className="field"><label>Sobrenome</label><input className="input" value={sobrenome} onChange={e => setSobrenome(e.target.value)} /></div>
      </div>
      <div className="sheet-foot"><button className="btn" onClick={() => {
        if (!nome.trim()) return toast('Informe o nome');
        setNames(uid, nome.trim(), sobrenome.trim()); closeSheet(); toast('Nome atualizado');
      }}>Salvar</button></div>
    </>
  );
}

function SenhaSheet() {
  const { user } = useAuth();
  const { closeSheet, toast } = useUI();
  const [cur, setCur] = useState(''); const [nova, setNova] = useState(''); const [conf, setConf] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  const save = async () => {
    if (nova.length < 6) return setErr('A nova senha precisa ter pelo menos 6 caracteres');
    if (nova !== conf) return setErr('As senhas não conferem');
    setBusy(true);
    try { await changePassword(user!, cur, nova); closeSheet(); toast('Senha alterada ✓'); }
    catch (e) { setErr(authMessage(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <SheetHead title="Alterar senha" />
      <div className="sheet-body">
        <div className="field"><label>Senha atual</label><input className="input" type="password" value={cur} onChange={e => { setCur(e.target.value); setErr(''); }} /></div>
        <div className="field"><label>Nova senha</label><input className="input" type="password" value={nova} onChange={e => { setNova(e.target.value); setErr(''); }} /></div>
        <div className="field"><label>Confirmar nova senha</label><input className="input" type="password" value={conf} onChange={e => { setConf(e.target.value); setErr(''); }} /></div>
        {err && <p className="err">{err}</p>}
      </div>
      <div className="sheet-foot"><button className="btn" disabled={busy} onClick={save}>{busy ? <span className="spin" /> : 'Salvar nova senha'}</button></div>
    </>
  );
}

function ExcluirSheet() {
  const { user } = useAuth();
  const { closeSheet, toast } = useUI();
  const navigate = useNavigate();
  const [pass, setPass] = useState(''); const [txt, setTxt] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  if (!user) return null;   // conta já excluída (folha fechando)
  const pw = isPasswordUser(user);
  const go = async () => {
    if (txt.trim().toUpperCase() !== 'EXCLUIR') return setErr('Digite EXCLUIR para confirmar');
    setBusy(true);
    try { await deleteAccount(user, pass); closeSheet(); toast('Conta excluída'); navigate('/login'); }
    catch (e) { setErr(authMessage(e)); setBusy(false); }
  };
  return (
    <>
      <SheetHead title="Excluir conta" />
      <div className="sheet-body">
        <p style={{ fontSize: 14, lineHeight: 1.5, marginBottom: 16 }}>
          Isto apaga <b>definitivamente</b> sua conta e todos os seus dados: cartões, gastos, pessoas e fixos. Não é possível desfazer.
          Se quiser guardar uma cópia, use antes <b>Exportar meus dados</b>.
        </p>
        {pw && <div className="field"><label>Sua senha</label><input className="input" type="password" value={pass} onChange={e => { setPass(e.target.value); setErr(''); }} /></div>}
        <div className="field"><label>Digite EXCLUIR</label><input className="input" value={txt} onChange={e => { setTxt(e.target.value); setErr(''); }} /></div>
        {!pw && <p className="hint">Você vai confirmar sua conta Google numa janela.</p>}
        {err && <p className="err">{err}</p>}
      </div>
      <div className="sheet-foot"><button className="btn danger" disabled={busy} onClick={go}>{busy ? <span className="spin dark" /> : 'Excluir minha conta'}</button></div>
    </>
  );
}

export function Perfil() {
  const { user } = useAuth();
  const { uid, profile } = useData();
  const { openSheet, toast } = useUI();
  const nomeCompleto = `${profile.nome} ${profile.sobrenome}`.trim() || user?.displayName || 'Sem nome';

  const exportar = async () => {
    toast('Preparando arquivo...');
    try {
      const data = await exportUserData(uid);
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: `meus-gastos-dados-${new Date().toISOString().slice(0, 10)}.json` });
      a.click(); URL.revokeObjectURL(url);
    } catch { toast('Não foi possível exportar agora'); }
  };

  const Row = ({ icon, title, sub, onClick, to }: { icon: Parameters<typeof Icon>[0]['name']; title: string; sub?: string; onClick?: () => void; to?: string }) => {
    const inner = <><div className="av"><Icon name={icon} /></div><div className="grow"><div className="title">{title}</div>{sub && <div className="sub">{sub}</div>}</div><Icon name="next" /></>;
    return to ? <Link className="row" to={to}>{inner}</Link> : <button className="row" onClick={onClick}>{inner}</button>;
  };

  return (
    <>
      <header className="top"><div className="back"><Link className="icon-btn" to="/"><Icon name="back" /></Link>
        <div><h1 style={{ fontSize: 22 }}>Perfil</h1><p>Conta e privacidade</p></div></div></header>

      <section className="hero" style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div className="auth-logo" style={{ margin: 0, width: 56, height: 56, fontSize: 22, fontWeight: 800 }}>{nomeCompleto[0]?.toUpperCase()}</div>
        <div style={{ position: 'relative', zIndex: 1, minWidth: 0 }}>
          <b style={{ fontSize: 18, display: 'block' }}>{nomeCompleto}</b><small>{user?.email}</small></div>
      </section>

      <div className="section-head"><h2>Conta</h2></div>
      <div className="list">
        <Row icon="user" title="Nome" sub={nomeCompleto} onClick={() => openSheet(<NomeSheet />)} />
        <Row icon="wallet" title="Orçamento mensal" sub={brl(profile.budget)} onClick={() => openSheet(<BudgetAsk />)} />
        {user && isPasswordUser(user) && <Row icon="lock" title="Alterar senha" onClick={() => openSheet(<SenhaSheet />, { tall: true })} />}
      </div>

      <div className="section-head"><h2>Privacidade (LGPD)</h2></div>
      <div className="list">
        <Row icon="download" title="Exportar meus dados" sub="Baixa um arquivo com tudo que está salvo" onClick={exportar} />
        <Row icon="shield" title="Política de Privacidade" to="/privacidade" />
      </div>

      <button className="btn ghost" style={{ marginTop: 22 }} onClick={() => logout()}><Icon name="logout" /> Sair da conta</button>
      <button className="btn danger" style={{ marginTop: 10 }} onClick={() => openSheet(<ExcluirSheet />, { tall: true })}><Icon name="trash" /> Excluir conta</button>
    </>
  );
}
