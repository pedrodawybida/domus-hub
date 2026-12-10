import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { PrismaClient } from '@prisma/client';

import { ZapImoveisScraper } from './sites/zapimoveis';
import { VivaRealScraper } from './sites/vivareal';
import { ImovelwebScraper } from './sites/imovelweb';
import { ChavesNaMaoScraper } from './sites/chavesnamao';

chromium.use(StealthPlugin());

const prisma = new PrismaClient();

const ARAUCARIA_LOCATIONS = [
  'pr+araucaria',
  'pr+araucaria++centro',
  'pr+araucaria++barigui',
  'pr+araucaria++cachoeira',
  'pr+araucaria++campina-da-barra',
  'pr+araucaria++capela-velha',
  'pr+araucaria++chapada',
  'pr+araucaria++costeira',
  'pr+araucaria++estacao',
  'pr+araucaria++fazenda-velha',
  'pr+araucaria++iguacu',
  'pr+araucaria++porto-das-laranjeiras',
  'pr+araucaria++sabia',
  'pr+araucaria++thomaz-coelho',
  'pr+araucaria++tindiquera',
];

async function main() {
  console.log('🌲 Iniciando Raspagem Exclusiva & Massiva de ARAUCÁRIA nos 4 Portais...');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();

  const scrapers = [
    new ZapImoveisScraper(),
    new VivaRealScraper(),
    new ImovelwebScraper(),
    new ChavesNaMaoScraper(),
  ];

  for (const scraper of scrapers) {
    console.log(`\n================================`);
    console.log(`🔍 Raspando Araucária via: ${scraper.siteName.toUpperCase()}`);
    console.log(`================================`);

    for (const loc of ARAUCARIA_LOCATIONS) {
      console.log(`\n>>> Varrendo ${loc}...`);
      try {
        let count = 0;
        await scraper.scrapeLocation(page, loc, async (chunk) => {
          count += chunk.length;
          console.log(`[${scraper.siteName}] Salvando ${chunk.length} imóveis de Araucária...`);

          for (const prop of chunk) {
            // Garantir que a cidade seja salva como Araucária
            const finalCity = 'Araucária';
            await prisma.property.upsert({
              where: {
                sourceSite_sourceId: {
                  sourceSite: prop.sourceSite,
                  sourceId: prop.sourceId,
                }
              },
              update: {
                ...prop,
                city: finalCity,
                lastSeenAt: new Date(),
                active: true,
              },
              create: {
                ...prop,
                city: finalCity,
                lastSeenAt: new Date(),
                active: true,
              }
            });
          }
        });
        console.log(`✅ ${count} imóveis salvos de ${loc} via ${scraper.siteName}`);
      } catch (err) {
        console.error(`Erro ao raspar ${loc} no site ${scraper.siteName}:`, (err as Error).message);
      }
    }
  }

  await browser.close();

  const totalAraucaria = await prisma.property.count({
    where: { city: 'Araucária' }
  });

  console.log(`\n🎉 CONCLUÍDO! Total de imóveis de Araucária agora no banco: ${totalAraucaria}`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
