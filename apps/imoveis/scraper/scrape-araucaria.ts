import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { PrismaClient } from '@prisma/client';
import { ZapImoveisScraper } from './sites/zapimoveis';

chromium.use(StealthPlugin());
const prisma = new PrismaClient();

const ARAUCARIA_LOCATIONS = [
  'pr+araucaria++barigui',
  'pr+araucaria++cachoeira',
  'pr+araucaria++campina-da-barra',
  'pr+araucaria++capela-velha',
  'pr+araucaria++centro',
  'pr+araucaria++costeira',
  'pr+araucaria++estacao',
  'pr+araucaria++fazenda-velha',
  'pr+araucaria++iguacu',
  'pr+araucaria++porto-das-laranjeiras',
  'pr+araucaria++sabia',
  'pr+araucaria++thomaz-coelho',
  'pr+araucaria++tindiquera'
];

async function main() {
  console.log('Iniciando raspagem específica para ARAUCÁRIA...');

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/115.0.0.0 Safari/537.36'
  });

  const page = await context.newPage();
  const scraper = new ZapImoveisScraper();

  for (const targetLocation of ARAUCARIA_LOCATIONS) {
    console.log(`Varrendo Araucária em: ${targetLocation}`);
    try {
      await scraper.scrapeLocation(page, targetLocation, async (chunk) => {
        console.log(`Salvando ${chunk.length} imóveis para ${targetLocation}...`);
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
    } catch (e) {
      console.error(`Erro ao varrer ${targetLocation}:`, e);
    }
  }

  await browser.close();
  console.log('Varredura em Araucária concluída!');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
