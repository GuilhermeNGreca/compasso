# CLAUDE.md — Compasso

> Regras permanentes do projeto. Valem para **toda** tarefa. Se um pedido parecer conflitar com este arquivo, siga este arquivo e avise no resumo.

## 1. O que é o projeto

**Compasso** (nome provisório) é um SaaS para **escolas de dança**:

- a escola organiza alunos, turmas, professores, matrículas e financeiro;
- alunos e responsáveis acessam um portal para ver e pagar mensalidades, horários e avisos;
- o dono do SaaS (admin da plataforma) gerencia as escolas cadastradas.

**Prioridade número 1: simplicidade.** O código deve ser fácil de ler e entender por alguém que está aprendendo. Na dúvida entre "elegante" e "simples", escolha o simples.

## 2. Como trabalhar

1. Trabalhe **uma etapa por vez**, mas **siga direto para a próxima** sem pedir confirmação. Só pergunte ao usuário quando precisar de um **dado dele** (senha, conta, nome real, preferência pessoal etc.).
2. Ao fim de cada etapa: rode `pnpm lint`, `pnpm typecheck` e `pnpm test`, corrija tudo, faça um commit e mostre um resumo curto (o que fez, arquivos principais, como testar).
3. Se um comando falhar, **não contorne com gambiarra**: explique o erro e proponha a correção.
4. **Não instale nada fora da stack** (seção 3). Pacotes de apoio da própria stack (ex.: plugins de ESLint, adaptadores) podem ser instalados direto, citando no resumo.
5. **Não crie funcionalidades que não foram pedidas.**
6. Explique em **português simples**. O usuário está aprendendo: evite jargão sem explicação.
7. Nunca coloque senhas, chaves ou tokens no código nem em commits. Use `.env.local` (fora do Git).

## 3. Stack

| Camada | Tecnologia |
|---|---|
| Aplicação (telas + backend) | **Next.js** (App Router) + **TypeScript** — um projeto só |
| Gerenciador de pacotes | **pnpm** |
| Banco de dados | **PostgreSQL 18** (local no desenvolvimento, Neon em produção) |
| Acesso ao banco | **Prisma** |
| Login | **Better Auth** (e-mail e senha) |
| Visual | **Mantine** + CSS Modules (`*.module.css`) |
| Ícones | `@tabler/icons-react` |
| Datas | `dayjs` (locale `pt-br`, fuso `America/Sao_Paulo`) |
| Testes | **Vitest** |
| Pagamentos | **Asaas** com split — no desenvolvimento, **provedor fake** |
| Hospedagem (futuro) | Vercel + Neon |

### Proibido

- **NÃO usar Tailwind CSS** — nem instalar, nem usar classes utilitárias do Tailwind. Se uma skill ou exemplo sugerir Tailwind, adapte para Mantine + CSS Modules.
- **NÃO usar Docker.**
- Não usar: microsserviços, NestJS, Redis/filas, monorepo, Clean Architecture/Hexagonal/DDD/CQRS, RLS do Postgres, `any` no TypeScript.

### Skill de design

Use a skill **frontend-design** para decisões visuais (cores, tipografia, espaçamento, hierarquia), sempre implementando com **Mantine** e **CSS Modules**.

## 4. Arquitetura

**Monólito modular em camadas.**

```
Página / Server Action / Rota de API  →  Service  →  Repository  →  Prisma  →  PostgreSQL
           (src/app)                     (regras)     (banco)
```

### Regras das camadas

1. **Páginas e rotas nunca acessam o Prisma diretamente.** Sempre chamam um Service.
2. **Regras de negócio ficam só no Service.**
3. **Repository só lê e grava no banco.** Sem regra de negócio.
4. Um módulo pode chamar o **Service** de outro módulo, **nunca o Repository** de outro módulo.
5. **Toda consulta filtra por `escolaId`** (multi-tenant). O `escolaId` vem da sessão, nunca de um campo enviado pelo usuário.

### Estrutura de pastas

