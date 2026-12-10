import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function classifyPropertyType(title: string, currentType?: string | null): string {
  const t = title.toLowerCase();

  if (/(\bap\b|\bapartamento|\bstudio|\bduplex|\btriplex|\bloft)/i.test(t)) {
    if (t.includes('cobertura')) return 'Cobertura';
    if (t.includes('studio')) return 'Studio';
    return 'Apartamento';
  }

  if (/(\bcobertura)/i.test(t)) {
    return 'Cobertura';
  }

  if (/(\bsobrado|\bsobrados)/i.test(t)) {
    return 'Sobrado';
  }

  if (/(\bcasa\b|\btérrea|\bterrea|\bsobrado)/i.test(t)) {
    return 'Casa';
  }

  if (/(\bterreno|\blote|\bchácara|\bchacara|\bsítio|\bsitio)/i.test(t)) {
    if (t.includes('lote')) return 'Lote';
    return 'Terreno';
  }

  if (/(\bsala\b|\bconjunto|\bescritório|\bescritorio|\boffice|\bclinic|\bclínica|\bclinica|\bponto comercial|\bcentro comercial|\bloja|\bgalpão|\bgalpao|\bprédio comercial|\bpredio comercial)/i.test(t)) {
    return 'Comercial';
  }

  if (/(\bflat)/i.test(t)) {
    return 'Flat';
  }

  if (currentType && currentType !== 'Outros') {
    return currentType;
  }

  return 'Outros';
}

async function main() {
  console.log('⚡ Categorizando perfeitamente os imóveis de "Outros"...');

  const properties = await prisma.property.findMany({
    select: {
      id: true,
      title: true,
      type: true,
    }
  });

  const updates: { id: string; type: string }[] = [];

  for (const prop of properties) {
    const newType = classifyPropertyType(prop.title, prop.type);
    if (newType !== prop.type) {
      updates.push({ id: prop.id, type: newType });
    }
  }

  console.log(`Encontrados ${updates.length} imóveis para reclassificar com alta precisão.`);

  if (updates.length > 0) {
    const BATCH_SIZE = 100;
    for (let i = 0; i < updates.length; i += BATCH_SIZE) {
      const batch = updates.slice(i, i + BATCH_SIZE);

      const valuesSql = batch.map(u => {
        const idEsc = `'${u.id.replace(/'/g, "''")}'`;
        const typeEsc = `'${u.type.replace(/'/g, "''")}'`;
        return `(${idEsc}, ${typeEsc})`;
      }).join(', ');

      const query = `
        UPDATE "Property" AS p
        SET "type" = v.type
        FROM (VALUES ${valuesSql}) AS v(id, type)
        WHERE p."id" = v.id;
      `;

      await prisma.$executeRawUnsafe(query);
    }
  }

  const finalTypes = await prisma.property.groupBy({
    by: ['type'],
    _count: { _all: true },
    orderBy: { _count: { type: 'desc' } }
  });

  console.log('\n================ DIVISÃO DE TIPOS APÓS AUDITORIA ================');
  console.log(finalTypes);
  console.log('==================================================================');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
