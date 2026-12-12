import { SimpleGrid, Text, Title, UnstyledButton } from '@mantine/core';
import {
  IconBuildingStore,
  IconSchool,
  IconShieldCog,
  IconUser,
  type Icon,
} from '@tabler/icons-react';
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Marca } from '@/components/ui/Marca';
import { obterUsuarioAtual } from '@/lib/auth/sessao';
import { BotaoSair } from '@/modules/usuarios/components/BotaoSair';
import { escolherArea } from '@/modules/usuarios/usuarios.actions';
import { listarAcessos, type Area } from '@/modules/usuarios/usuarios.service';
import classes from './escolher-area.module.css';

export const metadata: Metadata = { title: 'Escolher área' };

const DESCRICAO: Record<Area, { titulo: string; descricao: string; icone: Icon }> = {
  painel: {
    titulo: 'Gestão da escola',
    descricao: 'Alunos, turmas, matrículas e financeiro.',
    icone: IconBuildingStore,
  },
  professor: {
    titulo: 'Minhas turmas',
    descricao: 'Chamada, avisos e horários das suas aulas.',
    icone: IconSchool,
  },
  portal: {
    titulo: 'Área do aluno',
    descricao: 'Mensalidades, horários e avisos.',
    icone: IconUser,
  },
  admin: {
    titulo: 'Admin da plataforma',
    descricao: 'Escolas cadastradas no Compasso.',
    icone: IconShieldCog,
  },
};

export default async function PaginaEscolherArea() {
  const usuario = await obterUsuarioAtual();
  if (!usuario) redirect('/entrar');
  if (usuario.precisaTrocarSenha) redirect('/trocar-senha');

  const { acessos, motivoBloqueio } = await listarAcessos(usuario);

  return (
    <div className={classes.pagina}>
      <div className={classes.topo}>
        <Marca />
        <BotaoSair />
      </div>
      <div className={classes.conteudo}>
        <Title order={2}>Para onde você quer ir?</Title>
        <Text c="dimmed" mt={4} mb="lg">
          {acessos.length > 1
            ? 'Você tem mais de um papel. Dá para trocar a qualquer momento pelo botão "Trocar área".'
            : (motivoBloqueio ?? 'Escolha a área para continuar.')}
        </Text>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {acessos.map((acesso) => {
            const info = DESCRICAO[acesso.area];
            return (
              <form key={`${acesso.area}-${acesso.escolaId}`} action={escolherArea}>
                <input type="hidden" name="area" value={acesso.area} />
                <input type="hidden" name="escolaId" value={acesso.escolaId ?? ''} />
                <UnstyledButton type="submit" className={classes.cartao}>
                  <info.icone size={28} stroke={1.5} className={classes.icone} />
                  <Text fw={800} size="lg">
                    {info.titulo}
                  </Text>
                  <Text size="sm" c="dimmed">
                    {acesso.escolaNome ? `${acesso.escolaNome}: ` : ''}
                    {info.descricao}
                  </Text>
                </UnstyledButton>
              </form>
            );
          })}
        </SimpleGrid>
      </div>
    </div>
  );
}
