import { SimpleGrid, Text, Title } from '@mantine/core';
import { IconBuildingStore, IconSchool } from '@tabler/icons-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Marca } from '@/components/ui/Marca';
import classes from './escolher-area.module.css';

export const metadata: Metadata = { title: 'Escolher área' };

// Exemplo FICTÍCIO de pessoa com dois papéis (sócia da escola e professora)
const areas = [
  {
    href: '/painel',
    titulo: 'Gestão da escola',
    descricao: 'Alunos, turmas, matrículas e financeiro da Escola Ginga.',
    icone: IconBuildingStore,
  },
  {
    href: '/professor',
    titulo: 'Minhas turmas',
    descricao: 'Chamada, avisos e horários das suas aulas.',
    icone: IconSchool,
  },
];

export default function PaginaEscolherArea() {
  return (
    <div className={classes.pagina}>
      <Marca />
      <div className={classes.conteudo}>
        <Title order={2}>Para onde você quer ir?</Title>
        <Text c="dimmed" mt={4} mb="lg">
          Você tem mais de um papel. Dá para trocar a qualquer momento pelo botão &quot;Trocar
          área&quot;.
        </Text>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          {areas.map((area) => (
            <Link key={area.href} href={area.href} className={classes.cartao}>
              <area.icone size={28} stroke={1.5} className={classes.icone} />
              <Text fw={800} size="lg">
                {area.titulo}
              </Text>
              <Text size="sm" c="dimmed">
                {area.descricao}
              </Text>
            </Link>
          ))}
        </SimpleGrid>
      </div>
    </div>
  );
}
