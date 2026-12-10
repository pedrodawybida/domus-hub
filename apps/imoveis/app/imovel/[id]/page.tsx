import { notFound } from 'next/navigation';
import Link from 'next/link';
import styles from './page.module.css';
import ImageGallery from '../../components/ImageGallery';
import SaveToFolderButton from '../../components/SaveToFolderButton';
import prisma from '../../../lib/prisma';
import { applyTempOverrides } from '../../../lib/tempStore';

async function getProperty(id: string) {
  const property = await prisma.property.findUnique({
    where: { id }
  });
  if (!property) return null;
  return applyTempOverrides(property);
}

export default async function PropertyDetails({ params, searchParams }: { params: Promise<{ id: string }>, searchParams: Promise<{ folderId?: string, shareSlug?: string, city?: string, neighborhood?: string, minPrice?: string, maxPrice?: string, types?: string, page?: string }> }) {
  const { id } = await params;
  const { folderId, shareSlug, city, neighborhood, minPrice, maxPrice, types, page } = await searchParams;
  const property = await getProperty(id);

  // Monta a URL de retorno preservando os filtros de pesquisa
  function buildBackUrl(): string {
    if (folderId) return `/folders/${folderId}`;
    if (shareSlug) return `/share/${shareSlug}`;
    const filters = new URLSearchParams();
    if (city) filters.set('city', city);
    if (neighborhood) filters.set('neighborhood', neighborhood);
    if (minPrice) filters.set('minPrice', minPrice);
    if (maxPrice) filters.set('maxPrice', maxPrice);
    if (types) filters.set('types', types);
    if (page && page !== '1') filters.set('page', page);
    const qs = filters.toString();
    return qs ? `/?${qs}` : '/';
  }

  const backUrl = buildBackUrl();
  const backLabel = folderId || shareSlug ? 'Voltar para a pasta' : 'Voltar para a busca';

  if (!property) {
    notFound();
  }

  return (
    <main className={`${styles.container} app-page animate-fade-in`}>
      <Link href={backUrl} className={styles.backButton}>
        ← {backLabel}
      </Link>

      <div className={styles.mainGrid}>

        {/* Esquerda: Galeria de Imagens e Descrição */}
        <div className={styles.gallery}>
          <ImageGallery images={property.images} title={property.title} />

          <div className={styles.descriptionBlock}>
            <h2 className={styles.sectionTitle}>Descrição do imóvel</h2>
            <p className={styles.description}>
              {property.description}
            </p>
          </div>
        </div>

        {/* Direita: Painel Fixo com Preço e Infos */}
        <div>
          <div className={`ui-card ${styles.detailsCard}`}>
            {/* Badge de editado oculto */}

            <div className={styles.detailsHeader}>
              <h1 className={styles.title}>{property.title}</h1>
              <div className={styles.saveAction}>
                <SaveToFolderButton propertyId={property.id} />
              </div>
            </div>

            <p className={styles.location}>
              {property.city} {property.neighborhood ? `· ${property.neighborhood}` : ''} {property.state}
            </p>

            <div className={styles.price}>
              {property.price ? `R$ ${property.price.toLocaleString('pt-BR')}` : 'Sob Consulta'}
            </div>

            <div className={styles.specs}>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Área útil</span>
                <span className={styles.specValue}>{property.area ? `${property.area} m²` : '--'}</span>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Quartos</span>
                <span className={styles.specValue}>{property.bedrooms || '--'}</span>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Banheiros</span>
                <span className={styles.specValue}>{property.bathrooms || '--'}</span>
              </div>
              <div className={styles.specItem}>
                <span className={styles.specLabel}>Vagas</span>
                <span className={styles.specValue}>{property.parkingSpaces || '--'}</span>
              </div>
            </div>

            <a
              href={property.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.primaryButton}
            >
              Ver Anúncio Original ({property.sourceSite})
            </a>
          </div>
        </div>

      </div>
    </main>
  );
}
