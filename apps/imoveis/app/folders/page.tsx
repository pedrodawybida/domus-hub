import Link from 'next/link';
import prisma from '../../lib/prisma';
import FolderCard from './FolderCard';
import FolderPagination from './FolderPagination';

const PAGE_SIZE = 10;

export default async function FoldersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const currentPage = Math.max(1, parseInt(params.page || '1', 10) || 1);

  const [totalFolders, rawFolders] = await Promise.all([
    prisma.clientFolder.count(),
    prisma.clientFolder.findMany({
      orderBy: { createdAt: 'desc' },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        _count: {
          select: { properties: true }
        }
      }
    })
  ]);

  const totalPages = Math.ceil(totalFolders / PAGE_SIZE);
  const folders = rawFolders;

  return (
    <main className="app-page animate-fade-in">
      <div className="page-heading">
        <h1>
          Pastas de Clientes
        </h1>
        <p>
          Gerencie os imóveis separados para seus clientes.
        </p>
        <Link href="/" className="ui-button">
          + Buscar Imóveis
        </Link>
      </div>

      {folders.length === 0 ? (
        <div className="ui-empty">
          <h2>Nenhuma pasta criada</h2>
          <p>Você ainda não salvou nenhum imóvel em pastas.</p>
          <Link href="/" className="ui-button">Buscar imóveis</Link>
        </div>
      ) : (
        <>
          <div className="folders-grid">
            {folders.map((folder) => (
              <FolderCard key={folder.id} folder={folder} />
            ))}
          </div>

          <FolderPagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalItems={totalFolders}
          />
        </>
      )}
    </main>
  );
}
