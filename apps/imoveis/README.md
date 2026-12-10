# DOMUS — Central de Imóveis

Aplicação Next.js para pesquisar imóveis, organizar seleções em pastas e compartilhar essas seleções por link. O scraper consulta portais imobiliários e salva os anúncios no PostgreSQL via Prisma.

## Requisitos

- Node.js 20.9 ou superior
- PostgreSQL acessível pela aplicação
- Chromium do Playwright apenas para executar o scraper

## Configuração

1. Instale as dependências com `npm ci`.
2. Crie `.env` na raiz com `DATABASE_URL` (conexão da aplicação) e `DIRECT_URL` (conexão direta para migrações/Prisma).
3. Gere o Prisma Client com `npx prisma generate`.

O comando `npm run setup` prepara as dependências e o cliente Prisma. Ele não substitui credenciais já configuradas. Configure o banco antes de iniciar a aplicação.

## Aplicação

- `npm run dev` inicia o servidor em `http://localhost:54321/imoveis`.
- `npm run build` gera a versão de produção.
- A inicialização de produção é feita pelo script `infra/windows/iniciar-hub.cmd`, que publica esta aplicação em `/imoveis` no mesmo endereço do Hub. Ele escuta somente na interface local, na porta 3303.

## Banco e implantação integrada

O site usa o PostgreSQL existente do serviço de imóveis. Na instalação do Hub, crie `apps/imoveis/.env` com os valores `DATABASE_URL` e `DIRECT_URL` da instalação atual, sem salvar esses segredos no Git. Aponte para o mesmo banco para preservar os anúncios e pastas existentes.

Configure antes do build e compile a aplicação a partir desta pasta:

```powershell
npm.cmd ci
npm.cmd run build
```

O Next.js publica a aplicação sob o prefixo fixo `/imoveis`; Caddy encaminha esse caminho para a porta local 3303.

## Scraper

- `npm run scrape` percorre as localizações com os portais configurados.
- `npm run scrape:batch` executa lotes retomáveis; aceita `--limit=N` e `--reset`.
- `npx playwright install chromium` instala o navegador necessário para a coleta.

Use os scripts de `scraper/` de diagnóstico e manutenção somente quando necessário; alguns alteram dados no banco.
