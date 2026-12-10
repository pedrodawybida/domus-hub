import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { VivaRealScraper } from './sites/vivareal';
import { ImovelwebScraper } from './sites/imovelweb';
import { ChavesNaMaoScraper } from './sites/chavesnamao';

chromium.use(StealthPlugin());

async function testScrapers() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage();
  const testLocation = 'pr+curitiba++batel';

  const scrapers = [
    new VivaRealScraper(),
    new ImovelwebScraper(),
    new ChavesNaMaoScraper(),
  ];

  for (const scraper of scrapers) {
    console.log(`\n${'='.repeat(50)}`);
    console.log(`Testando: ${scraper.siteName.toUpperCase()} em ${testLocation}`);
    console.log('='.repeat(50));
    try {
      const props = await scraper.scrapeLocation(page, testLocation);
      console.log(`✅ ${scraper.siteName}: ${props.length} imóveis encontrados`);
      if (props.length > 0) {
        const p = props[0];
        console.log(`  Primeiro: "${p.title.substring(0, 60)}"`);
        console.log(`  Preço: R$ ${p.price?.toLocaleString('pt-BR') || 'N/A'}`);
        console.log(`  ID: ${p.sourceId}`);
      }
    } catch (e: any) {
      console.error(`❌ ${scraper.siteName}: ${e.message}`);
    }
  }

  await browser.close();
  console.log('\n✅ Teste concluído!');
}

testScrapers().catch(console.error);
