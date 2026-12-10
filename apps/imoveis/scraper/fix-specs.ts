import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function extractSpecsFromTitle(title: string) {
  // Regex para achar números seguidos de métricas comuns
  const areaMatch = title.match(/(\d+)\s*m²/i);
  const bedroomMatch = title.match(/(\d+)\s*quarto/i) || title.match(/(\d+)\s*dormit/i);
  const bathroomMatch = title.match(/(\d+)\s*banheiro/i) || title.match(/(\d+)\s*suíte/i);
  const parkingMatch = title.match(/(\d+)\s*vaga/i);
  const neighborhoodMatch = title.match(/em\s+(.+?),\s*(Curitiba|São Paulo|Rio de Janeiro|PR|SP|RJ)/i);

  let typeMatch = null;
  if (title.match(/apartamento|apto/i)) typeMatch = 'APARTAMENTO';
  else if (title.match(/casa/i)) typeMatch = 'CASA';
  else if (title.match(/sobrado/i)) typeMatch = 'SOBRADO';
  else if (title.match(/lote|terreno/i)) typeMatch = 'TERRENO';
  else if (title.match(/comercial|sala|loja|galpão|galpao/i)) typeMatch = 'COMERCIAL';

  return {
    area: areaMatch ? parseInt(areaMatch[1]) : null,
    bedrooms: bedroomMatch ? parseInt(bedroomMatch[1]) : null,
    bathrooms: bathroomMatch ? parseInt(bathroomMatch[1]) : null,
    parkingSpaces: parkingMatch ? parseInt(parkingMatch[1]) : null,
    neighborhood: neighborhoodMatch ? neighborhoodMatch[1].trim() : null,
    type: typeMatch,
  };
}

async function fix() {
  console.log('Buscando propriedades para corrigir bairros e specs...');
  const properties = await prisma.property.findMany({
    where: { sourceSite: 'zapimoveis' }
  });

  console.log(`Encontradas ${properties.length} propriedades. Extraindo...`);

  let count = 0;
  for (const prop of properties) {
    const specs = extractSpecsFromTitle(prop.title);

    // Atualiza se encontrou algo novo que estava faltando
    if (specs.area || specs.bedrooms || specs.bathrooms || specs.parkingSpaces || specs.neighborhood || specs.type) {
      await prisma.property.update({
        where: { id: prop.id },
        data: {
          area: prop.area || specs.area,
          bedrooms: prop.bedrooms || specs.bedrooms,
          bathrooms: prop.bathrooms || specs.bathrooms,
          parkingSpaces: prop.parkingSpaces || specs.parkingSpaces,
          neighborhood: prop.neighborhood || specs.neighborhood,
          type: prop.type || specs.type,
        }
      });
      count++;
    }
  }

  console.log(`${count} propriedades corrigidas com sucesso!`);
}

fix()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
