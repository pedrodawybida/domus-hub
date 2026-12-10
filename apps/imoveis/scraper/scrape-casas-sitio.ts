/**
 * Scraper dedicado: Casas e Sobrados no Sítio Cercado
 * Usa URLs específicas por tipo em cada portal para máxima cobertura.
 * Prioridade: Casas e Sobrados até R$ 500.000.
 */
import { chromium } from 'playwright';
import { PrismaClient } from '@prisma/client';
import * as cheerio from 'cheerio';

const prisma = new PrismaClient();
const MAX_PAGES = 10;

// ─── URLs específicas por portal e tipo ────────────────────────────────────
const TARGETS = [
  // ZapImóveis — casas no sítio cercado
  {
    portal: 'zapimoveis',
    tipo: 'Casa',
    pages: (p: number) => `https://www.zapimoveis.com.br/venda/casas/pr+curitiba++sitio-cercado/?pagina=${p}`,
  },
  // ZapImóveis — sobrados no sítio cercado
  {
    portal: 'zapimoveis',
    tipo: 'Sobrado',
    pages: (p: number) => `https://www.zapimoveis.com.br/venda/sobrados/pr+curitiba++sitio-cercado/?pagina=${p}`,
  },
  // ImovelWeb — casas
  {
    portal: 'imovelweb',
    tipo: 'Casa',
    pages: (p: number) =>
      p === 1
        ? 'https://www.imovelweb.com.br/casas-venda-curitiba-sitio-cercado.html'
        : `https://www.imovelweb.com.br/casas-venda-curitiba-sitio-cercado-pagina-${p}.html`,
  },
  // ImovelWeb — sobrados/casas (termo mais amplo)
  {
    portal: 'imovelweb',
    tipo: 'Sobrado',
    pages: (p: number) =>
      p === 1
        ? 'https://www.imovelweb.com.br/sobrados-venda-curitiba-sitio-cercado.html'
        : `https://www.imovelweb.com.br/sobrados-venda-curitiba-sitio-cercado-pagina-${p}.html`,
  },
  // VivaReal — casas
  {
    portal: 'vivareal',
    tipo: 'Casa',
    pages: (p: number) =>
      `https://www.vivareal.com.br/venda/pr/curitiba/bairros/sitio-cercado/casa_residencial/?pagina=${p}`,
  },
  // VivaReal — sobrados
  {
    portal: 'vivareal',
    tipo: 'Sobrado',
    pages: (p: number) =>
      `https://www.vivareal.com.br/venda/pr/curitiba/bairros/sitio-cercado/sobrado_residencial/?pagina=${p}`,
  },
  // Chaves na Mão — casas
  {
    portal: 'chavesnamao',
    tipo: 'Casa',
    pages: (p: number) =>
      p === 1
        ? 'https://www.chavesnamao.com.br/casas-a-venda/pr-curitiba/sitio-cercado/'
        : `https://www.chavesnamao.com.br/casas-a-venda/pr-curitiba/sitio-cercado/?pagina=${p}`,
  },
];

// ─── Extratores genéricos ───────────────────────────────────────────────────

