import { chromium } from 'playwright-extra';
import { Browser, BrowserContext, Page } from 'playwright';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

import { ZapImoveisScraper } from './sites/zapimoveis';
import { VivaRealScraper } from './sites/vivareal';
import { ImovelwebScraper } from './sites/imovelweb';
import { ChavesNaMaoScraper } from './sites/chavesnamao';
import { BaseScraper } from './sites/base';

import { TARGET_LOCATIONS } from './locations';

chromium.use(StealthPlugin());

const prisma = new PrismaClient();
const PROGRESS_FILE = path.join(__dirname, 'progress.json');

const scrapers: BaseScraper[] = [
  new ZapImoveisScraper(),
  new VivaRealScraper(),
  new ImovelwebScraper(),
  new ChavesNaMaoScraper(),
];

interface ProgressData {
  completedLocations: string[];
  lastRun: string;
}

function loadProgress(): ProgressData {
  if (fs.existsSync(PROGRESS_FILE)) {
    try {
      const data = fs.readFileSync(PROGRESS_FILE, 'utf-8');
      return JSON.parse(data);
    } catch (e) {
      console.error('Erro ao ler progress.json, iniciando limpo.', e);
    }
  }
  return { completedLocations: [], lastRun: new Date().toISOString() };
}

function saveProgress(data: ProgressData) {
  data.lastRun = new Date().toISOString();
  fs.writeFileSync(PROGRESS_FILE, JSON.stringify(data, null, 2));
}

// Cria um contexto de navegação "limpo" (novo IP se houver proxy, novos cookies)
async function createCleanContext(browser: Browser): Promise<{context: BrowserContext, page: Page}> {
  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    viewport: { width: 1366, height: 768 },
    locale: 'pt-BR',
  });
  const page = await context.newPage();
  return { context, page };
}

async function main() {
  const args = process.argv.slice(2);
  const resetFlag = args.includes('--reset');
  let limit = 5; // Padrão: 5 bairros por execução

  const limitArg = args.find(a => a.startsWith('--limit='));
  if (limitArg) {
    limit = parseInt(limitArg.split('=')[1], 10);
  }

  if (resetFlag && fs.existsSync(PROGRESS_FILE)) {
    console.log('🔄 Resetando progresso (--reset)...');
    fs.unlinkSync(PROGRESS_FILE);
  }

  const progress = loadProgress();
  console.log(`\n📊 Orquestrador Iniciado!`);
  console.log(`📍 Bairros já concluídos nesta rodada: ${progress.completedLocations.length} de ${TARGET_LOCATIONS.length}`);

  // Filtra as localizações que ainda não foram raspadas
  const pendingLocations = TARGET_LOCATIONS.filter(loc => !progress.completedLocations.includes(loc));

  if (pendingLocations.length === 0) {
    console.log('🎉 Todos os bairros da lista foram varridos! Para recomeçar o ciclo, use a flag --reset.');
    process.exit(0);
  }

  const locationsToRun = pendingLocations.slice(0, limit);
  console.log(`🚀 Iniciando varredura de lote: ${locationsToRun.length} bairros selecionados (Limite configurado: ${limit}).\n`);

  const browser = await chromium.launch({ headless: true });

  for (const targetLocation of locationsToRun) {
    console.log(`======================================================`);
    console.log(`📍 INICIANDO BAIRRO: ${targetLocation.toUpperCase()}`);
    console.log(`======================================================`);

    // Para evitar banimento e cookies antigos cruzando dados, fechamos e abrimos um novo contexto por bairro
    const { context, page } = await createCleanContext(browser);

    for (const scraper of scrapers) {
      console.log(`\n>>> Portal: ${scraper.siteName.toUpperCase()} [${targetLocation}]`);

      try {
        let totalFound = 0;

        await scraper.scrapeLocation(page, targetLocation, async (chunk) => {
          if (chunk.length === 0) return;
          totalFound += chunk.length;
          console.log(`[${scraper.siteName}] Salvando lote de ${chunk.length} imóveis...`);

          // Bulk Upsert usando Transactions para proteger o limite de conexões do Supabase
          const upsertPromises = chunk.map(prop =>
            prisma.property.upsert({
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
            })
          );

          await prisma.$transaction(upsertPromises);
        });

        console.log(`✅ [${scraper.siteName}] ${totalFound} imóveis salvos em ${targetLocation}.`);
      } catch (error) {
        console.error(`❌ Erro ao raspar ${targetLocation} no site ${scraper.siteName}:`, error);
      }

      // Pequeno delay entre portais para esfriar as requisições
      await new Promise(res => setTimeout(res, 2000));
    }

    await context.close(); // Fecha o contexto para limpar cookies

    // Marca como concluído e salva o progresso
    progress.completedLocations.push(targetLocation);
    saveProgress(progress);
    console.log(`\n💾 Progresso salvo! Bairro ${targetLocation} marcado como concluído.`);

    // Delay entre bairros
    await new Promise(res => setTimeout(res, 5000));
  }

  await browser.close();
  console.log('\n🛑 Lote finalizado com sucesso!');
  console.log(`Restam ${TARGET_LOCATIONS.length - progress.completedLocations.length} bairros pendentes. Rode o script novamente mais tarde.`);
}

main()
  .catch((e) => {
    console.error('Erro crítico no orquestrador:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
