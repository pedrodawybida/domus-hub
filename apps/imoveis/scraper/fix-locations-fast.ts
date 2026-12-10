import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CITIES_LIST = [
  { key: 'sao-jose-dos-pinhais', name: 'São José dos Pinhais', regex: /s[aã]o\s*jos[eé]\s*dos\s*pinhais/i },
  { key: 'fazenda-rio-grande', name: 'Fazenda Rio Grande', regex: /fazenda\s*rio\s*grande/i },
  { key: 'almirante-tamandare', name: 'Almirante Tamandaré', regex: /almirante\s*tamandar[eé]/i },
  { key: 'campina-grande-do-sul', name: 'Campina Grande do Sul', regex: /campina\s*grande\s*do\s*sul/i },
  { key: 'rio-branco-do-sul', name: 'Rio Branco do Sul', regex: /rio\s*branco\s*do\s*sul/i },
  { key: 'bocaiuva-do-sul', name: 'Bocaiúva do Sul', regex: /bocai[uú]va\s*do\s*sul/i },
  { key: 'tijucas-do-sul', name: 'Tijucas do Sul', regex: /tijucas\s*do\s*sul/i },
  { key: 'agudos-do-sul', name: 'Agudos do Sul', regex: /agudos\s*do\s*sul/i },
  { key: 'tunas-do-parana', name: 'Tunas do Paraná', regex: /tunas\s*do\s*paran[aá]/i },
  { key: 'campo-do-tenente', name: 'Campo do Tenente', regex: /campo\s*do\s*tenente/i },
  { key: 'quatro-barras', name: 'Quatro Barras', regex: /quatro\s*barras/i },
  { key: 'campo-largo', name: 'Campo Largo', regex: /campo\s*largo/i },
  { key: 'campo-magro', name: 'Campo Magro', regex: /campo\s*magro/i },
  { key: 'balsa-nova', name: 'Balsa Nova', regex: /balsa\s*nova/i },
  { key: 'cerro-azul', name: 'Cerro Azul', regex: /cerro\s*azul/i },
  { key: 'rio-negro', name: 'Rio Negro', regex: /rio\s*negro/i },
  { key: 'araucaria', name: 'Araucária', regex: /arauc[aá]ria/i },
  { key: 'colombo', name: 'Colombo', regex: /colombo/i },
  { key: 'pinhais', name: 'Pinhais', regex: /pinhais/i },
  { key: 'piraquara', name: 'Piraquara', regex: /piraquara/i },
  { key: 'mandirituba', name: 'Mandirituba', regex: /mandirituba/i },
  { key: 'itaperucu', name: 'Itaperuçu', regex: /itaperu[cç]u/i },
  { key: 'contenda', name: 'Contenda', regex: /contenda/i },
  { key: 'quitandinha', name: 'Quitandinha', regex: /quitandinha/i },
  { key: 'curitiba', name: 'Curitiba', regex: /curitiba/i }
];

function cleanNeighborhood(raw?: string | null): string | null {
  if (!raw) return null;
  let s = raw.trim();

  // Se contiver "em " no meio (ex: "Condomínio Com Jardim em Bairro Alto"), pega o que vem após o último "em "
  if (/\bem\s+/i.test(s)) {
    const parts = s.split(/\bem\s+/i);
    s = parts[parts.length - 1].trim();
  }

  s = s.replace(/^em\s+/i, '');
  s = s.replace(/[\,\.\-\_\/]+$/g, '').trim();
  s = s.replace(/^[\,\.\-\_\/]+/g, '').trim();
  s = s.replace(/\s*-\s*(PR|SP|RJ|SC|RS|MG)$/i, '');

  for (const c of CITIES_LIST) {
    const reg = new RegExp(`\\s*[,\\-]?\\s*${c.regex.source}$`, 'i');
    s = s.replace(reg, '');
  }

  if (s.length <= 1 || s.length > 60) return null;
  if (/(\bquarto|\bvaga|\bbanheiro|\bsu[íi]te|\bcomprar|\bvenda|\baluguel|\b m²|\bm²|\bcondom[íi]nio|\bportaria|\belevador)/i.test(s)) {
    return null;
  }

  s = s.toLowerCase().split(/\s+/).map(word => {
    if (['de', 'da', 'do', 'das', 'dos', 'e', 'em'].includes(word)) return word;
    if (word === 'xv') return 'XV';
    return word.charAt(0).toUpperCase() + word.slice(1);
  }).join(' ');

  return s.charAt(0).toUpperCase() + s.slice(1);
}

function extractStreet(text?: string | null): string | null {
  if (!text) return null;
  const match = text.match(/(Rua|Avenida|Av\.|Alameda|Praça|Pr\.|Rodovia|Rod\.|Estrada)\s+([^,\.\n\d]+(?:\s+\d+)?)/i);
  if (match) {
    const street = match[0].trim();
    if (street.length > 5 && street.length < 80) {
      return street;
    }
  }
  return null;
}