```
src/
├── app/
│   ├── (site)/            → "/" página inicial e "/cadastro" (cadastro da escola)
│   ├── entrar/            → login de donos, gestores e professores
│   ├── escolher-area/     → escolha de área quando a pessoa tem mais de um papel
│   ├── painel/            → gestão da escola (donos e gestores)
│   ├── professor/         → área do professor (contratado ou independente)
│   ├── portal/            → alunos e responsáveis (inclui /portal/entrar)
│   ├── admin/             → admin da plataforma (dono do SaaS)
│   └── api/
│       ├── auth/[...all]/ → rotas do Better Auth
│       ├── webhooks/pagamentos/
│       └── cron/          → tarefas agendadas (ex.: gerar mensalidades)
├── modules/               → um módulo por assunto
│   └── <assunto>/
│       ├── <assunto>.service.ts
│       ├── <assunto>.repository.ts
│       ├── <assunto>.schemas.ts   → validação de formulários (zod)
│       └── components/            → componentes só deste módulo
├── components/            → componentes compartilhados (layout, ui)
├── lib/                   → auth, prisma client, format, pagamentos
└── theme/                 → tema do Mantine e CSS global
prisma/
├── schema.prisma
└── seed.ts
```

Módulos previstos: `escolas`, `usuarios`, `professores`, `alunos`, `turmas`, `matriculas`, `financeiro`, `pagamentos`, `presencas`, `reposicoes`, `calendario`, `avisos`, `leads`, `eventos`, `dashboard`, `plataforma`.

## 5. Padrões de código

- TypeScript com `strict: true` e `noUncheckedIndexedAccess: true`. **Nenhum `any`.**
- Prettier: aspas simples, ponto e vírgula, `printWidth` 100.
- Nomes em **português** para domínio (`aluno`, `matricula`, `cobranca`), sem acentos no código.
- Componentes React em PascalCase; funções e variáveis em camelCase.
- Server Components por padrão; `'use client'` só quando precisar de interação.
- Validação de dados de formulário com **zod** no Service ou na Server Action.
- Formatação sempre via `src/lib/format.ts` (`formatarMoeda`, `formatarData`, `formatarTelefone`, `formatarCpf`).
- Funções pequenas e com nomes claros. Comentários só onde a regra de negócio não é óbvia.

## 6. Banco de dados (Prisma)

- Models em PascalCase singular (`Aluno`), tabelas em snake_case plural via `@@map("alunos")`, campos em camelCase com `@map("snake_case")`.
- IDs: `String @id @default(uuid())`.
- Toda tabela de negócio tem `escolaId`, `criadoEm`, `atualizadoEm`. Índice em `escolaId`.
- **Nunca apagar** registros de negócio: use status (`INATIVO`, `CANCELADA`) ou `arquivadoEm`.
- **Dinheiro sempre em centavos** (`Int`), campos terminados em `Centavos`.
- Percentuais como inteiro de 0 a 100 (ou em pontos-base quando precisar de casas decimais).
- Datas com horário: `DateTime @db.Timestamptz`. Datas sem horário (vencimento, nascimento): `DateTime @db.Date`.
- Enums do Prisma para status e papéis.

## 7. Acesso: uma pessoa, vários papéis

- Cada pessoa tem **um único login** (e-mail e senha, Better Auth).
- Papéis por escola (tabela de vínculos): `DONO` (vários sócios permitidos), `GESTOR`, `PROFESSOR`, `ALUNO`, `RESPONSAVEL`.
- Professor tem tipo: `CONTRATADO` ou `INDEPENDENTE`.
- Admin da plataforma: marcação no usuário, acesso a `/admin`.
- Com mais de um papel, a pessoa escolhe a área após o login (`/escolher-area`) e há um botão **"Trocar área"** sempre visível.
- **Só a escola se cadastra sozinha** (`/cadastro`). Professores, alunos e responsáveis são cadastrados pela escola com **senha provisória**, trocada no primeiro acesso.
- Login bloqueado quando: a pessoa não tem vínculo ativo; a escola está bloqueada; ou (aluno/responsável) não há **nenhuma matrícula ativa** ligada a ela (própria ou de um filho).

