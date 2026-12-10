#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const ENV_PATH = path.join(ROOT, '.env');

const GREEN = '\x1b[32m';
const YELLOW = '\x1b[33m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';

function hasConfiguredValue(content, key) {
  const match = content.match(new RegExp(`^${key}\\s*=\\s*["']?([^"'\\s#]+)`, 'm'));
  return Boolean(match?.[1]);
}

function log(msg) { console.log(msg); }
function ok(msg) { console.log(`${GREEN}✅ ${msg}${RESET}`); }
function warn(msg) { console.log(`${YELLOW}⚠️  ${msg}${RESET}`); }
function err(msg) { console.log(`${RED}❌ ${msg}${RESET}`); }
function info(msg) { console.log(`${CYAN}ℹ️  ${msg}${RESET}`); }

const ENV_CONTENT = `DATABASE_URL=""
DIRECT_URL=""
`;

log('');
log(`${BOLD}${CYAN}╔══════════════════════════════════════╗`);
log(`║       DOMUS — Setup Automático       ║`);
log(`╚══════════════════════════════════════╝${RESET}`);
log('');

// 1. Verifica Node.js
log('1️⃣  Verificando Node.js...');
const nodeVersion = process.version;
const [major, minor] = nodeVersion.slice(1).split('.').map(Number);
if (major < 20 || (major === 20 && minor < 9)) {
  err(`Node.js ${nodeVersion} é muito antigo. O projeto exige Node.js 20.9 ou superior.`);
  process.exit(1);
} else {
  ok(`Node.js ${nodeVersion} OK`);
}

// 2. Cria/verifica .env
log('');
log('2️⃣  Configurando banco de dados (.env)...');
let databaseConfigured = false;
if (fs.existsSync(ENV_PATH)) {
  const existing = fs.readFileSync(ENV_PATH, 'utf8');
  databaseConfigured = hasConfiguredValue(existing, 'DATABASE_URL') && hasConfiguredValue(existing, 'DIRECT_URL');
  if (databaseConfigured) {
    ok('.env encontrado; mantendo as credenciais existentes');
  } else {
    warn('.env existe, mas DATABASE_URL e DIRECT_URL precisam ser configuradas. Mantive o arquivo sem alterações.');
  }
} else {
  fs.writeFileSync(ENV_PATH, ENV_CONTENT, 'utf8');
  warn('.env criado vazio. Configure DATABASE_URL e DIRECT_URL antes de conectar ao banco.');
}

// 3. Instala dependências
log('');
log('3️⃣  Instalando dependências (npm ci)...');
try {
  execSync('npm ci', { cwd: ROOT, stdio: 'inherit' });
  ok('Dependências instaladas');
} catch (e) {
  err('Falha no npm ci. Verifique o package-lock.json e sua conexão com a internet.');
  process.exit(1);
}

// 4. Testa conexão com o banco quando as credenciais já estão configuradas
log('');
log('4️⃣  Testando conexão com o banco de dados...');
if (!databaseConfigured) {
  info('Conexão ignorada. Configure DATABASE_URL e DIRECT_URL e rode npm run setup novamente para validar.');
} else {
  const testFile = path.join(ROOT, 'scripts', '_test_db_temp.js');
  const testScript = `
const { PrismaClient } = require('@prisma/client');
const client = new PrismaClient();
client.property.count()
  .then(function(count) {
    console.log('COUNT:' + count);
    return client.$disconnect();
  })
  .catch(function(e) {
    console.error('DB_ERROR:' + e.message);
    client.$disconnect();
    process.exit(1);
  });
`;
  try {
    fs.writeFileSync(testFile, testScript, 'utf8');
    const result = execSync(`node ${testFile}`, {
      cwd: ROOT,
      timeout: 30000,
      encoding: 'utf8'
    });
    const countMatch = result.match(/COUNT:(\d+)/);
    if (countMatch) {
      ok(`Banco de dados conectado! ${parseInt(countMatch[1]).toLocaleString('pt-BR')} imóveis disponíveis`);
    } else {
      ok('Banco de dados conectado!');
    }
  } catch (e) {
    warn('Não foi possível verificar o banco agora (pode ser firewall). O app vai tentar conectar ao iniciar.');
  } finally {
    if (fs.existsSync(testFile)) fs.unlinkSync(testFile);
  }
}

// 5. Playwright é necessário apenas para executar o scraper.
log('');
log('5️⃣  Chromium do Playwright (opcional)...');
info('Para usar o scraper, instale o navegador quando necessário: npx playwright install chromium');

// Concluído
log('');
log(`${GREEN}${BOLD}╔══════════════════════════════════════╗`);
log(`║         ✅ Setup concluído!          ║`);
log(`╚══════════════════════════════════════╝${RESET}`);
log('');
log(`${BOLD}Para iniciar o app, rode:${RESET}`);
log(`  ${CYAN}npm run dev${RESET}`);
log('');
log(`${BOLD}Depois abra no navegador:${RESET}`);
log(`  ${CYAN}http://localhost:54321/imoveis${RESET}`);
log('');
