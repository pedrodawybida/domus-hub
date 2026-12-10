import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import * as fs from 'fs';

chromium.use(StealthPlugin());

async function dump() {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();

  console.log('Indo para o Zap Imóveis...');
  await page.goto('https://www.zapimoveis.com.br/venda/imoveis/pr+curitiba/', { waitUntil: 'domcontentloaded', timeout: 30000 });

  await page.waitForTimeout(8000);

  const html = await page.content();
  fs.writeFileSync('zap.html', html);
  console.log('HTML salvo em zap.html com', html.length, 'bytes');

  await browser.close();
}

dump().catch(console.error);
