import { PrismaClient } from '@prisma/client';
import { normalizeCityName, cleanNeighborhoodName } from './city-utils';

const prisma = new PrismaClient();

// Re-export para manter compatibilidade com outros scripts que já importam daqui
export { normalizeCityName, cleanNeighborhoodName };


async function main() {
  console.log('Iniciando limpeza e padronização do banco de dados...');

  const properties = await prisma.property.findMany();
  console.log(`Total de imóveis encontrados: ${properties.length}`);

  let updatedCount = 0;

  for (const prop of properties) {
    const newCity = normalizeCityName(prop.city);
    const newNeighborhood = cleanNeighborhoodName(prop.neighborhood);

    if (newCity !== prop.city || newNeighborhood !== prop.neighborhood) {
      await prisma.property.update({
        where: { id: prop.id },
        data: {
          city: newCity,
          neighborhood: newNeighborhood,
        }
      });
      updatedCount++;
    }
  }

  console.log(`Concluído! ${updatedCount} imóveis foram atualizados com nomes de cidade e bairro limpos.`);
}

if (require.main === module) {
  main()
    .catch(console.error)
    .finally(() => prisma.$disconnect());
}
