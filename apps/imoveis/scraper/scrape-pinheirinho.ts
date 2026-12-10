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

async function scrapePinheirinho() {
  console.log('⚡ INICIANDO VARREDURA DE ALTA PRIORIDADE PARA PINHEIRINHO NOS 4 PORTAIS...\n');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage();

  const targetLocation = 'pr+curitiba++pinheirinho';

  let grandTotalSaved = 0;

  for (const scraper of scrapers) {
    console.log(`\n======================================================`);
    console.log(`📍 VARRENDO PINHEIRINHO NO PORTAL: ${scraper.siteName.toUpperCase()}`);
    console.log(`======================================================`);

    try {
      let totalFound = 0;
      await scraper.scrapeLocation(page, targetLocation, async (chunk) => {
        totalFound += chunk.length;
        console.log(`[${scraper.siteName}] Salvando batch de ${chunk.length} imóveis do Pinheirinho...`);

        for (const prop of chunk) {
          // Garante que a propriedade tenha o bairro correto caso venha nulo
          const propToSave = {
            ...prop,
            neighborhood: prop.neighborhood || 'Pinheirinho',
            city: prop.city || 'Curitiba',
            state: prop.state || 'PR'
          };

          await prisma.property.upsert({
            where: {
              sourceSite_sourceId: {
                sourceSite: propToSave.sourceSite,
                sourceId: propToSave.sourceId,
              }
            },
            update: {
              ...propToSave,
              lastSeenAt: new Date(),
              active: true,
            },
            create: {
              ...propToSave,
              lastSeenAt: new Date(),
              active: true,
            },
          });
        }
      });

      grandTotalSaved += totalFound;
      console.log(`✅ [${scraper.siteName}] ${totalFound} imóveis salvos para o bairro Pinheirinho.`);
    } catch (error) {
      console.error(`❌ Erro ao fazer scrape do Pinheirinho no site ${scraper.siteName}:`, error);
    }
  }

  await browser.close();
  console.log(`\n🎉 Varredura do bairro Pinheirinho finalizada! Total de ${grandTotalSaved} imóveis salvos no banco de dados.`);
}

scrapePinheirinho()
  .catch(console.error)
  .finally(async () => {
    await prisma.$disconnect();
  });