function parseLocation(title: string, description: string | null, sourceUrl: string) {
  const fullText = `${title} ${description || ''} ${sourceUrl}`;

  let city: string = 'Curitiba';
  for (const c of CITIES_LIST) {
    if (c.regex.test(fullText)) {
      city = c.name;
      break;
    }
  }

  let rawNeighborhood: string | null = null;

  const emMatch = fullText.match(/em\s+([A-ZÀ-Úa-zà-ú0-9\s\-\']+?)(?:,\s*([A-ZÀ-Úa-zà-ú0-9\s\-]+)|$|\.|\n)/i);
  if (emMatch) {
    const candidate = emMatch[1].trim();
    const isCityName = CITIES_LIST.some(c => c.regex.test(candidate));
    if (!isCityName) {
      rawNeighborhood = candidate;
    }
  }

  if (!rawNeighborhood && sourceUrl) {
    try {
      const urlObj = new URL(sourceUrl);
      const pathname = urlObj.pathname;
      const slugMatch = pathname.match(/venda-[a-z0-9\-]+-id-/i) || pathname.match(/\/([a-z0-9\-]+)-id-/i);
      if (slugMatch) {
        const slug = slugMatch[1];
        const parts = slug.split('-');

        let cityIndex = -1;
        for (let i = 0; i < parts.length; i++) {
          const partCombo = parts.slice(i, i + 3).join(' ');
          for (const c of CITIES_LIST) {
            if (c.regex.test(partCombo) || c.regex.test(parts[i])) {
              cityIndex = i;
              city = c.name;
              break;
            }
          }
          if (cityIndex !== -1) break;
        }

        if (cityIndex > 0) {
          let candidatePart = parts[cityIndex - 1];
          if (candidatePart === 'pr' && cityIndex > 1) {
            candidatePart = parts[cityIndex - 2];
          }
          if (candidatePart && !/^\d+$/.test(candidatePart) && !['quartos', 'quarto', 'venda', 'imovel', 'imoveis', 'apartamento', 'casa', 'sobrados', 'sobrado', 'terreno', 'lote'].includes(candidatePart)) {
            rawNeighborhood = candidatePart.replace(/-/g, ' ');
          }
        }
      }
    } catch (e) {}
  }

  const neighborhood = cleanNeighborhood(rawNeighborhood);
  const street = extractStreet(description || title);

  return {
    city,
    neighborhood,
    street,
    state: 'PR'
  };
}

async function main() {
  console.log('⚡ Refining location data for all database properties...');

  const properties = await prisma.property.findMany({
    select: {
      id: true,
      title: true,
      description: true,
      sourceUrl: true,
      city: true,
      neighborhood: true,
      street: true,
      state: true,
    }
  });

  let cityFixCount = 0;
  let neighborhoodFixCount = 0;
  const updates: { id: string; city: string; neighborhood: string | null; street: string | null }[] = [];

  for (const prop of properties) {
    const loc = parseLocation(prop.title, prop.description, prop.sourceUrl);

    let changed = false;
    if (loc.city !== prop.city) {
      cityFixCount++;
      changed = true;
    }
    if (loc.neighborhood !== prop.neighborhood) {
      neighborhoodFixCount++;
      changed = true;
    }
    if (loc.street && !prop.street) {
      changed = true;
    }

    if (changed) {
      updates.push({
        id: prop.id,
        city: loc.city,
        neighborhood: loc.neighborhood,
        street: loc.street || prop.street || null,
      });
    }
  }

  console.log(`Calculated: ${updates.length} properties require refined updates.`);

  if (updates.length > 0) {
    const BATCH_SIZE = 100;
    for (let i = 0; i < updates.length; i += BATCH_SIZE) {
      const batch = updates.slice(i, i + BATCH_SIZE);

      const valuesSql = batch.map(u => {
        const idEsc = `'${u.id.replace(/'/g, "''")}'`;
        const cityEsc = `'${u.city.replace(/'/g, "''")}'`;
        const neighEsc = u.neighborhood ? `'${u.neighborhood.replace(/'/g, "''")}'` : 'NULL';
        const streetEsc = u.street ? `'${u.street.replace(/'/g, "''")}'` : 'NULL';
        return `(${idEsc}, ${cityEsc}, ${neighEsc}, ${streetEsc})`;
      }).join(', ');

      const query = `
        UPDATE "Property" AS p
        SET
          "city" = v.city,
          "neighborhood" = v.neighborhood,
          "street" = COALESCE(p."street", v.street)
        FROM (VALUES ${valuesSql}) AS v(id, city, neighborhood, street)
        WHERE p."id" = v.id;
      `;

      await prisma.$executeRawUnsafe(query);
    }
  }

  console.log('\n✅ REFINEMENT COMPLETE!');
  console.log(`Total properties analyzed: ${properties.length}`);
  console.log(`Total properties updated: ${updates.length}`);
  console.log(`Cities corrected: ${cityFixCount}`);
  console.log(`Neighborhoods refined: ${neighborhoodFixCount}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
