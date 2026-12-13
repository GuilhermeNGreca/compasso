# Compasso

Sistema (SaaS) para **escolas de dança**:

- a escola organiza alunos, turmas, professores, matrículas e financeiro;
- alunos e responsáveis acessam um portal para ver mensalidades, horários e avisos;
- o dono do SaaS (admin da plataforma) acompanha as escolas cadastradas.

> Projeto em construção. Esta é a **fundação**: estrutura, banco, login e as primeiras telas com dados reais.

## O que já funciona

- Cadastro de escola (`/cadastro`) e login (`/entrar` e `/portal/entrar`).
- Uma pessoa com vários papéis escolhe a área (`/escolher-area`) e troca pelo botão **Trocar área**.
- Bloqueio de login: sem vínculo ativo, escola bloqueada ou aluno/responsável sem matrícula ativa.
- Troca obrigatória da senha provisória no primeiro acesso.
- **Painel**:
  - **início**: indicadores do mês (recebido separado entre escola e independentes), aulas de hoje com a situação da chamada e o que precisa de atenção (atrasos, reposições, turmas lotadas);
  - **avisos** para a escola toda ou para uma turma (o professor avisa as próprias turmas);
  - **leads e aulas experimentais**: funil de interessados (novo, contatado, aula experimental, virou aluno, perdido), aula experimental marcada numa turma com vaga (aparece na chamada) e "cadastrar como aluno" com os dados já preenchidos;
  - **alunos e responsáveis** (cadastro no mesmo formulário, irmãos, senha provisória, inativar);
  - **turmas e horários** (dono do dinheiro, capacidade, professor, arquivar);
  - **matrículas e planos** (matricular, trancar, destrancar, trocar de turma, cancelar, reativar com avisos);
  - **financeiro**: mensalidades do mês, atrasos com multa e juros, baixa manual, link de pagamento, receita separada (escola × independentes × total) e despesas;
  - **eventos** (espetáculos, workshops): participantes um a um ou a turma inteira; evento pago gera a cobrança de cada aluno no portal (com a divisão do professor independente, se for dele), despesas do evento, saldo e cancelamento;
  - **presença e reposições**: chamada de qualquer turma, créditos de reposição (falta gera crédito com validade e limite por mês), agendamento em turma da mesma modalidade e nível com vaga, e **dias sem aula** (feriados e recessos) no calendário;
  - **configurações** (dados da escola, modalidades e níveis, planos, regras, professores).
- **Portal**: mensalidades com o botão **Pagar** (valor do dia, com multa e juros), histórico de pagamentos, horários e avisos (o responsável vê todos os filhos).
- **Área do professor**: suas turmas (alunos, idade e observações de saúde) e **chamada** das últimas aulas. O **independente** vê também o próprio financeiro (sua parte, parte da escola, saldo), lança despesas, cria planos e **eventos** com alunos das turmas dele, e define multa e juros das turmas dele.
- **Admin**: lista de escolas com status e professores independentes usados/limite.

## Pré-requisitos

