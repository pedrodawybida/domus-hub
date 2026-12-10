import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Remove (desativa) anúncios que não foram vistos nos últimos 3 dias
const DAYS_THRESHOLD = 3;

async function cleanup() {
  console.log(`Iniciando limpeza de anúncios inativos...`);

  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - DAYS_THRESHOLD);

  const result = await prisma.property.updateMany({
    where: {
      lastSeenAt: {
        lt: thresholdDate
      },
      active: true // Só atualiza os que estão ativos
    },
    data: {
      active: false
    }
  });

  console.log(`Sucesso: ${result.count} imóveis foram marcados como inativos porque saíram dos sites de origem.`);
}

cleanup()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