function extractZap(html: string, tipo: string) {
  const $ = cheerio.load(html);
  const results: any[] = [];
  const seen = new Set<string>();

  $('a[href*="/imovel/"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    if (!href.includes('/imovel/')) return;
    const url = href.startsWith('http') ? href : `https://www.zapimoveis.com.br${href}`;
    const idMatch = url.match(/\/(\d+)(?:\?|$)/);
    if (!idMatch) return;
    const sourceId = idMatch[1];
    if (seen.has(sourceId)) return;
    seen.add(sourceId);

    const card = $(el).closest('article, section, div[data-id]');
    const title = card.find('h2, h3, [class*="title"]').first().text().trim() || `${tipo} Sítio Cercado`;
    const priceText = card.find('[class*="price"]').first().text().replace(/\D/g, '');
    const price = priceText ? parseInt(priceText) : undefined;
    const areaText = card.text().match(/(\d+)\s*m²/)?.[1];
    const area = areaText ? parseInt(areaText) : undefined;
    const bedrooms = card.text().match(/(\d+)\s*quarto/i)?.[1];
    const bathrooms = card.text().match(/(\d+)\s*banheiro/i)?.[1];
    const parking = card.text().match(/(\d+)\s*vaga/i)?.[1];

    const cardText = card.text().toLowerCase();
    if (cardText.includes('umbará') || cardText.includes('umbara') || cardText.includes('hauer') || cardText.includes('pinheirinho')) return;

    results.push({
      sourceId,
      sourceSite: 'zapimoveis',
      sourceUrl: url,
      title: title.substring(0, 200) || `${tipo} à venda - Sítio Cercado`,
      type: tipo,
      price: price && price > 10000 ? price : undefined,
      area: area,
      bedrooms: bedrooms ? parseInt(bedrooms) : undefined,
      bathrooms: bathrooms ? parseInt(bathrooms) : undefined,
      parkingSpaces: parking ? parseInt(parking) : undefined,
      neighborhood: 'Sítio Cercado',
      city: 'Curitiba',
      state: 'PR',
      active: true,
    });
  });

  return results;
}

function extractImovelweb(html: string, tipo: string) {
  const $ = cheerio.load(html);
  const results: any[] = [];
  const seen = new Set<string>();

  $('a[href*="/propriedades/"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    if (!href.includes('.html')) return;
    const url = href.startsWith('http') ? href : `https://www.imovelweb.com.br${href}`;
    const idMatch = url.match(/-(\d{7,})\./);
    if (!idMatch) return;
    const sourceId = idMatch[1];
    if (seen.has(sourceId)) return;
    seen.add(sourceId);

    const card = $(el).closest('div[class*="postingCard"], div[data-id], article');
    const title = card.find('h2, h3, [class*="title"]').first().text().trim() || `${tipo} Sítio Cercado`;
    const priceText = card.find('[class*="price"], [class*="Price"]').first().text().replace(/\D/g, '');
    const price = priceText ? parseInt(priceText) : undefined;
    const text = card.text();
    const areaText = text.match(/(\d+)\s*m²/)?.[1];
    const bedrooms = text.match(/(\d+)\s*quarto/i)?.[1];
    const bathrooms = text.match(/(\d+)\s*banheiro/i)?.[1];
    const parking = text.match(/(\d+)\s*vaga/i)?.[1];

    const cardText = card.text().toLowerCase();
    if (cardText.includes('umbará') || cardText.includes('umbara') || cardText.includes('hauer') || cardText.includes('pinheirinho')) return;

    results.push({
      sourceId,
      sourceSite: 'imovelweb',
      sourceUrl: url,
      title: title.substring(0, 200) || `${tipo} à venda - Sítio Cercado`,
      type: tipo,
      price: price && price > 10000 ? price : undefined,
      area: areaText ? parseInt(areaText) : undefined,
      bedrooms: bedrooms ? parseInt(bedrooms) : undefined,
      bathrooms: bathrooms ? parseInt(bathrooms) : undefined,
      parkingSpaces: parking ? parseInt(parking) : undefined,
      neighborhood: 'Sítio Cercado',
      city: 'Curitiba',
      state: 'PR',
      active: true,
    });
  });

  return results;
}

