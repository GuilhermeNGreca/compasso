import { Group, Text, Title } from '@mantine/core';
import { BotaoLink, TextoLink } from '@/components/ui/Links';
import { Marca } from '@/components/ui/Marca';
import classes from './inicio.module.css';

// Uma semana típica de escola de dança, para mostrar o mundo do produto
const grade = [
  {
    dia: 'Seg',
    aulas: [
      { hora: '18:00', nome: 'Ballet infantil', tom: 2 },
      { hora: '19:30', nome: 'Jazz', tom: 4 },
    ],
  },
  { dia: 'Ter', aulas: [{ hora: '19:00', nome: 'Dança de salão', tom: 6 }] },
  {
    dia: 'Qua',
    aulas: [
      { hora: '18:00', nome: 'Ballet infantil', tom: 2 },
      { hora: '19:30', nome: 'Jazz', tom: 4 },
    ],
  },
  {
    dia: 'Qui',
    aulas: [
      { hora: '19:00', nome: 'Dança de salão', tom: 6 },
      { hora: '20:30', nome: 'Forró', tom: 8 },
    ],
  },
  { dia: 'Sáb', aulas: [{ hora: '10:00', nome: 'Hip hop teen', tom: 7 }] },
];

export default function PaginaInicial() {
  return (
    <div className={classes.pagina}>
      <header className={classes.topo}>
        <Marca />
        <TextoLink href="/entrar" size="sm" fw={600}>
          Entrar
        </TextoLink>
      </header>

      <main className={classes.principal}>
        <section className={classes.texto}>
          <Title order={1} className={classes.titulo}>
            Sua escola de dança organizada, do primeiro passo ao espetáculo.
          </Title>
          <Text size="lg" c="gray.7" className={classes.apoio}>
            Turmas, matrículas, chamada e mensalidades em um só lugar. Alunos e responsáveis
            acompanham horários e pagam pelo celular.
          </Text>

          <BotaoLink href="/cadastro" size="lg" className={classes.botaoPrincipal}>
            Cadastrar minha escola
          </BotaoLink>

          <div className={classes.acessos}>
            <div>
              <Text size="sm" c="dimmed">
                Donos, gestores e professores
              </Text>
              <TextoLink href="/entrar" fw={700}>
                Entrar
              </TextoLink>
            </div>
            <div>
              <Text size="sm" c="dimmed">
                Alunos e responsáveis
              </Text>
              <TextoLink href="/portal/entrar" fw={700}>
                Área do aluno/responsável
              </TextoLink>
            </div>
          </div>
        </section>

        <section className={classes.grade} aria-label="Exemplo de grade semanal de aulas">
          {grade.map((coluna) => (
            <div key={coluna.dia} className={classes.coluna}>
              <Text fw={700} size="sm" className={classes.dia}>
                {coluna.dia}
              </Text>
              {coluna.aulas.map((aula) => (
                <div
                  key={aula.hora}
                  className={classes.aula}
                  style={{ ['--tom' as string]: `var(--mantine-color-violeta-${aula.tom})` }}
                  data-escuro={aula.tom >= 6 || undefined}
                >
                  <span className={classes.hora}>{aula.hora}</span>
                  <span className={classes.nomeAula}>{aula.nome}</span>
                </div>
              ))}
            </div>
          ))}
        </section>
      </main>

      <footer className={classes.rodape}>
        <Group justify="space-between">
          <Text size="sm" c="dimmed">
            Compasso, gestão para escolas de dança
          </Text>
        </Group>
      </footer>
    </div>
  );
}
