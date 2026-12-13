-- AlterTable
ALTER TABLE "cobrancas" ADD COLUMN     "competencia" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "cobrancas_matricula_id_competencia_key" ON "cobrancas"("matricula_id", "competencia");

