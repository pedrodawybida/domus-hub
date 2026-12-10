"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import styles from "../page.module.css";
import { Property } from "@prisma/client";
import SaveToFolderButton from "./SaveToFolderButton";
import RemovePropertyButton from "./RemovePropertyButton";
import EditPropertyModal from "./EditPropertyModal";

const DEFAULT_PLACEHOLDER = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80";

export default function PropertyCard({ prop, folderId, shareSlug }: { prop: Property & { isTempEdited?: boolean }, folderId?: string, shareSlug?: string }) {
  const router = useRouter();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  const handleImageError = (index: number) => {
    setImageErrors(prev => ({ ...prev, [index]: true }));
  };

  const validImages = prop.images && prop.images.length > 0
    ? prop.images.map(img => img.startsWith('//') ? `https:${img}` : img)
    : [DEFAULT_PLACEHOLDER];

  const searchParams = useSearchParams();

  const getDetailsHref = () => {
    const params = new URLSearchParams();

    if (folderId) {
      params.set('folderId', folderId);
    } else if (shareSlug) {
      params.set('shareSlug', shareSlug);
    } else {
      // Preserva os filtros de pesquisa para restaurar ao voltar
      const filterKeys = ['city', 'neighborhood', 'minPrice', 'maxPrice', 'types', 'page'];
      for (const key of filterKeys) {
        const value = searchParams.get(key);
        if (value) params.set(key, value);
      }
    }

    const query = params.toString();
    return `/imovel/${prop.id}${query ? `?${query}` : ''}`;
  };

  const handleCardClick = () => router.push(getDetailsHref());

  const handleLinkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
  };

  return (
    <>
      <article
        className={styles.propertyCard}
        onClick={handleCardClick}
      >
        <div className={styles.propertyActions}>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              setIsEditOpen(true);
            }}
            className={styles.propertyActionButton}
            title="Editar imóvel"
            aria-label={`Editar ${prop.title}`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
            </svg>
          </button>
          <SaveToFolderButton propertyId={prop.id} />
          {folderId && (
            <RemovePropertyButton folderId={folderId} propertyId={prop.id} />
          )}
        </div>

        {/* Badge de editado oculto */}

        <div className={styles.imageSlider} onClick={(e) => e.stopPropagation()}>
          {validImages.map((img, index) => (
            <Image
              key={index}
              src={imageErrors[index] ? DEFAULT_PLACEHOLDER : img}
              alt={`Imagem ${index + 1} de ${prop.title}`}
              width={800}
              height={500}
              unoptimized
              className={styles.imageSlide}
              referrerPolicy="no-referrer"
              loading="lazy"
              onError={() => handleImageError(index)}
            />
          ))}
        </div>

        <h3 className={styles.propertyTitle}>
          <Link href={getDetailsHref()} onClick={handleLinkClick}>{prop.title}</Link>
        </h3>

        <p className={styles.propertyDescription}>
          {prop.description}
        </p>

        <div className={styles.propertyLocation}>
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
            <circle cx="12" cy="10" r="3"></circle>
          </svg>
          <span>{prop.city}</span>
          {prop.neighborhood && (
            <span className={styles.propertyNeighborhood}>{prop.neighborhood}</span>
          )}
        </div>

        <div className={styles.propertyFooter}>
          <span className={styles.propertyPrice}>
            {prop.price ? `R$ ${prop.price.toLocaleString('pt-BR')}` : 'Sob Consulta'}
          </span>

          <div className={styles.propertySpecs} aria-label="Características">
            {prop.bedrooms && <span>🛏️ {prop.bedrooms}</span>}
            {prop.bathrooms && <span>🚿 {prop.bathrooms}</span>}
            {prop.area && <span>📐 {prop.area}m²</span>}
          </div>
        </div>

        <div>
          <a
            href={prop.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.sourceLink}
            onClick={handleLinkClick}
          >
            Ver no {prop.sourceSite}
          </a>
        </div>
      </article>

      {isEditOpen && (
        <EditPropertyModal
          property={prop}
          onClose={() => setIsEditOpen(false)}
        />
      )}
    </>
  );
}
