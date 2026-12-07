/* MODELO de Política de Privacidade: revise com quem cuida da parte jurídica antes de publicar. */
import { useNavigate } from 'react-router-dom';
import { Icon } from '../components/Icon';

const CONTATO = '[seu e-mail de contato]';

export function Privacidade() {
  const navigate = useNavigate();
  return (
    <main className="screen" style={{ paddingBottom: 40 }}>
      <header className="top"><div className="back"><button className="icon-btn" onClick={() => navigate(-1)}><Icon name="back" /></button>
        <div><h1 style={{ fontSize: 22 }}>Política de Privacidade</h1><p>Meus Gastos</p></div></div></header>
      <div className="list policy">
        <h3>1. Quais dados guardamos</h3>
        <p>Nome, sobrenome e e-mail da sua conta; os gastos, cartões, gastos fixos e orçamento que você registra; e os nomes das pessoas que você cadastra para controlar valores a receber.</p>
        <h3>2. Para que usamos</h3>
        <p>Somente para mostrar seus próprios registros e cálculos dentro do app. Não vendemos nem compartilhamos seus dados para publicidade.</p>
        <h3>3. Onde ficam</h3>
        <p>Nos servidores do Google Firebase, com acesso restrito à sua conta. Nenhum outro usuário consegue ver seus dados.</p>
        <h3>4. Pessoas cadastradas por você</h3>
        <p>Os nomes de terceiros são inseridos por você e ficam visíveis só para você. Essas pessoas não têm conta nem acesso ao app.</p>
        <h3>5. Seus direitos</h3>
        <p>Você pode, a qualquer momento, no Perfil: corrigir seu nome, <b>exportar todos os seus dados</b> e <b>excluir sua conta</b>, o que apaga definitivamente tudo o que foi salvo.</p>
        <h3>6. Contato</h3>
        <p>Dúvidas sobre privacidade: {CONTATO}.</p>
      </div>
    </main>
  );
}
