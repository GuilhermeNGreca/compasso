# Prompt inicial — Fundação do Compasso

> Leia primeiro o `CLAUDE.md` na raiz desta pasta. As regras dele valem para tudo abaixo. Se algo aqui parecer conflitar com o `CLAUDE.md`, pare e pergunte.

## Contexto

Vamos criar a **fundação** do Compasso, um SaaS para escolas de dança. Nesta fase o objetivo é uma base sólida, simples e rodando localmente. As funcionalidades completas vêm depois, uma etapa por vez (veja o roteiro no fim).

A pasta `D:\Compasso` é a raiz do projeto. Ela já contém `CLAUDE.md`, `prompt-inicial.md` e um repositório Git. **Crie o projeto aqui mesmo, não numa subpasta**, sem apagar nem sobrescrever esses arquivos.

Ambiente já pronto: Node.js 26, pnpm 12, Git e PostgreSQL 18 (serviço local na porta 5432, usuário `postgres`).

## Regras desta execução

1. **Comece sem escrever código:** confirme a leitura do `CLAUDE.md`, confira as versões de Node, pnpm, Git e PostgreSQL, apresente o plano em tópicos curtos e **espere eu responder "pode seguir"**.
2. Execute **uma etapa por vez**. Ao fim de cada uma: `pnpm lint`, `pnpm typecheck`, `pnpm test`, commit, resumo curto, e **espere minha confirmação**.
3. Erros: explique e proponha a correção. Sem gambiarras.
4. Nada fora da stack do `CLAUDE.md`. **Sem Tailwind. Sem Docker.**

---

## Etapa 1 — Projeto base

1. Crie o projeto Next.js nesta pasta: TypeScript, App Router, `src/`, ESLint, alias `@/*`, **sem Tailwind**, com pnpm. Se o comando não aceitar pasta com arquivos, crie numa pasta temporária e mova, **avisando antes**.
2. Remova o conteúdo de exemplo do template.
3. Configure:
   - `tsconfig.json` com `strict: true` e `noUncheckedIndexedAccess: true`;
   - Prettier (aspas simples, ponto e vírgula, `printWidth` 100) integrado ao ESLint;
   - Vitest;
   - scripts: `dev`, `build`, `start`, `lint`, `typecheck`, `format`, `test`, `db:generate`, `db:migrate`, `db:seed`, `db:studio`.
