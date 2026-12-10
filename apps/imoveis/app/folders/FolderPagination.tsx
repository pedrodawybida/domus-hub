import Link from 'next/link';

interface FolderPaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
}

export default function FolderPagination({
  currentPage,
  totalPages,
  totalItems,
}: FolderPaginationProps) {
  if (totalItems === 0) return null;

  const createPageUrl = (page: number) => {
    return page === 1 ? '/folders' : `/folders?page=${page}`;
  };

  const pages: (number | string)[] = [];
  const maxButtons = 7;

  if (totalPages <= maxButtons) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    let start = Math.max(2, currentPage - 2);
    let end = Math.min(totalPages - 1, currentPage + 2);

    if (currentPage <= 4) {
      start = 2;
      end = 5;
    } else if (currentPage >= totalPages - 3) {
      start = totalPages - 4;
      end = totalPages - 1;
    }

    if (start > 2) pages.push('...');
    for (let i = start; i <= end; i++) pages.push(i);
    if (end < totalPages - 1) pages.push('...');
    pages.push(totalPages);
  }

  const startItem = (currentPage - 1) * 10 + 1;
  const endItem = Math.min(currentPage * 10, totalItems);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '1rem',
        marginTop: '3rem',
        marginBottom: '3rem',
        width: '100%',
      }}
    >
      <div
        style={{
          color: 'var(--text-muted)',
          fontSize: '0.95rem',
          fontWeight: '500',
        }}
      >
        Exibindo pastas <strong>{startItem}</strong> a <strong>{endItem}</strong> de <strong>{totalItems.toLocaleString('pt-BR')}</strong>
      </div>

      {totalPages > 1 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            flexWrap: 'wrap',
            justifyContent: 'center',
          }}
        >
          {/* Botão Anterior */}
          {currentPage > 1 ? (
            <Link
              href={createPageUrl(currentPage - 1)}
              style={{
                padding: '0.6rem 1.2rem',
                borderRadius: 'var(--radius)',
                background: 'var(--surface)',
                border: '1px solid var(--surface-border)',
                color: 'var(--primary)',
                textDecoration: 'none',
                fontWeight: '600',
                fontSize: '0.9rem',
                transition: 'all 0.2s ease',
              }}
            >
              ← Anterior
            </Link>
          ) : (
            <span
              style={{
                padding: '0.6rem 1.2rem',
                borderRadius: 'var(--radius)',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
                cursor: 'not-allowed',
                opacity: 0.5,
              }}
            >
              ← Anterior
            </span>
          )}

          {/* Números das Páginas */}
          {pages.map((p, idx) => {
            if (p === '...') {
              return (
                <span
                  key={`dots-${idx}`}
                  style={{ color: 'var(--text-muted)', padding: '0 0.4rem' }}
                >
                  ...
                </span>
              );
            }

            const pageNum = p as number;
            const isActive = pageNum === currentPage;

            return (
              <Link
                key={pageNum}
                href={createPageUrl(pageNum)}
                style={{
                  minWidth: '40px',
                  height: '40px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--radius)',
                  background: isActive ? 'var(--primary)' : 'var(--surface)',
                  color: isActive ? '#ffffff' : 'var(--primary)',
                  border: isActive
                    ? '1px solid var(--primary)'
                    : '1px solid var(--surface-border)',
                  textDecoration: 'none',
                  fontWeight: isActive ? '700' : '500',
                  fontSize: '0.95rem',
                  boxShadow: isActive ? '0 4px 12px rgba(0, 0, 0, 0.15)' : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                {pageNum}
              </Link>
            );
          })}

          {/* Botão Próximo */}
          {currentPage < totalPages ? (
            <Link
              href={createPageUrl(currentPage + 1)}
              style={{
                padding: '0.6rem 1.2rem',
                borderRadius: 'var(--radius)',
                background: 'var(--surface)',
                border: '1px solid var(--surface-border)',
                color: 'var(--primary)',
                textDecoration: 'none',
                fontWeight: '600',
                fontSize: '0.9rem',
                transition: 'all 0.2s ease',
              }}
            >
              Próxima →
            </Link>
          ) : (
            <span
              style={{
                padding: '0.6rem 1.2rem',
                borderRadius: 'var(--radius)',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: 'var(--text-muted)',
                fontSize: '0.9rem',
                cursor: 'not-allowed',
                opacity: 0.5,
              }}
            >
              Próxima →
            </span>
          )}
        </div>
      )}
    </div>
  );
}
