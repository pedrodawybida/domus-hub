import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import * as fs from 'fs';
import * as path from 'path';

chromium.use(StealthPlugin());

async function researchSite(siteName: string, url: string, apiKeyword: string) {
  console.log(`\n=== Pesquisando APIs em: ${siteName} ===`);
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const apiCalls: string[] = [];
  let foundPayload = false;

  page.on('response', async (response) => {
    const reqUrl = response.url();
    if (response.request().resourceType() === 'fetch' || response.request().resourceType() === 'xhr') {
      try {
        const json = await response.json();
        const jsonString = JSON.stringify(json);
        // Only log APIs that return significant data (e.g. > 10kb)
        if (jsonString.length > 10000) {
          console.log(`[!] Grande API Encontrada (${Math.round(jsonString.length/1024)}kb): ${reqUrl.split('?')[0]}`);
          apiCalls.push(reqUrl);

          if (!foundPayload || reqUrl.includes('graphql')) {
            const dumpPath = path.join(__dirname, `${siteName}-api-dump-${Math.round(Math.random()*100)}.json`);
            fs.writeFileSync(dumpPath, JSON.stringify(json, null, 2));
            console.log(`[+] Exemplo de Payload Salvo em: ${dumpPath}`);
            foundPayload = true;
          }
        }
      } catch (e) {
        // Not JSON
      }
    }
  });

  try {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(5000);
    // Scroll down to trigger any lazy loads
    await page.evaluate(() => window.scrollTo(0, 1000));
    await page.waitForTimeout(3000);
  } catch (e) {
    console.error(`Erro ao navegar em ${siteName}:`, (e as Error).message);
  }

  await browser.close();
  console.log(`Apis suspeitas encontradas para ${siteName}:`, apiCalls.length > 0 ? "Sim!" : "Não");
}

async function run() {
  await researchSite('ZapImoveis', 'https://www.zapimoveis.com.br/venda/imoveis/pr+curitiba++cabral/', 'imoveis');
  await researchSite('VivaReal', 'https://www.vivareal.com.br/venda/parana/curitiba/bairros/cabral/', 'vivareal');
}

run().catch(console.error);
