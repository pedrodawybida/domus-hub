import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const araucariaProps = await prisma.property.findMany({
    where: {
      OR: [
        { city: { contains: 'araucaria', mode: 'insensitive' } },
        { city: { contains: 'araucária', mode: 'insensitive' } },
        { title: { contains: 'araucaria', mode: 'insensitive' } },
        { title: { contains: 'araucária', mode: 'insensitive' } },
      ]
    },
    take: 10,
    select: { id: true, city: true, title: true, neighborhood: true }
  });
  console.log('Exemplo de imóveis em Araucária no banco:');
  console.log(JSON.stringify(araucariaProps, null, 2));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
