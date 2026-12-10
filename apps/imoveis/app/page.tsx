import styles from './page.module.css';
import Link from 'next/link';
import PropertyCard from './components/PropertyCard';
import SearchForm from './components/SearchForm';
import Pagination from './components/Pagination';
import prisma from '../lib/prisma';
import { applyTempOverrides } from '../lib/tempStore';
import { buildPropertyWhere } from '../lib/property-search';

const PAGE_SIZE = 20;

const COUNT_CACHE_TTL = 5 * 60 * 1000;
const COUNT_CACHE_LIMIT = 100;
const filterCountCache = new Map<string, { count: number; timestamp: number }>();

async function getProperties(
  city?: string,
  neighborhoods?: string[],
  minPrice?: number,
  maxPrice?: number,
  types?: string[],
  minBedrooms?: number,
  minBathrooms?: number,
  page: number = 1
) {
  try {
    const where = buildPropertyWhere({ city, neighborhoods, minPrice, maxPrice, types, minBedrooms, minBathrooms });

    const skip = (page - 1) * PAGE_SIZE;
    const cacheKey = JSON.stringify(where);
    const now = Date.now();
    const cached = filterCountCache.get(cacheKey);

    let totalCountPromise: Promise<number>;
    if (cached && (now - cached.timestamp < COUNT_CACHE_TTL)) {
      totalCountPromise = Promise.resolve(cached.count);
    } else {
      totalCountPromise = prisma.property.count({ where }).then(cnt => {
        filterCountCache.delete(cacheKey);
        filterCountCache.set(cacheKey, { count: cnt, timestamp: now });
        if (filterCountCache.size > COUNT_CACHE_LIMIT) {
          const oldestKey = filterCountCache.keys().next().value;
          if (oldestKey) filterCountCache.delete(oldestKey);
        }
        return cnt;
      }).catch(err => {
        console.error("Erro na contagem:", err);
        return cached ? cached.count : 0;
      });
    }

    const rawPropertiesPromise = prisma.property.findMany({
      where,
      orderBy: [{ price: 'asc' }, { createdAt: 'desc' }, { id: 'asc' }],
      skip,
      take: PAGE_SIZE,
    }).catch(err => {
      console.error("Erro no findMany:", err);
      return [];
    });

    const [totalCount, rawProperties] = await Promise.all([
      totalCountPromise,
      rawPropertiesPromise
    ]);

    const properties = applyTempOverrides(rawProperties);

    return {
      properties,
      totalCount,
      totalPages: Math.ceil(totalCount / PAGE_SIZE)
    };
  } catch (error) {
    console.error("Erro em getProperties:", error);
    return { properties: [], totalCount: 0, totalPages: 0 };
  }
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ city?: string; neighborhoods?: string; minPrice?: string; maxPrice?: string; types?: string; minBedrooms?: string; minBathrooms?: string; page?: string }>
}) {
  const params = await searchParams;
  const cityQuery = params.city || '';
  // Suporta múltiplos bairros separados por vírgula: "Centro,Barigui"
  const neighborhoodsRaw = params.neighborhoods || '';
  const neighborhoodsQuery = neighborhoodsRaw ? neighborhoodsRaw.split(',').map(n => n.trim()).filter(Boolean) : [];
  const minPriceQuery = params.minPrice ? parseInt(params.minPrice) : undefined;
  const maxPriceQuery = params.maxPrice ? parseInt(params.maxPrice) : undefined;
  // Suporta múltiplos tipos separados por vírgula: "Casa,Sobrado"
  const typesRaw = params.types || '';
  const typesQuery = typesRaw ? typesRaw.split(',').map(t => t.trim()).filter(Boolean) : [];
  const minBedroomsQuery = params.minBedrooms ? parseInt(params.minBedrooms) : undefined;
  const minBathroomsQuery = params.minBathrooms ? parseInt(params.minBathrooms) : undefined;
  const currentPage = params.page ? Math.max(1, parseInt(params.page)) : 1;

  const { properties, totalCount, totalPages } = await getProperties(
    cityQuery,
    neighborhoodsQuery,
    minPriceQuery,
    maxPriceQuery,
    typesQuery,
    minBedroomsQuery,
    minBathroomsQuery,
    currentPage
  );

  return (
    <main className={`${styles.main} app-page`}>
      <div className={`${styles.hero} animate-fade-in`}>
        <h1 className={styles.title}>Encontre o imóvel ideal.</h1>
        <p className={styles.subtitle}>
          Compare oportunidades de Curitiba e região em uma busca organizada.
        </p>

        <SearchForm
          cityQuery={cityQuery}
          neighborhoodsQuery={neighborhoodsQuery}
          typesQuery={typesQuery}
          minPriceQuery={minPriceQuery}
          maxPriceQuery={maxPriceQuery}
          minBedroomsQuery={minBedroomsQuery}
          minBathroomsQuery={minBathroomsQuery}
        />
      </div>

      {totalCount > 0 && (
        <p className={styles.resultsMeta} role="status" aria-live="polite">
          {totalCount.toLocaleString('pt-BR')} {totalCount === 1 ? 'imóvel encontrado' : 'imóveis encontrados'}
        </p>
      )}
      <section className={`${styles.grid} animate-fade-in`} style={{ animationDelay: '0.2s' }} aria-label="Resultados da busca">
        {properties.length === 0 ? (
          <div className="ui-empty" role="status">
            <h2>Nenhum imóvel encontrado.</h2>
            <p>Tente ajustar a cidade ou os filtros. Você também pode limpar os filtros e começar uma nova busca.</p>
            <Link className="ui-button ui-button-secondary" href="/">Limpar filtros</Link>
          </div>
        ) : (
          properties.map((prop) => (
            <PropertyCard key={prop.id} prop={prop} />
          ))
        )}
      </section>

      {/* Controle de Paginação (20 imóveis por página) */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={totalCount}
        searchParams={{
          city: cityQuery,
          neighborhoods: neighborhoodsQuery.join(','),
          minPrice: minPriceQuery?.toString(),
          maxPrice: maxPriceQuery?.toString(),
          types: typesQuery.join(','),
          minBedrooms: minBedroomsQuery?.toString(),
          minBathrooms: minBathroomsQuery?.toString(),
        }}
      />
    </main>
  );
}
