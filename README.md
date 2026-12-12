# Compasso

Sistema para escolas de dança (em construção).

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
