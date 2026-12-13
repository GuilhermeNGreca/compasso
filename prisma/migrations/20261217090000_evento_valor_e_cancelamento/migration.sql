-- AlterTable
ALTER TABLE "eventos" ADD COLUMN     "cancelado_em" TIMESTAMPTZ,
ADD COLUMN     "valor_centavos" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "vencimento" DATE;

-- AlterTable
ALTER TABLE "eventos_participantes" ADD COLUMN     "removido_em" TIMESTAMPTZ;