| Área | Quem | O que vê |
|---|---|---|
| `/painel` | Dono, gestor | Tudo da escola, inclusive financeiro de cada independente e totais |
| `/professor` | Contratado | Suas turmas, chamada, avisos |
| `/professor` | Independente | O mesmo + seu financeiro, despesas, planos e eventos |
| `/portal` | Aluno, responsável | Mensalidades, pagamento, horários, avisos (responsável vê todos os filhos) |
| `/admin` | Admin da plataforma | Escolas, status, limites de plano |

## 8. Regras de negócio

### Dono do dinheiro e split
- Todo registro financeiro tem um **dono do dinheiro**: a **escola** (`professorDonoId` vazio) ou um **professor independente** (`professorDonoId` preenchido).
- Turmas, planos, eventos e despesas pertencem a quem os criou; cobranças herdam da turma/evento.
- Cada independente tem um **percentual do professor** (0–100) definido pela escola; o resto fica com a escola. Vale para mensalidades e eventos.
- Só a **escola** e os **independentes** lançam despesas. O contratado não.
- Relatórios mostram receita **separada**: escola × independentes × total movimentado.
- Plano da escola no SaaS tem **limite de professores independentes** (padrão 3).

### Mensalidades
- **Sem valor proporcional:** o primeiro mês é cobrado cheio.
- **Multa e juros são opcionais**, configurados pela escola e por cada independente. O contratado segue a escola.
- O valor da matrícula é **copiado do plano** no momento da matrícula/reativação.

### Ciclo da matrícula
- Status: `ATIVA`, `TRANCADA`, `CANCELADA`. Toda mudança gera um registro de histórico (criada, trancada, destrancada, troca de turma, cancelada, reativada).
- Trancada ou cancelada: para de gerar mensalidades.
- **Cadastro de aluno/responsável nunca é apagado**, só fica inativo.
- **Reativar** cria uma **nova matrícula ligada à anterior**, pré-preenchida e editável, com o **preço atual** do plano.
- Ao reativar, **avisar** se há débito antigo e se a turma não existe mais ou está lotada.

### Reposição (padrões configuráveis por escola e por independente)
- Falta registrada na chamada gera **crédito de reposição**.
- Validade: **30 dias**. Limite: **2 por mês** por aluno.
- Repor em turma da **mesma modalidade e nível**, com vaga, e do **mesmo dono do dinheiro**.
- Dia sem aula do calendário (feriado/recesso) **não gera** crédito (configurável).
- Agendada pelo gestor; na chamada da turma de destino o aluno aparece como "reposição".

### Pagamentos
- Interface `ProvedorPagamentos` em `src/lib/pagamentos/`, com implementação **fake** no desenvolvimento e **Asaas** depois.
- Webhook valida um token secreto e é **idempotente** (o mesmo aviso de pagamento duas vezes não dá baixa em dobro).
- Nunca guardar dados de cartão.

## 9. Visual

- Mantine com tema em `src/theme/theme.ts`: cor principal **violeta**, fonte **Plus Jakarta Sans** (`next/font/google`), `defaultRadius: 'md'`.
- Cores de status: verde = em dia/paga, vermelho = em atraso, amarelo = a vencer/pendente.
- **Mobile first** no portal; painel responsivo (menu vira gaveta no celular). Testar em 360px de largura.
- Textos da interface em português do Brasil.

## 10. Fora do escopo por enquanto

Lembretes de cobrança, recibos, nota fiscal, termos/LGPD, WhatsApp, cobrança do SaaS às escolas, site de vendas completo, PWA, testes E2E, Docker.

## 11. Comandos

| Comando | O que faz |
|---|---|
| `pnpm dev` | Roda o sistema em http://localhost:3000 |
| `pnpm lint` | Confere qualidade e padrões do código |
| `pnpm typecheck` | Confere os tipos do TypeScript |
| `pnpm test` | Roda os testes (Vitest) |
| `pnpm format` | Formata o código (Prettier) |
| `pnpm db:migrate` | Cria/aplica migrações do banco |
| `pnpm db:seed` | Preenche o banco com dados fictícios |
| `pnpm db:studio` | Abre o Prisma Studio no navegador |
