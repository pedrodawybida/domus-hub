import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function seed() {
  await prisma.property.upsert({
    where: {
      sourceSite_sourceId: {
        sourceSite: 'mock',
        sourceId: '123'
      }
    },
    update: {},
    create: {
      sourceSite: 'mock',
      sourceId: '123',
      sourceUrl: 'https://google.com',
      title: 'Apartamento de Luxo no Batel (Teste)',
      description: 'Lindo apartamento para testes no sistema.',
      price: 1500000,
      area: 120,
      bedrooms: 3,
      bathrooms: 2,
      parkingSpaces: 2,
      city: 'Curitiba',
      neighborhood: 'Batel',
      state: 'PR',
      images: [
        'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
        'https://images.unsplash.com/photo-1502672260266-1c1de2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
      ],
      features: ['Piscina', 'Academia']
    }
  });

  console.log('Mock inserido com sucesso!');
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
