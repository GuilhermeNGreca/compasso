-- AlterTable
ALTER TABLE "leads" ADD COLUMN     "aluno_id" TEXT,
ADD COLUMN     "motivo_perda" TEXT,
ADD COLUMN     "turma_experimental_id" TEXT;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_turma_experimental_id_fkey" FOREIGN KEY ("turma_experimental_id") REFERENCES "turmas"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "leads" ADD CONSTRAINT "leads_aluno_id_fkey" FOREIGN KEY ("aluno_id") REFERENCES "alunos"("id") ON DELETE SET NULL ON UPDATE CASCADE;

