import { notFound } from 'next/navigation';
import Link from 'next/link';
import FolderHeaderActions from './FolderHeaderActions';
import FolderPropertiesList from './FolderPropertiesList';
import prisma from '../../../lib/prisma';
import { applyTempOverrides } from '../../../lib/tempStore';

export default async function FolderDetails({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const rawFolder = await prisma.clientFolder.findUnique({
    where: { id },
    include: {
      properties: {
        include: {
          property: true
        },
        orderBy: [
          { order: 'asc' },
          { addedAt: 'desc' }
        ]
      }
    }
  });

  if (!rawFolder) {
    notFound();
  }

  const folder = rawFolder;

  return (
    <main className="app-page animate-fade-in">
      <div className="page-heading">
        <Link href="/folders" className="back-link">
          ← Voltar para pastas
        </Link>
      </div>

      <div className="folder-page-title">
        <div className="page-heading">
          <h1>
            {folder.name}
          </h1>
          {folder.clientName && (
            <p>
              Bairros: {folder.clientName}
            </p>
          )}
        </div>

        <div className="folder-actions">
          <FolderHeaderActions folder={folder} />
        </div>
      </div>

      <FolderPropertiesList
        key={folder.properties.map(({ property }) => `${property.id}:${property.updatedAt.toISOString()}`).join("|")}
        folderId={folder.id}
        initialProperties={folder.properties.map(({ property }) => applyTempOverrides(property))}
      />
    </main>
  );
}
