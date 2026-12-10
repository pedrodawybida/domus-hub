import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import * as cheerio from 'cheerio';

chromium.use(StealthPlugin());

async function debugUrl(siteName: string, url: string) {
  console.log(`\n=== DEBUGINDO ${siteName} ===\nURL: ${url}`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(4000);
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.waitForTimeout(2000);

    const html = await page.content();
    const $ = cheerio.load(html);

    console.log(`HTML tamanho: ${html.length} bytes`);

    // Links para imóveis
    const propertyLinks: string[] = [];
    $('a[href]').each((i, el) => {
      const href = $(el).attr('href') || '';
      if (href.includes('/imovel/') || href.includes('/propriedades/') || href.includes('/anuncio/') || href.includes('id-')) {
        propertyLinks.push(href);
      }
    });

    console.log(`Links de anúncios encontrados: ${propertyLinks.length}`);
    if (propertyLinks.length > 0) {
      console.log('Amostra de links:', propertyLinks.slice(0, 5));
    } else {
      // Se não achou links com /imovel/, vamos ver quais links a página tem
      const allLinks: string[] = [];
      $('a[href]').each((i, el) => {
        allLinks.push($(el).attr('href') || '');
      });
      console.log(`Total de links genéricos na página: ${allLinks.length}`);
      console.log('Amostra genérica:', allLinks.slice(0, 8));
    }
  } catch (e) {
    console.error(`Erro ao acessar ${url}:`, (e as Error).message);
  }

  await browser.close();
}

async function run() {
  await debugUrl('VivaReal', 'https://www.vivareal.com.br/venda/pr/curitiba/bairros/batel/');
  await debugUrl('Imovelweb', 'https://www.imovelweb.com.br/imoveis-venda-curitiba-batel.html');
  await debugUrl('Chaves na Mão', 'https://www.chavesnamao.com.br/imoveis-a-venda/pr-curitiba/batel/');
}

run();
