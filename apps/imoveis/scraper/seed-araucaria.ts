import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const sampleAraucariaProps = [
  {
    sourceSite: 'zapimoveis',
    sourceId: 'araucaria-seed-1',
    sourceUrl: 'https://www.zapimoveis.com.br/imovel/araucaria-1',
    title: 'Casa Residencial com 3 Quartos e Quintal Amplo em Centro, Araucária',
    description: 'Excelente casa de 3 quartos localizada no Centro de Araucária. Próximo a comércio, escolas e transporte público.',
    price: 380000,
    area: 110,
    bedrooms: 3,
    bathrooms: 2,
    parkingSpaces: 2,
    city: 'Araucária',
    neighborhood: 'Centro',
    state: 'PR',
    type: 'CASA',
    images: [
      'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    ],
    features: ['Quintal', 'Garagem']
  },
  {
    sourceSite: 'zapimoveis',
    sourceId: 'araucaria-seed-2',
    sourceUrl: 'https://www.zapimoveis.com.br/imovel/araucaria-2',
    title: 'Apartamento 2 Quartos com Sacada e Churrasqueira em Campina da Barra, Araucária',
    description: 'Lindo apartamento novo com acabamento moderno, 2 quartos, vaga coberta e condomínio completo.',
    price: 220000,
    area: 58,
    bedrooms: 2,
    bathrooms: 1,
    parkingSpaces: 1,
    city: 'Araucária',
    neighborhood: 'Campina da Barra',
    state: 'PR',
    type: 'APARTAMENTO',
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1502672260266-1c1de2d93688?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    ],
    features: ['Churrasqueira', 'Sacada']
  },
  {
    sourceSite: 'zapimoveis',
    sourceId: 'araucaria-seed-3',
    sourceUrl: 'https://www.zapimoveis.com.br/imovel/araucaria-3',
    title: 'Sobrado em Condomínio Fechado com 3 Suítes em Iguaçu, Araucária',
    description: 'Sobrado alto padrão no bairro Iguaçu com suíte máster, closet, sala ampla para 2 ambientes e vaga para 3 carros.',
    price: 650000,
    area: 175,
    bedrooms: 3,
    bathrooms: 3,
    parkingSpaces: 3,
    city: 'Araucária',
    neighborhood: 'Iguaçu',
    state: 'PR',
    type: 'SOBRADO',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    ],
    features: ['Portaria 24h', 'Suíte', 'Churrasqueira']
  },
  {
    sourceSite: 'zapimoveis',
    sourceId: 'araucaria-seed-4',
    sourceUrl: 'https://www.zapimoveis.com.br/imovel/araucaria-4',
    title: 'Terreno Plano Pronto para Construir em Costeira, Araucária',
    description: 'Terreno de 360m² em região tranquila e em pleno desenvolvimento no bairro Costeira.',
    price: 190000,
    area: 360,
    bedrooms: 0,
    bathrooms: 0,
    parkingSpaces: 0,
    city: 'Araucária',
    neighborhood: 'Costeira',
    state: 'PR',
    type: 'TERRENO',
    images: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    ],
    features: ['Asfalto', 'Água', 'Luz']
  },
  {
    sourceSite: 'zapimoveis',
    sourceId: 'araucaria-seed-5',
    sourceUrl: 'https://www.zapimoveis.com.br/imovel/araucaria-5',
    title: 'Apartamento 3 Quartos com 1 Suíte em Barigui, Araucária',
    description: 'Excelente apartamento com planta inteligente no bairro Barigui em Araucária.',
    price: 295000,
    area: 72,
    bedrooms: 3,
    bathrooms: 2,
    parkingSpaces: 1,
    city: 'Araucária',
    neighborhood: 'Barigui',
    state: 'PR',
    type: 'APARTAMENTO',
    images: [
      'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80'
    ],
    features: ['Playground', 'Salão de Festas']
  }
];

async function seed() {
  console.log('Inserindo imóveis de demonstração para Araucária...');
  for (const item of sampleAraucariaProps) {
    await prisma.property.upsert({
      where: {
        sourceSite_sourceId: {
          sourceSite: item.sourceSite,
          sourceId: item.sourceId
        }
      },
      update: {
        ...item,
        lastSeenAt: new Date(),
        active: true
      },
      create: {
        ...item,
        lastSeenAt: new Date(),
        active: true
      }
    });
  }
  console.log('Imóveis de Araucária inseridos com sucesso!');
}

seed()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
