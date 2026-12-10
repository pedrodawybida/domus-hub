import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function inspect() {
  console.log('--- Buscando imóveis do banco de dados ---');
  const count = await prisma.property.count();
  console.log(`Total de imóveis no banco: ${count}`);

  const sample = await prisma.property.findMany({
    take: 50,
  });

  console.log('\n--- Amostra dos primeiros 50 imóveis ---');
  for (const p of sample) {
    console.log(`ID: ${p.id} | Site: ${p.sourceSite} | Cidade: "${p.city}" | Bairro: "${p.neighborhood}" | RUA: "${p.street}"`);
    console.log(`  Título: ${p.title}`);
    console.log(`  Descrição: ${p.description?.substring(0, 150)}...`);
    console.log(`  URL: ${p.sourceUrl}`);
    console.log('----------------------------------------------------');
  }

  // Estatísticas de bairros e cidades nulas/vazias
  const missingCity = await prisma.property.count({ where: { OR: [{ city: null }, { city: '' }] } });
  const missingNeighborhood = await prisma.property.count({ where: { OR: [{ neighborhood: null }, { neighborhood: '' }] } });

  console.log(`\nImóveis sem cidade definida: ${missingCity}`);
  console.log(`Imóveis sem bairro definido: ${missingNeighborhood}`);
}

inspect()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