function extractVivareal(html: string, tipo: string) {
  const $ = cheerio.load(html);
  const results: any[] = [];
  const seen = new Set<string>();

  $('a[href*="/imovel/"][href*="id-"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    const url = href.startsWith('http') ? href : `https://www.vivareal.com.br${href}`;
    const idMatch = url.match(/id-(\d+)/);
    if (!idMatch) return;
    const sourceId = idMatch[1];
    if (seen.has(sourceId)) return;
    seen.add(sourceId);

    const card = $(el).closest('article, [class*="property-card"]');
    const title = card.find('h2, h3, [class*="title"]').first().text().trim() || `${tipo} Sítio Cercado`;
    const priceText = card.find('[class*="price"]').first().text().replace(/\D/g, '');
    const price = priceText ? parseInt(priceText) : undefined;
    const text = card.text();
    const areaText = text.match(/(\d+)\s*m²/)?.[1];
    const bedrooms = text.match(/(\d+)\s*quarto/i)?.[1];
    const bathrooms = text.match(/(\d+)\s*banheiro/i)?.[1];
    const parking = text.match(/(\d+)\s*vaga/i)?.[1];

    const cardText = card.text().toLowerCase();
    if (cardText.includes('umbará') || cardText.includes('umbara') || cardText.includes('hauer') || cardText.includes('pinheirinho')) return;

    results.push({
      sourceId,
      sourceSite: 'vivareal',
      sourceUrl: url,
      title: title.substring(0, 200) || `${tipo} à venda - Sítio Cercado`,
      type: tipo,
      price: price && price > 10000 ? price : undefined,
      area: areaText ? parseInt(areaText) : undefined,
      bedrooms: bedrooms ? parseInt(bedrooms) : undefined,
      bathrooms: bathrooms ? parseInt(bathrooms) : undefined,
      parkingSpaces: parking ? parseInt(parking) : undefined,
      neighborhood: 'Sítio Cercado',
      city: 'Curitiba',
      state: 'PR',
      active: true,
    });
  });

  return results;
}

function extractChavesnamao(html: string, tipo: string) {
  const $ = cheerio.load(html);
  const results: any[] = [];
  const seen = new Set<string>();

  $('a[href*="/imovel/"]').each((_, el) => {
    const href = $(el).attr('href') || '';
    if (!href.match(/\/id-\d+/)) return;
    const url = href.startsWith('http') ? href : `https://www.chavesnamao.com.br${href}`;
    const idMatch = url.match(/\/id-(\d+)/);
    if (!idMatch) return;
    const sourceId = idMatch[1];
    if (seen.has(sourceId)) return;
    seen.add(sourceId);

    const card = $(el).closest('article, div[class*="card"], li');
    const title = card.find('h2, h3, [class*="title"]').first().text().trim() || `${tipo} Sítio Cercado`;
    const priceText = card.find('[class*="price"]').first().text().replace(/\D/g, '');
    const price = priceText ? parseInt(priceText) : undefined;
    const text = card.text();
    const areaText = text.match(/(\d+)\s*m²/)?.[1];
    const bedrooms = text.match(/(\d+)\s*quarto/i)?.[1];
    const bathrooms = text.match(/(\d+)\s*banheiro/i)?.[1];
    const parking = text.match(/(\d+)\s*vaga/i)?.[1];

    const cardText = card.text().toLowerCase();
    if (cardText.includes('umbará') || cardText.includes('umbara') || cardText.includes('hauer') || cardText.includes('pinheirinho')) return;

    results.push({
      sourceId,
      sourceSite: 'chavesnamao',
      sourceUrl: url,
      title: title.substring(0, 200) || `${tipo} à venda - Sítio Cercado`,
      type: tipo,
      price: price && price > 10000 ? price : undefined,
      area: areaText ? parseInt(areaText) : undefined,
      bedrooms: bedrooms ? parseInt(bedrooms) : undefined,
      bathrooms: bathrooms ? parseInt(bathrooms) : undefined,
      parkingSpaces: parking ? parseInt(parking) : undefined,
      neighborhood: 'Sítio Cercado',
      city: 'Curitiba',
      state: 'PR',
      active: true,
    });
  });

  return results;
}

function getExtractor(portal: string) {
  if (portal === 'zapimoveis') return extractZap;
  if (portal === 'imovelweb') return extractImovelweb;
  if (portal === 'vivareal') return extractVivareal;
  return extractChavesnamao;
}

