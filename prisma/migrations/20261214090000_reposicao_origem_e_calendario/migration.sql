-- AlterEnum
ALTER TYPE "StatusReposicao" ADD VALUE 'CANCELADA';

-- DropForeignKey
ALTER TABLE "reposicoes" DROP CONSTRAINT "reposicoes_presenca_falta_id_fkey";

-- AlterTable
ALTER TABLE "dias_sem_aula" ADD COLUMN     "arquivado_em" TIMESTAMPTZ;

-- AlterTable
ALTER TABLE "reposicoes" ADD COLUMN     "data_falta" DATE,
ADD COLUMN     "dia_sem_aula_id" TEXT,
ADD COLUMN     "turma_origem_id" TEXT,
ALTER COLUMN "presenca_falta_id" DROP NOT NULL;

-- Créditos que já existem: turma e data vêm da falta que os gerou
UPDATE "reposicoes" r
SET "turma_origem_id" = p."turma_id", "data_falta" = p."data"
FROM "presencas" p
WHERE p."id" = r."presenca_falta_id";

ALTER TABLE "reposicoes" ALTER COLUMN "data_falta" SET NOT NULL,
ALTER COLUMN "turma_origem_id" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "reposicoes_dia_sem_aula_id_turma_origem_id_aluno_id_key" ON "reposicoes"("dia_sem_aula_id", "turma_origem_id", "aluno_id");

-- AddForeignKey
ALTER TABLE "reposicoes" ADD CONSTRAINT "reposicoes_turma_origem_id_fkey" FOREIGN KEY ("turma_origem_id") REFERENCES "turmas"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reposicoes" ADD CONSTRAINT "reposicoes_presenca_falta_id_fkey" FOREIGN KEY ("presenca_falta_id") REFERENCES "presencas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reposicoes" ADD CONSTRAINT "reposicoes_dia_sem_aula_id_fkey" FOREIGN KEY ("dia_sem_aula_id") REFERENCES "dias_sem_aula"("id") ON DELETE SET NULL ON UPDATE CASCADE;

