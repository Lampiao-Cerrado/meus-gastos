import {
  createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, GoogleAuthProvider, reauthenticateWithCredential,
  reauthenticateWithPopup, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup, signOut,
  updatePassword, updateProfile, type User,
} from 'firebase/auth';
import { auth } from './firebase';
import { ensureProfile, wipeUserData } from './db';

const google = new GoogleAuthProvider();
google.setCustomParameters({ prompt: 'select_account' });

/** Traduz os códigos de erro do Firebase para mensagens amigáveis. */
export function authMessage(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  const map: Record<string, string> = {
    'auth/invalid-credential': 'E-mail ou senha incorretos',
    'auth/wrong-password': 'E-mail ou senha incorretos',
    'auth/user-not-found': 'E-mail ou senha incorretos',
    'auth/invalid-email': 'E-mail inválido',
    'auth/email-already-in-use': 'Este e-mail já está cadastrado',
    'auth/weak-password': 'A senha precisa ter pelo menos 6 caracteres',
    'auth/too-many-requests': 'Muitas tentativas. Aguarde alguns minutos e tente de novo',
    'auth/network-request-failed': 'Sem conexão com a internet',
    'auth/popup-closed-by-user': 'Login com Google cancelado',
    'auth/cancelled-popup-request': 'Login com Google cancelado',
    'auth/popup-blocked': 'O navegador bloqueou a janela do Google. Permita pop-ups e tente de novo',
    'auth/requires-recent-login': 'Por segurança, confirme sua senha para continuar',
  };
  return map[code] ?? 'Algo deu errado. Tente novamente';
}

export async function login(email: string, pass: string) {
  await signInWithEmailAndPassword(auth, email.trim(), pass);
}

export async function register(nome: string, sobrenome: string, email: string, pass: string) {
  const { user } = await createUserWithEmailAndPassword(auth, email.trim(), pass);
  await updateProfile(user, { displayName: `${nome} ${sobrenome}`.trim() });
  await ensureProfile(user, { nome, sobrenome });
}

export async function loginGoogle() {
  const { user } = await signInWithPopup(auth, google);
  const [nome = '', ...resto] = (user.displayName ?? '').split(' ');
  await ensureProfile(user, { nome, sobrenome: resto.join(' ') });
}

/** Firebase envia o e-mail com o link para a página padrão de redefinição. */
export async function resetPassword(email: string) {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (e) {
    // Não revelar se o e-mail existe ou não
    if ((e as { code?: string }).code !== 'auth/user-not-found') throw e;
  }
}

export const logout = () => signOut(auth);

export const isPasswordUser = (u: User) => u.providerData.some(p => p.providerId === 'password');

/** Confirma a identidade antes de ações sensíveis (trocar senha, excluir conta). */
export async function reauth(user: User, pass?: string) {
  if (isPasswordUser(user)) {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email!, pass ?? ''));
  } else {
    await reauthenticateWithPopup(user, google);
  }
}

export async function changePassword(user: User, current: string, next: string) {
  await reauth(user, current);
  await updatePassword(user, next);
}

/** LGPD: apaga todos os dados e a conta. */
export async function deleteAccount(user: User, pass?: string) {
  await reauth(user, pass);
  await wipeUserData(user.uid);
  await deleteUser(user);
}