- [Node.js](https://nodejs.org) 22 ou mais novo (o projeto foi feito com o 26)
- [pnpm](https://pnpm.io) 12
- [PostgreSQL](https://www.postgresql.org) 18 rodando na sua máquina (porta 5432)

## Como rodar do zero

1. **Instale as dependências:**

   ```bash
   pnpm install
   ```

2. **Crie o arquivo de configuração local** copiando o exemplo:

   ```bash
   cp .env.example .env.local
   ```

   Abra o `.env.local` e preencha:
   - `DATABASE_URL`: troque `SENHA` pela senha do usuário `postgres`;
   - `BETTER_AUTH_SECRET`: um texto longo e aleatório (gere com `openssl rand -base64 32`);
   - `PAGAMENTOS_WEBHOOK_TOKEN`: outro texto aleatório;
   - `CRON_SECRET`: mais um texto aleatório (protege a tarefa diária de cobranças).

   O `.env.local` **nunca** vai para o Git.

3. **Crie o banco e as tabelas** (o banco `compasso` é criado automaticamente):

   ```bash
   pnpm db:migrate
   ```

4. **Preencha com dados de teste:**

   ```bash
   pnpm db:seed
   ```

5. **Rode o sistema** e abra http://localhost:3000:

   ```bash
   pnpm dev
   ```

## Pagamentos e cobranças no desenvolvimento

- **Provedor fake:** no desenvolvimento nada é cobrado de verdade. Em **Financeiro → Receber → Gerar link de pagamento**, o link abre uma página de teste (`/pagamento-teste/...`) com o botão **Pagar**. Ela envia o aviso de pagamento para o webhook (`/api/webhooks/pagamentos`), como o Asaas fará, e a cobrança fica paga sozinha.
- **Asaas sandbox** (ambiente de testes do Asaas, sem dinheiro de verdade): no `.env.local`, coloque `PAGAMENTOS_PROVEDOR="asaas"` e a chave em `ASAAS_API_KEY`, e reinicie o `pnpm dev`. O botão **Pagar** passa a criar a cobrança no Asaas (quem paga escolhe Pix, boleto ou cartão). Quem paga precisa ter **CPF** cadastrado (o do responsável; aluno adulto usa o CPF dele, no cadastro do aluno). Para voltar ao fake, deixe `PAGAMENTOS_PROVEDOR` vazio.
- **Split dos independentes:** em **Configurações → Professores**, cadastre a **carteira Asaas** (walletId) do independente. A cada cobrança das turmas e eventos dele, a parte do professor (o mesmo valor dos relatórios) vai direto para a carteira dele. Sem carteira, a divisão aparece só nos relatórios. Na conta Asaas da escola, o split precisa estar habilitado em **Integrações → Segurança → Habilitar Split**.
- **Webhook:** só aceita quem envia o token `PAGAMENTOS_WEBHOOK_TOKEN` no cabeçalho `x-webhook-token` (o Asaas envia em `asaas-access-token`: cadastre o mesmo token no webhook do Asaas). O mesmo aviso repetido não dá baixa em dobro. O Asaas só consegue avisar um endereço público, então a baixa automática pelo Asaas funciona quando o sistema estiver na internet (Vercel); no computador, use o fake.
- **Tarefa diária** (`/api/cron/cobrancas`): gera as mensalidades do mês (sem duplicar) e marca as atrasadas. Na Vercel ela roda sozinha (`vercel.json`). No desenvolvimento, use o botão **Gerar mensalidades** do Financeiro ou chame:

  ```bash
  curl -H "Authorization: Bearer SEU_CRON_SECRET" http://localhost:3000/api/cron/cobrancas
  ```

## Publicar na Vercel (versão de teste)

1. Na Vercel, **Add New → Project** e importe o repositório. Em **Environment Variables**, coloque só `BETTER_AUTH_SECRET` (um texto longo e aleatório) e clique em **Deploy**. O primeiro deploy falha por falta de banco: é esperado.
2. No projeto, **Storage → Create Database → Neon** (região São Paulo) e **Connect**. A Vercel cria `DATABASE_URL` e `DATABASE_URL_UNPOOLED` sozinha. Depois, **Deployments → ⋯ → Redeploy**: as migrações rodam no build (`vercel-build`).
3. (Opcional) Dados de teste: copie o `DATABASE_URL_UNPOOLED` em **Storage → Neon → .env.local** e rode `pnpm db:seed` com ele (apaga tudo antes!).

O endereço do site é descoberto sozinho (`VERCEL_PROJECT_PRODUCTION_URL`). Sem `PAGAMENTOS_PROVEDOR`, os pagamentos usam a página de teste.

## Logins de teste

Depois de rodar `pnpm db:seed`, todos os usuários abaixo usam a senha **`compasso123`**.

| Quem                                  | E-mail                       | Onde entra                   | O que testa                       |
| ------------------------------------- | ---------------------------- | ---------------------------- | --------------------------------- |
| Admin da plataforma                   | `admin@compasso.dev`         | `/entrar` → `/admin`         | Área do dono do SaaS              |
| Rafael (dono)                         | `rafael@escolaginga.com.br`  | `/entrar` → `/painel`        | Dono com uma área só              |
| Marina (sócia e professora)           | `marina@escolaginga.com.br`  | `/entrar` → `/escolher-area` | Pessoa com dois papéis            |
| Juliana (gestora)                     | `juliana@escolaginga.com.br` | `/entrar` → `/painel`        | Gestor                            |
| Carlos (professor contratado)         | `carlos@escolaginga.com.br`  | `/entrar` → `/professor`     | Menu sem financeiro               |
| Bianca (professora independente, 80%) | `bianca@escolaginga.com.br`  | `/entrar` → `/professor`     | Menu com financeiro               |
| Patrícia (responsável por 2 filhos)   | `patricia@exemplo.com`       | `/portal/entrar` → `/portal` | Responsável                       |
| Lucas (aluno)                         | `lucas@exemplo.com`          | `/portal/entrar`             | Senha provisória: obriga a trocar |
| Sofia (aluna com matrícula cancelada) | `sofia@exemplo.com`          | `/portal/entrar`             | Login bloqueado                   |
| Otávio (dono do Studio Passo Livre)   | `otavio@passolivre.com.br`   | `/entrar`                    | Segunda escola (isolamento)       |

O seed foi montado como se hoje fosse **12/12/2026**. Rodar `pnpm db:seed` de novo apaga os dados e cria tudo outra vez.

## Estrutura de pastas

```
src/
├── app/            → páginas e rotas (Next.js App Router)
│   ├── (site)/     → página inicial e cadastro da escola
│   ├── entrar/     → login da equipe
│   ├── escolher-area/
│   ├── trocar-senha/
│   ├── painel/     → gestão da escola (dono e gestor)
│   ├── professor/  → área do professor
│   ├── portal/     → alunos e responsáveis
│   ├── admin/      → admin da plataforma
│   └── api/        → login (Better Auth), webhooks e tarefas agendadas
├── modules/        → um módulo por assunto (alunos, turmas, financeiro...)
│   └── <assunto>/
│       ├── <assunto>.service.ts     → regras de negócio
│       ├── <assunto>.repository.ts  → leitura e gravação no banco
│       ├── <assunto>.schemas.ts     → validação de formulários (zod)
│       └── components/
├── components/     → componentes compartilhados (layouts e interface)
├── lib/            → login, conexão com o banco, datas e formatação
└── theme/          → tema do Mantine e CSS global
prisma/
├── schema.prisma   → modelo de dados
├── migrations/     → histórico de mudanças no banco
└── seed.ts         → dados de teste
```

O caminho de uma requisição é sempre:

```
Página / Server Action  →  Service  →  Repository  →  Prisma  →  PostgreSQL
```

As regras completas do projeto estão no [`CLAUDE.md`](CLAUDE.md).

## Comandos

| Comando            | O que faz                                                       |
| ------------------ | --------------------------------------------------------------- |
| `pnpm dev`         | Roda o sistema em http://localhost:3000                         |
| `pnpm build`       | Gera a versão de produção                                       |
| `pnpm lint`        | Confere qualidade e padrões do código                           |
| `pnpm typecheck`   | Confere os tipos do TypeScript                                  |
| `pnpm test`        | Roda os testes (Vitest). Alguns usam o banco: rode o seed antes |
| `pnpm format`      | Formata o código (Prettier)                                     |
| `pnpm db:migrate`  | Cria/aplica migrações do banco                                  |
| `pnpm db:generate` | Gera o código do Prisma (depois de mudar o schema)              |
| `pnpm db:seed`     | Apaga e preenche o banco com dados fictícios                    |
| `pnpm db:studio`   | Abre o Prisma Studio para ver os dados no navegador             |
