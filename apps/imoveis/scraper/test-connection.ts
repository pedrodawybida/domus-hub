import { PrismaClient } from '@prisma/client';

async function main() {
  const client = new PrismaClient();
  try {
    const start = Date.now();
    const count = await client.property.count();
    console.log(`✅ CONEXÃO COM SUCESSO! Tempo: ${Date.now() - start}ms. Total imóveis: ${count}`);
  } catch (err: unknown) {
    console.error(`❌ ERRO NA CONEXÃO:`, err);
  } finally {
    await client.$disconnect();
  }
}

main();
