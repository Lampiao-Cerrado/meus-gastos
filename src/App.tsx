import { Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { Layout } from './components/Layout';
import { Inicio } from './pages/Inicio';
import { Cartoes, CartaoDetalhe } from './pages/Cartoes';
import { Pessoas, PessoaDetalhe } from './pages/Pessoas';
import { Futuros } from './pages/Futuros';
import { Perfil } from './pages/Perfil';
import { Privacidade } from './pages/Privacidade';
import { Login } from './pages/auth/Login';
import { Cadastro } from './pages/auth/Cadastro';
import { Esqueci } from './pages/auth/Esqueci';

/** Só entra logado. */
function Private() {
  const { user } = useAuth();
  return user ? <Outlet /> : <Navigate to="/login" replace />;
}
/** Telas de acesso: se já está logado, vai para o Início. */
function Public() {
  const { user } = useAuth();
  return user ? <Navigate to="/" replace /> : <Outlet />;
}

export default function App() {
  const { ready } = useAuth();
  if (!ready) return <div className="splash"><span className="spin dark" /></div>;
  return (
    <Routes>
      <Route element={<Public />}>
        <Route path="/login" element={<Login />} />
        <Route path="/cadastro" element={<Cadastro />} />
        <Route path="/esqueci" element={<Esqueci />} />
      </Route>
      <Route path="/privacidade" element={<Privacidade />} />
      <Route element={<Private />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Inicio />} />
          <Route path="/cartoes" element={<Cartoes />} />
          <Route path="/cartoes/:id" element={<CartaoDetalhe />} />
          <Route path="/pessoas" element={<Pessoas />} />
          <Route path="/pessoas/:id" element={<PessoaDetalhe />} />
          <Route path="/futuros" element={<Futuros />} />
          <Route path="/perfil" element={<Perfil />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
