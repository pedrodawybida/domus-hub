import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import * as cheerio from 'cheerio';

chromium.use(StealthPlugin());

async function debugPortal(siteName: string, url: string, linkSelector: string) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`PORTAL: ${siteName}`);
  console.log(`URL: ${url}`);
  console.log(`${'='.repeat(60)}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
  });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    await page.waitForTimeout(5000);
    await page.evaluate(() => window.scrollTo(0, 2000));
    await page.waitForTimeout(2000);

    const html = await page.content();
    const $ = cheerio.load(html);

    console.log(`HTML size: ${html.length} bytes`);

    // Testa o seletor principal
    const links = $(linkSelector);
    console.log(`Links com "${linkSelector}": ${links.length}`);

    if (links.length > 0) {
      // Mostra as primeiras URLs
      const firstLinks: string[] = [];
      links.each((i, el) => {
        if (i < 5) firstLinks.push($(el).attr('href') || '');
      });
      console.log('Primeiros links:', firstLinks);

      // Verifica preço
      let priceCount = 0;
      links.each((i, el) => {
        if (i > 20) return;
        const text = $(el).text();
        if (text.match(/R\$\s*[\d\.]+/)) priceCount++;
      });
      console.log(`Links com preço visível: ${priceCount} de ${Math.min(links.length, 20)}`);
    } else {
      // Fallback: mostra amostra de todos os links
      console.log('\n⚠️  Seletor não encontrou nada! Amostra de links na página:');
      const allLinks: string[] = [];
      $('a[href]').each((i, el) => {
        if (i < 15) allLinks.push($(el).attr('href') || '');
      });
      allLinks.forEach(l => console.log('  -', l));

      // Verifica se há bloqueio / CAPTCHA
      const title = $('title').text();
      console.log(`\nTítulo da página: "${title}"`);

      const bodyText = $('body').text().substring(0, 300);
      console.log(`\nInício do body: ${bodyText}`);
    }
  } catch (e: any) {
    console.error(`Erro: ${e.message}`);
  }

  await browser.close();
}

async function run() {
  await debugPortal(
    'VivaReal',
    'https://www.vivareal.com.br/venda/pr/curitiba/bairro/batel/',
    'a[href*="/imovel/"]'
  );

  await debugPortal(
    'ImovelWeb',
    'https://www.imovelweb.com.br/imoveis-venda-curitiba-batel.html',
    'a[href*="/propriedades/"]'
  );

  await debugPortal(
    'Chaves na Mão',
    'https://www.chavesnamao.com.br/imoveis-a-venda/pr-curitiba/batel/',
    'a[href*="/imovel/"]'
  );
}

run().catch(console.error);
