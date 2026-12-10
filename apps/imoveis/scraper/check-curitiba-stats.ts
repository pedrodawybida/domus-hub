import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function run() {
  const total = await prisma.property.count({
    where: { city: { contains: 'Curitiba', mode: 'insensitive' }, active: true }
  });
  console.log('Total Curitiba:', total);

  const rows = await prisma.property.groupBy({
    by: ['neighborhood'],
    where: { city: { contains: 'Curitiba', mode: 'insensitive' }, active: true },
    _count: { id: true },
    orderBy: { _count: { id: 'asc' } }
  });

  console.log('\nPor bairro (crescente):');
  rows.forEach(r => console.log(`${r._count.id}\t${r.neighborhood ?? '(sem bairro)'}`));
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
