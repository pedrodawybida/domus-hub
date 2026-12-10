import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { PrismaClient } from '@prisma/client';

import { ZapImoveisScraper } from './sites/zapimoveis';
import { VivaRealScraper } from './sites/vivareal';
import { ImovelwebScraper } from './sites/imovelweb';
import { ChavesNaMaoScraper } from './sites/chavesnamao';
import { BaseScraper } from './sites/base';

import { TARGET_LOCATIONS } from './locations';

// Ativando o modo invisibilidade no Playwright
chromium.use(StealthPlugin());

const prisma = new PrismaClient();

const scrapers: BaseScraper[] = [
  new ZapImoveisScraper(),
  new VivaRealScraper(),
  new ImovelwebScraper(),
  new ChavesNaMaoScraper(),
];

async function main() {
  console.log('🚀 Iniciando o motor de scraping multicanal (4 Grandes Portais em Carrossel)...');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });

  const page = await context.newPage();

  // Ordenação de localizações
  const sortedLocations = [...TARGET_LOCATIONS].sort((a, b) => {
    const isASaoJose = a.includes('sao-jose-dos-pinhais');
    const isBSaoJose = b.includes('sao-jose-dos-pinhais');
    if (isASaoJose && !isBSaoJose) return -1;
    if (!isASaoJose && isBSaoJose) return 1;
    return 0;
  });

  // Para CADA localização, varre OS 4 PORTAIS sequencialmente
  for (const targetLocation of sortedLocations) {
    console.log(`\n======================================================`);
    console.log(`📍 VARRENDO LOCALIZAÇÃO NOS 4 PORTAIS: ${targetLocation}`);
    console.log(`======================================================`);

    for (const scraper of scrapers) {
      console.log(`\n>>> Portal: ${scraper.siteName.toUpperCase()} [${targetLocation}]`);

      try {
        let totalFound = 0;

        await scraper.scrapeLocation(page, targetLocation, async (chunk) => {
          totalFound += chunk.length;
          console.log(`[${scraper.siteName}] Salvando ${chunk.length} imóveis de ${targetLocation}...`);

          for (const prop of chunk) {
            await prisma.property.upsert({
              where: {
                sourceSite_sourceId: {
                  sourceSite: prop.sourceSite,
                  sourceId: prop.sourceId,
                }
              },
              update: {
                ...prop,
                lastSeenAt: new Date(),
                active: true,
              },
              create: {
                ...prop,
                lastSeenAt: new Date(),
                active: true,
              },
            });
          }
        });

        console.log(`✅ [${scraper.siteName}] ${totalFound} imóveis salvos em ${targetLocation}.`);
      } catch (error) {
        console.error(`❌ Erro ao fazer scrape de ${targetLocation} no site ${scraper.siteName}:`, error);
      }
    }
  }

  await browser.close();
  console.log('🎉 Varredura completa em todos os portais!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