async function saveProperties(props: any[], label: string) {
  if (props.length === 0) return;
  let saved = 0;
  for (const prop of props) {
    try {
      await prisma.property.upsert({
        where: { sourceSite_sourceId: { sourceId: prop.sourceId, sourceSite: prop.sourceSite } },
        update: {
          title: prop.title,
          type: prop.type,
          price: prop.price,
          area: prop.area,
          bedrooms: prop.bedrooms,
          bathrooms: prop.bathrooms,
          parkingSpaces: prop.parkingSpaces,
          neighborhood: prop.neighborhood,
          active: true,
        },
        create: prop,
      });
      saved++;
    } catch (_) {}
  }
  console.log(`  ✅ ${label}: ${saved}/${props.length} salvos`);
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
  console.log('🏠 INICIANDO SCRAPE DEDICADO — CASAS & SOBRADOS — SÍTIO CERCADO');
  console.log('📌 Prioridade: imóveis até R$ 500.000\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 },
    locale: 'pt-BR',
  });

  let totalSaved = 0;
  const globalStats: Record<string, number> = {};

  for (const target of TARGETS) {
    const label = `[${target.portal.toUpperCase()} / ${target.tipo}]`;
    console.log(`\n══════════════════════════════════════`);
    console.log(`📍 ${label}`);
    console.log(`══════════════════════════════════════`);

    const page = await context.newPage();
    const extractor = getExtractor(target.portal);
    const seenGlobal = new Set<string>();
    let portalSaved = 0;

    for (let p = 1; p <= MAX_PAGES; p++) {
      const url = target.pages(p);
      console.log(`  Página ${p}/${MAX_PAGES}: ${url}`);

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 40000 });
        await page.waitForTimeout(3000);

        // Rolagem para carregar lazy load
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
        await page.waitForTimeout(1000);
        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
        await page.waitForTimeout(1000);
      } catch (e) {
        console.log(`  ⚠️  Timeout na página ${p}, pulando...`);
        break;
      }

      const html = await page.content();
      const raw = extractor(html, target.tipo);

      // Deduplica globalmente no target atual
      const fresh = raw.filter(r => {
        if (seenGlobal.has(r.sourceId)) return false;
        seenGlobal.add(r.sourceId);
        return true;
      });

      console.log(`  → ${fresh.length} imóveis novos encontrados`);

      if (fresh.length === 0) {
        console.log(`  🏁 Sem mais resultados, encerrando paginação.`);
        break;
      }

      await saveProperties(fresh, `${target.tipo} p.${p}`);
      portalSaved += fresh.length;
    }

    await page.close();
    globalStats[`${target.portal}/${target.tipo}`] = portalSaved;
    totalSaved += portalSaved;
    console.log(`\n  📊 ${label}: ${portalSaved} imóveis salvos`);
  }

  await browser.close();
  await prisma.$disconnect();

  // ─── Contagem final ────────────────────────────────────────────────────
  console.log('\n\n══════════════════════════════════════');
  console.log('📊 RESULTADO FINAL');
  console.log('══════════════════════════════════════');

  const all = await prisma.property.findMany({
    where: {
      neighborhood: { contains: 'Sitio Cercado', mode: 'insensitive' },
      OR: [
        { type: { equals: 'Casa', mode: 'insensitive' } },
        { type: { equals: 'Sobrado', mode: 'insensitive' } },
      ]
    },
    select: { type: true, price: true }
  });

  const ate500k = all.filter(p => p.price && p.price <= 500000).length;
  const semPreco = all.filter(p => !p.price).length;

  console.log(`Total Casas + Sobrados no banco: ${all.length}`);
  console.log(`  → Até R$ 500.000: ${ate500k}`);
  console.log(`  → Sem preço: ${semPreco}`);
  console.log('\nPor portal/tipo:');
  Object.entries(globalStats).forEach(([k, v]) => console.log(`  ${k}: ${v} novos`));
}

main().catch(console.error);
