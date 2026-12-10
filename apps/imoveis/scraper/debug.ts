import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';

chromium.use(StealthPlugin());

async function debug() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('Indo para o VivaReal...');
  await page.goto('https://www.vivareal.com.br/venda/sp/sao-paulo/', { waitUntil: 'networkidle', timeout: 30000 });

  await page.waitForTimeout(5000); // Aguardar mais 5s para garantir que tudo carregou

  await page.screenshot({ path: 'debug-vivareal.png' });
  console.log('Screenshot salva em debug-vivareal.png');

  const title = await page.title();
  console.log('Page Title:', title);

  const html = await page.content();
  console.log('HTML length:', html.length);

  await browser.close();
}

debug().catch(console.error);
