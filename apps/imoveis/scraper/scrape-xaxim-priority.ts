import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { PrismaClient } from '@prisma/client';

import { ZapImoveisScraper } from './sites/zapimoveis';
import { VivaRealScraper } from './sites/vivareal';
import { ImovelwebScraper } from './sites/imovelweb';
import { ChavesNaMaoScraper } from './sites/chavesnamao';
import { BaseScraper } from './sites/base';

chromium.use(StealthPlugin());
const prisma = new PrismaClient();

const scrapers: BaseScraper[] = [
  new ZapImoveisScraper(),
  new VivaRealScraper(),
  new ImovelwebScraper(),
  new ChavesNaMaoScraper(),
];

async function scrapeXaximPriority() {
  console.log('⚡ INICIANDO VARREDURA DE ALTA PRIORIDADE PARA O BAIRRO XAXIM NOS 4 PORTAIS...\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage();

  const targetLocation = 'pr+curitiba++xaxim';

  for (const scraper of scrapers) {
    console.log(`\n======================================================`);
    console.log(`📍 VARRENDO XAXIM NO PORTAL: ${scraper.siteName.toUpperCase()}`);
    console.log(`======================================================`);

    try {
      let totalFound = 0;
      await scraper.scrapeLocation(page, targetLocation, async (chunk) => {
        totalFound += chunk.length;
        console.log(`[${scraper.siteName}] Salvando batch de ${chunk.length} imóveis de Xaxim...`);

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

      console.log(`✅ [${scraper.siteName}] ${totalFound} imóveis salvos para o bairro Xaxim.`);
    } catch (error) {
      console.error(`❌ Erro ao fazer scrape de Xaxim no site ${scraper.siteName}:`, error);
    }
  }

  await browser.close();
  console.log('\n🎉 Varredura do bairro Xaxim finalizada com sucesso nos 4 portais!');
}

scrapeXaximPriority()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
