"use client";

import { useState } from "react";
import Image from "next/image";
import styles from "../imovel/[id]/page.module.css";

const DEFAULT_PLACEHOLDER = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-4.0.3&auto=format&fit=crop&w=800&q=80";

export default function ImageGallery({ images, title }: { images: string[], title: string }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const handleImageError = (index: number) => {
    setFailedImages(prev => ({ ...prev, [index]: true }));
  };

  const validImages = images && images.length > 0
    ? images.map(img => img.startsWith('//') ? `https:${img}` : img)
    : [DEFAULT_PLACEHOLDER];

  return (
    <>
      <Image
        src={failedImages[activeIndex] ? DEFAULT_PLACEHOLDER : validImages[activeIndex]}
        alt={title}
        width={1200}
        height={800}
        unoptimized
        className={styles.mainImage}
        referrerPolicy="no-referrer"
        onError={() => handleImageError(activeIndex)}
      />

      {validImages.length > 1 && (
        <div className={styles.thumbnailGrid}>
          {validImages.map((img, idx) => (
            <button
              key={idx}
              type="button"
              className={`${styles.thumbnailButton} ${activeIndex === idx ? styles.thumbnailActive : ''}`}
              aria-label={`Ver imagem ${idx + 1} de ${validImages.length}`}
              aria-pressed={activeIndex === idx}
              onClick={() => setActiveIndex(idx)}
            >
              <Image
                src={failedImages[idx] ? DEFAULT_PLACEHOLDER : img}
                alt=""
                width={320}
                height={220}
                unoptimized
                className={styles.thumbnail}
                referrerPolicy="no-referrer"
                onError={() => handleImageError(idx)}
              />
            </button>
          ))}
        </div>
      )}
    </>
  );
}
