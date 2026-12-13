import { redirect } from 'next/navigation';
import { exigirPapel } from '@/lib/auth/sessao';
import { buscarProfessorDoUsuario } from './professores.service';

/**
 * Para as páginas e ações da área do professor: exige o papel PROFESSOR e devolve
 * o cadastro de professor da pessoa nesta escola. Com `soIndependente`, quem é
 * contratado volta para o início da área (financeiro, despesas e planos são do independente).
 */
export async function exigirProfessor(opcoes: { soIndependente?: boolean } = {}) {
  const { usuario, escola } = await exigirPapel(['PROFESSOR']);
  const professor = await buscarProfessorDoUsuario(escola.id, usuario.id);
  if (!professor) redirect('/escolher-area');
  if (opcoes.soIndependente && professor.tipo !== 'INDEPENDENTE') redirect('/professor');
  return { usuario, escola, professor };
}
