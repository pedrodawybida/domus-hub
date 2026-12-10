import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🔍 Buscando imóveis com descrição/título de outra cidade...\n');

  // Padrões que revelam que o imóvel é de fora da RMC na descrição ou título
  // Usamos expressões bem específicas para evitar falsos positivos
  const result = await prisma.$queryRaw<Array<{
    id: string;
    city: string;
    neighborhood: string;
    title: string;
    description: string;
    source_site: string;
    source_url: string;
    price: number;
    motivo: string;
  }>>`
    SELECT
      id,
      city,
      neighborhood,
      title,
      LEFT(description, 300) as description,
      "sourceSite" as source_site,
      "sourceUrl" as source_url,
      price,
      CASE
        -- São Paulo e região
        WHEN (description ILIKE '%localizado em são paulo%' OR description ILIKE '%localizado em sao paulo%'
           OR description ILIKE '%situado em são paulo%' OR description ILIKE '%situado em sao paulo%'
           OR description ILIKE '% são paulo - sp%' OR description ILIKE '% sao paulo - sp%'
           OR description ILIKE '%em são paulo/sp%' OR description ILIKE '%em sao paulo/sp%'
           OR description ILIKE '%bairro % são paulo%' OR description ILIKE '%, são paulo, sp%'
           OR description ILIKE '%cidade de são paulo%'
           OR title ILIKE '%são paulo%' OR title ILIKE '%sao paulo%'
        ) AND city NOT ILIKE '%são paulo%' AND city NOT ILIKE '%sao paulo%'
          THEN 'Descrição/título cita São Paulo'

        -- Rio de Janeiro
        WHEN (description ILIKE '%localizado no rio de janeiro%'
           OR description ILIKE '%rio de janeiro - rj%'
           OR description ILIKE '%rio de janeiro/rj%'
           OR description ILIKE '%, rio de janeiro,%'
           OR description ILIKE '%cidade do rio de janeiro%'
           OR title ILIKE '%rio de janeiro%'
        ) THEN 'Descrição/título cita Rio de Janeiro'

        -- Minas Gerais / BH
        WHEN (description ILIKE '%belo horizonte%' OR description ILIKE '%belo horizonte - mg%'
           OR title ILIKE '%belo horizonte%'
        ) THEN 'Descrição/título cita Belo Horizonte'

        -- Goiânia / DF / Brasília
        WHEN (description ILIKE '%goiania%' OR description ILIKE '%goiânia%'
           OR description ILIKE '%brasilia - df%' OR description ILIKE '%brasília - df%'
           OR title ILIKE '%goiânia%' OR title ILIKE '%brasília%'
        ) THEN 'Descrição/título cita Goiânia/Brasília'

        -- Florianópolis / SC
        WHEN (description ILIKE '%florianopolis%' OR description ILIKE '%florianópolis%'
           OR description ILIKE '% - sc%' AND description ILIKE '%florianop%'
           OR title ILIKE '%florianópolis%'
        ) THEN 'Descrição/título cita Florianópolis'

        -- Porto Alegre / RS
        WHEN (description ILIKE '%porto alegre%' OR description ILIKE '%porto alegre - rs%'
           OR title ILIKE '%porto alegre%'
        ) THEN 'Descrição/título cita Porto Alegre'

        -- Cidades PR fora RMC
        WHEN (description ILIKE '%em londrina%' OR description ILIKE '%londrina - pr%'
           OR description ILIKE '%londrina/pr%' OR title ILIKE '%em londrina%'
        ) THEN 'Descrição/título cita Londrina'

        WHEN (description ILIKE '%em maringá%' OR description ILIKE '%em maringa%'
           OR description ILIKE '%maringá - pr%' OR description ILIKE '%maringa - pr%'
           OR title ILIKE '%em maringá%'
        ) THEN 'Descrição/título cita Maringá'

        WHEN (description ILIKE '%ponta grossa - pr%' OR description ILIKE '%em ponta grossa%'
           OR title ILIKE '%ponta grossa%'
        ) THEN 'Descrição/título cita Ponta Grossa'

        WHEN (description ILIKE '%foz do iguacu%' OR description ILIKE '%foz do iguaçu%'
           OR title ILIKE '%foz do iguaçu%'
        ) THEN 'Descrição/título cita Foz do Iguaçu'

        WHEN (description ILIKE '%em cascavel%' OR description ILIKE '%cascavel - pr%'
           OR title ILIKE '%em cascavel%'
        ) THEN 'Descrição/título cita Cascavel'

        WHEN (description ILIKE '%em guaratuba%' AND city = 'Curitiba') THEN 'Descrição cita Guaratuba mas city=Curitiba'
        WHEN (description ILIKE '%em matinhos%' AND city = 'Curitiba') THEN 'Descrição cita Matinhos mas city=Curitiba'
        WHEN (description ILIKE '%em paranaguá%' AND city = 'Curitiba') THEN 'Descrição cita Paranaguá mas city=Curitiba'
        WHEN (description ILIKE '%em pontal do paraná%' AND city = 'Curitiba') THEN 'Descrição cita Pontal do Paraná mas city=Curitiba'

        -- Qualquer menção a outros estados (exceto PR) bem explícita
        WHEN (description ILIKE '%localizado em%' OR description ILIKE '%situada em%' OR description ILIKE '%situado em%')
          AND (
            description ILIKE '%/sp%' AND description NOT ILIKE '%pinhais%'
            OR description ILIKE '%/rj%'
            OR description ILIKE '%/mg%'
            OR description ILIKE '%/sc%'
            OR description ILIKE '%/rs%'
            OR description ILIKE '%/ba%'
            OR description ILIKE '%/go%'
          )
          AND city NOT IN ('São Paulo','Rio de Janeiro','Belo Horizonte','Florianópolis','Porto Alegre')
          THEN 'Localização explícita de outro estado na descrição'

        ELSE NULL
      END as motivo
    FROM "Property"
    WHERE active = true
      AND description IS NOT NULL
      AND description != ''
      AND (
        -- São Paulo
        (description ILIKE '%localizado em são paulo%' OR description ILIKE '%são paulo - sp%'
         OR description ILIKE '%, são paulo, sp%' OR description ILIKE '%cidade de são paulo%'
         OR title ILIKE '%são paulo%')
        OR
        -- Rio
        (description ILIKE '%rio de janeiro - rj%' OR description ILIKE '%rio de janeiro/rj%'
         OR title ILIKE '%rio de janeiro%')
        OR
        -- BH
        (description ILIKE '%belo horizonte%' OR title ILIKE '%belo horizonte%')
        OR
        -- Goiânia/Brasília
        (description ILIKE '%goiânia%' OR description ILIKE '%goiania%' OR description ILIKE '%brasilia - df%')
        OR
        -- Floripa
        (description ILIKE '%florianópolis%' OR description ILIKE '%florianopolis%')
        OR
        -- Porto Alegre
        (description ILIKE '%porto alegre%' OR title ILIKE '%porto alegre%')
        OR
        -- PR fora RMC
        (description ILIKE '%em londrina%' OR description ILIKE '%londrina - pr%')
        OR
        (description ILIKE '%em maringá%' OR description ILIKE '%maringá - pr%' OR description ILIKE '%maringa - pr%')
        OR
        (description ILIKE '%ponta grossa - pr%' OR title ILIKE '%ponta grossa%')
        OR
        (description ILIKE '%foz do iguaçu%' OR description ILIKE '%foz do iguacu%')
        OR
        (description ILIKE '%em cascavel%' OR description ILIKE '%cascavel - pr%')
        OR
        (description ILIKE '%em guaratuba%' AND city = 'Curitiba')
        OR
        (description ILIKE '%em matinhos%' AND city = 'Curitiba')
        OR
        (description ILIKE '%em paranaguá%' AND city = 'Curitiba')
      )
    ORDER BY city, source_site
  `;

  if (result.length === 0) {
    console.log('✅ Nenhum imóvel com cidade errada na descrição/título!');
    const total = await prisma.property.count();
    console.log(`📊 Total no banco: ${total.toLocaleString('pt-BR')}`);
    return;
  }

  console.log(`❌ ${result.length} imóveis suspeitos encontrados:\n`);

  // Agrupa por motivo
  const porMotivo: Record<string, typeof result> = {};
  result.forEach(p => {
    const m = p.motivo || 'outro';
    if (!porMotivo[m]) porMotivo[m] = [];
    porMotivo[m].push(p);
  });

  Object.entries(porMotivo)
    .sort((a, b) => b[1].length - a[1].length)
    .forEach(([motivo, items]) => {
      console.log(`\n📌 ${motivo} — ${items.length} imóvel(is)`);
      items.slice(0, 4).forEach(p => {
        const preco = p.price ? `R$ ${Number(p.price).toLocaleString('pt-BR')}` : 'sem preço';
        console.log(`\n   [${p.source_site}] city="${p.city}" | bairro="${p.neighborhood}" | ${preco}`);
        console.log(`   Título: ${p.title?.substring(0, 70)}`);
        console.log(`   Descrição: ${p.description?.substring(0, 200)}`);
        console.log(`   URL: ${p.source_url?.substring(0, 90)}`);
      });
      if (items.length > 4) console.log(`\n   ... e mais ${items.length - 4} imóveis`);
    });

  console.log(`\n${'═'.repeat(65)}`);
  console.log(`📋 Total a deletar: ${result.length}`);

  const ids = result.map(p => p.id);
  const deleted = await prisma.property.deleteMany({
    where: { id: { in: ids } }
  });

  console.log(`✅ ${deleted.count} imóveis deletados!`);

  const totalFinal = await prisma.property.count();
  console.log(`📊 Total no banco após limpeza: ${totalFinal.toLocaleString('pt-BR')}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
