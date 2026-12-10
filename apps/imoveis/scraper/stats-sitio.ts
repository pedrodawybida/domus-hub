import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();

async function run() {
  // Busca por bairro OU título
  const sitio = await prisma.property.findMany({
    where: {
      OR: [
        { neighborhood: { contains: 'Sitio Cercado', mode: 'insensitive' } },
        { neighborhood: { contains: 'Sítio Cercado', mode: 'insensitive' } },
        { title: { contains: 'Sitio Cercado', mode: 'insensitive' } },
        { title: { contains: 'Sítio Cercado', mode: 'insensitive' } },
      ]
    },
    select: { sourceSite: true, type: true, neighborhood: true }
  });

  console.log('=== SÍTIO CERCADO ===');
  console.log('Total geral:', sitio.length);

  // Casas e Sobrados
  const casas = sitio.filter(p =>
    /^casa$/i.test(p.type || '') ||
    /^sobrado$/i.test(p.type || '')
  );
  console.log('\nCasas:', sitio.filter(p => /^casa$/i.test(p.type || '')).length);
  console.log('Sobrados:', sitio.filter(p => /^sobrado$/i.test(p.type || '')).length);
  console.log('Casas + Sobrados (total residencial horizontal):', casas.length);

  console.log('\n--- Por portal ---');
  const bySite: Record<string, number> = {};
  sitio.forEach(p => { bySite[p.sourceSite] = (bySite[p.sourceSite] || 0) + 1; });
  Object.entries(bySite).forEach(([k, v]) => console.log(`  ${k}: ${v}`));

  console.log('\n--- Por tipo ---');
  const byType: Record<string, number> = {};
  sitio.forEach(p => { const t = p.type || 'sem tipo'; byType[t] = (byType[t] || 0) + 1; });
  Object.entries(byType).sort((a,b) => (b[1] as number)-(a[1] as number)).forEach(([k, v]) => console.log(`  ${k}: ${v}`));
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
