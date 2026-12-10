import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Cidades válidas do projeto (Região Metropolitana de Curitiba)
const CIDADES_VALIDAS = [
  'Curitiba', 'São José dos Pinhais', 'Colombo', 'Pinhais',
  'Fazenda Rio Grande', 'Araucária', 'Almirante Tamandaré',
  'Piraquara', 'Campo Largo', 'Campina Grande do Sul',
  'Quatro Barras', 'Campo Magro', 'Mandirituba', 'Rio Branco do Sul',
  'Itaperuçu', 'Balsa Nova', 'Bocaiúva do Sul', 'Contenda',
  'Quitandinha', 'Tijucas do Sul', 'Agudos do Sul', 'Cerro Azul',
  'Doutor Ulysses', 'Lapa', 'Piên', 'Tunas do Paraná',
  'Campo do Tenente', 'Rio Negro',
  // Variações sem acento (por segurança)
  'Sao Jose dos Pinhais', 'Araucaria', 'Almirante Tamandare',
  'Itaperucu', 'Bocaiuva do Sul', 'Pien', 'Tunas do Parana',
];

async function main() {
  console.log('🧹 Iniciando limpeza do banco de dados...\n');

  // ─── 1. Deletar imóveis de cidades fora da região ───
  console.log('1️⃣  Buscando imóveis de cidades fora da Região Metropolitana de Curitiba...');
  const foraRegiao = await prisma.property.findMany({
    where: {
      NOT: {
        OR: CIDADES_VALIDAS.map(city => ({
          city: { equals: city, mode: 'insensitive' as const }
        }))
      }
    },
    select: { id: true, city: true, sourceSite: true }
  });

  if (foraRegiao.length > 0) {
    // Mostra resumo por cidade
    const cidadesContagem: Record<string, number> = {};
    foraRegiao.forEach(p => {
      const c = p.city || 'null';
      cidadesContagem[c] = (cidadesContagem[c] || 0) + 1;
    });
    console.log('  Cidades fora da região encontradas:');
    Object.entries(cidadesContagem)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .forEach(([city, count]) => console.log(`    - ${city}: ${count}`));

    const ids = foraRegiao.map(p => p.id);
    await prisma.property.deleteMany({ where: { id: { in: ids } } });
    console.log(`  ✅ ${foraRegiao.length} imóveis de outras cidades deletados\n`);
  } else {
    console.log('  ✅ Nenhum imóvel fora da região encontrado\n');
  }

  // ─── 2. Deletar imóveis sem preço ───
  console.log('2️⃣  Deletando imóveis sem preço ("Consultar preço")...');
  const semPreco = await prisma.property.deleteMany({ where: { price: null } });
  console.log(`  ✅ ${semPreco.count} imóveis sem preço deletados\n`);

  // ─── 3. Corrigir preços absurdos ───
  console.log('3️⃣  Identificando preços absurdos (> R$ 100 milhões ou < R$ 1.000)...');
  const precosAbsurdos = await prisma.property.findMany({
    where: {
      OR: [
        { price: { gt: 100_000_000 } }, // Mais de 100 milhões
        { price: { lt: 1_000, gt: 0 } }  // Menos de R$ 1.000 (claramente erro de parsing)
      ]
    },
    select: { id: true, price: true, title: true, sourceSite: true }
  });

  if (precosAbsurdos.length > 0) {
    console.log(`  Preços absurdos encontrados: ${precosAbsurdos.length}`);
    precosAbsurdos.slice(0, 10).forEach(p =>
      console.log(`    - ${p.sourceSite} | R$ ${p.price?.toLocaleString('pt-BR')} | "${p.title?.substring(0, 50)}"`)
    );

    // Deleta pois não tem como corrigir sem re-scrape
    const idsAbsurdos = precosAbsurdos.map(p => p.id);
    await prisma.property.deleteMany({ where: { id: { in: idsAbsurdos } } });
    console.log(`  ✅ ${precosAbsurdos.length} imóveis com preço inválido deletados\n`);
  } else {
    console.log('  ✅ Nenhum preço absurdo encontrado\n');
  }

  // ─── 4. Deletar imóveis sem imagem E com título genérico (lixo total) ───
  console.log('4️⃣  Deletando imóveis sem imagem com título inútil...');
  const lixoTotal = await prisma.property.deleteMany({
    where: {
      images: { equals: [] },
      OR: [
        { title: { contains: 'R$', mode: 'insensitive' } }, // Título é o preço (bug de parsing)
        { title: { contains: 'Consultar', mode: 'insensitive' } },
        { title: { equals: '' } },
      ]
    }
  });
  console.log(`  ✅ ${lixoTotal.count} imóveis lixo deletados\n`);

  // ─── 5. Relatório final ───
  const total = await prisma.property.count();
  const porPortal = await prisma.property.groupBy({
    by: ['sourceSite'],
    _count: true,
    orderBy: { _count: { sourceSite: 'desc' } }
  });
  const porCidade = await prisma.property.groupBy({
    by: ['city'],
    _count: true,
    orderBy: { _count: { city: 'desc' } },
    take: 8
  });
  const semImagemRestantes = await prisma.property.count({ where: { images: { equals: [] } } });

  console.log('═'.repeat(50));
  console.log('📊 BANCO APÓS LIMPEZA:');
  console.log(`  Total de imóveis: ${total.toLocaleString('pt-BR')}`);
  console.log(`  Sem imagem restantes: ${semImagemRestantes} (mostram placeholder)`);
  console.log('\n  Por portal:');
  porPortal.forEach(p => console.log(`    ${p.sourceSite}: ${p._count}`));
  console.log('\n  Por cidade (top 8):');
  porCidade.forEach(p => console.log(`    ${p.city}: ${p._count}`));
  console.log('═'.repeat(50));
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