4. `.gitignore` adequado para Next.js, incluindo `.env*.local`.
5. `.env.example` (só nomes e um comentário por variável):
   - `DATABASE_URL` — conexão com o PostgreSQL;
   - `BETTER_AUTH_SECRET` — segredo do login;
   - `BETTER_AUTH_URL` — endereço do sistema (http://localhost:3000);
   - `NEXT_PUBLIC_APP_URL`;
   - `PAGAMENTOS_WEBHOOK_TOKEN` — token secreto do webhook.
6. Crie o `.env.local` a partir do exemplo, **deixando a senha do banco para eu preencher**. Me diga exatamente onde colocá-la.

**Pronto quando:** `pnpm dev` abre uma página em branco sem erros; lint, typecheck e test passam.

---

## Etapa 2 — Mantine, tema e estrutura

1. Instale Mantine (`core`, `hooks`, `form`, `dates`, `notifications`), `dayjs`, `@tabler/icons-react`, `zod` e o PostCSS do Mantine (`postcss-preset-mantine`, `postcss-simple-vars`), seguindo a documentação oficial do Mantine para App Router.
2. `src/theme/theme.ts`: cor principal violeta, fonte Plus Jakarta Sans via `next/font/google`, `defaultRadius: 'md'`. Use a skill **frontend-design** para refinar a paleta e os detalhes, sempre dentro do Mantine.
3. `src/theme/global.css` com reset mínimo.
4. `src/app/layout.tsx`: `lang="pt-BR"`, `ColorSchemeScript`, `MantineProvider`, `Notifications`, `DatesProvider` com `pt-br`, metadados em português.
5. Crie a estrutura de pastas da seção 4 do `CLAUDE.md` (`.gitkeep` nas vazias).
6. `src/lib/format.ts`: `formatarMoeda(centavos)`, `formatarData(iso)` (DD/MM/AAAA, fuso São Paulo), `formatarTelefone`, `formatarCpf`, com testes no Vitest.

**Pronto quando:** um componente Mantine renderiza com o tema; testes do `format.ts` passam.

---

## Etapa 3 — Layouts e telas (sem dados reais)

Telas com dados fictícios e formulários **só visuais** (botões ainda não funcionam).

1. **Página inicial `/`:** nome do produto, frase curta, botão principal **"Cadastrar minha escola"**, e abaixo: **"Entrar"** (donos, gestores, professores) e **"Área do aluno/responsável"**.
2. **`/cadastro`:** formulário visual — nome da escola, nome do dono, e-mail, senha.
3. **`/entrar`** e **`/portal/entrar`:** formulários visuais de e-mail e senha.
4. **`/escolher-area`:** cartões "Gestão da escola" e "Minhas turmas" (exemplo de pessoa com dois papéis).
5. **`PainelShell`** (`/painel`): AppShell do Mantine, header 56px, navbar 220px que vira gaveta no celular, link ativo destacado, botão "Trocar área". Menu: Início, Alunos, Turmas, Matrículas, Financeiro, Presença, Leads, Eventos, Avisos, Configurações.
   - **Início:** 4 cartões (`StatCard`): Alunos ativos, Recebido no mês, Em atraso, Novos leads.
   - **Alunos:** tabela com busca por nome; colunas Nome, Turma, Vencimento, Status (Em dia/Em atraso/A vencer); legível no celular.
   - Demais páginas: placeholder.
6. **`ProfessorShell`** (`/professor`): menu Minhas turmas, Chamada, Avisos e — só para independente — Meu financeiro, Despesas, Eventos. Deixe um seletor fictício para alternar o tipo e ver os dois menus.
7. **`PortalShell`** (`/portal`): mobile first, header com nome da escola e navegação inferior: Início, Mensalidades, Horários, Avisos.
8. **`AdminShell`** (`/admin`): página com lista fictícia de escolas (nome, status, independentes usados/limite).

**Pronto quando:** todas as rotas abrem sem erro, menus funcionam no computador e em 360px, nenhum `any`.

---

## Etapa 4 — Prisma, modelo de dados e seed

1. Configure o Prisma (`prisma/schema.prisma`, `src/lib/prisma.ts` com instância única) apontando para `DATABASE_URL`.
2. Crie o schema seguindo a seção 6 do `CLAUDE.md`. **Antes de criar as migrações, me mostre o schema para revisão.**

| Model | Campos principais |
|---|---|
| `Usuario` (+ `Sessao`, `Conta`, `Verificacao`) | Tabelas do Better Auth, com campos extras: `ehAdminPlataforma`, `precisaTrocarSenha` |
| `Escola` | nome, slug (único), telefone, email, cidade, uf, status (`ATIVA`/`BLOQUEADA`), limiteIndependentes (padrão 3) |
| `Vinculo` | escolaId, usuarioId, papel (`DONO`/`GESTOR`/`PROFESSOR`/`ALUNO`/`RESPONSAVEL`), ativo — único por escola+usuário+papel |
| `Regras` | escolaId, professorDonoId (vazio = escola); multaAtiva, multaPercentual, jurosAtivo, jurosPercentualMes; reposicaoPrazoDias (30), reposicaoLimiteMes (2), reposicaoEmDiaSemAula (false) |
| `Professor` | escolaId, usuarioId, nome, telefone, tipo (`CONTRATADO`/`INDEPENDENTE`), percentualProfessor (0–100), ativo |
| `Modalidade` | escolaId, nome, descricao |
| `Nivel` | escolaId, modalidadeId, nome, ordem |
| `Turma` | escolaId, modalidadeId, nivelId, professorId, professorDonoId (vazio = escola), nome, capacidade, idadeMin, idadeMax, ativa |
| `HorarioTurma` | escolaId, turmaId, diaSemana (0–6), horaInicio, horaFim |
| `Responsavel` | escolaId, usuarioId (opcional), nome, cpf, email, telefone, ativo |
| `Aluno` | escolaId, usuarioId (opcional), responsavelId (opcional), nome, dataNascimento, email, telefone, observacoesSaude, status (`ATIVO`/`INATIVO`) |
| `Plano` | escolaId, professorDonoId, nome, valorCentavos, periodicidade (`MENSAL`/`TRIMESTRAL`/`SEMESTRAL`/`ANUAL`), ativo |
| `Matricula` | escolaId, alunoId, turmaId, planoId, valorCentavos (copiado do plano), descontoCentavos, diaVencimento (1–28), status (`ATIVA`/`TRANCADA`/`CANCELADA`), dataInicio, dataFim, motivoSaida, matriculaAnteriorId |
| `MatriculaHistorico` | escolaId, matriculaId, tipo (`CRIADA`/`TRANCADA`/`DESTRANCADA`/`TROCA_TURMA`/`CANCELADA`/`REATIVADA`), detalhes, feitoPorId, criadoEm |
| `Cobranca` | escolaId, alunoId, matriculaId (opcional), eventoId (opcional), professorDonoId, percentualProfessor (cópia do split), descricao, valorCentavos, descontoCentavos, multaCentavos, jurosCentavos, valorPagoCentavos, vencimento, status (`PENDENTE`/`PAGA`/`ATRASADA`/`CANCELADA`), pagoEm, metodo (`PIX`/`BOLETO`/`CARTAO`/`DINHEIRO`), idExterno, linkPagamento |
| `Despesa` | escolaId, professorDonoId, eventoId (opcional), descricao, categoria, valorCentavos, data |
| `DiaSemAula` | escolaId, data, tipo (`FERIADO`/`RECESSO`/`OUTRO`), descricao |
| `Presenca` | escolaId, turmaId, alunoId, data, situacao (`PRESENTE`/`FALTA`/`REPOSICAO`), registradoPorId — único por turma+aluno+data |
| `Reposicao` | escolaId, alunoId, presencaFaltaId, turmaDestinoId, dataAgendada, status (`DISPONIVEL`/`AGENDADA`/`USADA`/`EXPIRADA`), expiraEm |
| `Aviso` | escolaId, turmaId (opcional = escola toda), autorId, titulo, mensagem |
| `Lead` | escolaId, nome, telefone, email, modalidadeInteresse, origem, status (`NOVO`/`CONTATADO`/`AULA_EXPERIMENTAL`/`MATRICULADO`/`PERDIDO`), dataAulaExperimental, observacoes |
| `Evento` | escolaId, professorDonoId, nome, data, local, descricao |
| `EventoParticipante` | escolaId, eventoId, alunoId |
| `WebhookRecebido` | provedor, idExterno (único), payload, processadoEm — garante a idempotência |

3. Gere e aplique as migrações **no banco local**.
4. `prisma/seed.ts` com dados fictícios em português: escola "Escola Ginga" (`escola-ginga`) com 2 donos sócios (um também professor), 1 gestor, 1 professor contratado, 1 professor independente (80%), 3 modalidades com níveis, 5 turmas com horários (1 do independente), 25 alunos (alguns irmãos com o mesmo responsável), planos, matrículas (1 trancada, 1 cancelada), cobranças de 3 meses (algumas atrasadas), despesas, presenças, 1 feriado, leads, 1 evento. Mais uma segunda escola pequena, para testar o isolamento.
5. Teste provando que os Repositories **sempre filtram por `escolaId`** (dados da escola A não aparecem na B).

**Pronto quando:** migrações aplicadas, seed sem erro, teste de isolamento passa, `pnpm db:studio` mostra os dados.

---

## Etapa 5 — Autenticação (Better Auth)

1. Configure o Better Auth com o adaptador do Prisma (`src/lib/auth/`), login por e-mail e senha, e a rota `src/app/api/auth/[...all]/route.ts`.
2. **`/cadastro` funcional:** cria usuário + escola + vínculo `DONO` + `Regras` padrão, numa transação, e entra no painel.
3. **`/entrar` e `/portal/entrar` funcionais.** Após o login:
   - sem vínculo ativo ou escola bloqueada → bloqueia com mensagem clara;
   - aluno/responsável sem nenhuma matrícula ativa → bloqueia ("Seu acesso está inativo. Entre em contato com a escola.");
   - `precisaTrocarSenha` → força a troca antes de seguir;
   - um papel → vai direto; mais de um → `/escolher-area`.
4. Proteção de rotas (middleware + checagem no servidor): `/painel` só dono/gestor; `/professor` só professor; `/portal` só aluno/responsável; `/admin` só admin da plataforma.
5. Helpers em `src/lib/auth/sessao.ts`: `obterUsuarioAtual()`, `obterEscolaAtual()`, `exigirPapel(papeis)`.
6. Botões "Sair" e "Trocar área" funcionando.
7. Ajuste o seed com senhas de teste e liste os logins de teste no README.

**Pronto quando:** consigo cadastrar uma escola nova; entrar como dono, como sócio-professor (escolhendo a área), como professor independente, como responsável; um responsável **não** abre `/painel`; um aluno com matrícula cancelada é bloqueado.

---

## Etapa 6 — Telas com dados reais e README

1. Troque os dados fictícios das telas da Etapa 3 por dados reais (via Services): indicadores do painel, tabela de alunos, horários e mensalidades no portal (responsável vê todos os filhos; botão "Pagar" desabilitado com "Em breve").
2. `README.md` em português: visão geral, pré-requisitos, como rodar do zero, logins de teste, estrutura de pastas, comandos.

**Pronto quando:** os números batem com o seed e um responsável só vê os próprios filhos.

---

## Roteiro depois da fundação

Cada item vira um prompt próprio, detalhado na hora:

1. **Admin da plataforma:** listar, ativar e bloquear escolas, ajustar limite de independentes.
2. **Configurações da escola:** dados, modalidades, níveis, regras (multa, juros, reposição), professores (tipo e % do split), limite de independentes.
3. **Alunos e responsáveis:** cadastro no mesmo formulário, irmãos, inativar, senha provisória.
4. **Turmas e horários:** dono do dinheiro, capacidade, professor.
5. **Matrículas e planos:** matricular, trancar, destrancar, trocar de turma, cancelar, reativar (com avisos de débito e turma).
6. **Financeiro:** geração mensal das cobranças (cron), provedor de pagamentos fake + webhook idempotente, split, multa/juros, inadimplência, despesas, relatórios separados.
7. **Portal completo:** pagar (fake/sandbox), histórico.
8. **Área do professor:** turmas, chamada, financeiro do independente.
9. **Presença, calendário e reposição.**
10. **Avisos e dashboard.**
11. **Leads e aulas experimentais.**
12. **Eventos e espetáculos.**
13. **Asaas sandbox** no lugar do provedor fake.

**Lembre-se: comece só confirmando a leitura do `CLAUDE.md`, conferindo as ferramentas e apresentando o plano. Não escreva código antes de eu dizer "pode seguir".**
