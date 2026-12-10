import { notFound } from 'next/navigation';
import PropertyCard from '../../components/PropertyCard';
import prisma from '../../../lib/prisma';
import { applyTempOverrides } from '../../../lib/tempStore';

export default async function SharedFolder({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const rawFolder = await prisma.clientFolder.findUnique({
    where: { slug },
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
      <div className="page-heading share-heading">
        <h1>
          Seleção Exclusiva de Imóveis
        </h1>
        {folder.clientName && (
          <p>
            Bairros: {folder.clientName}
          </p>
        )}
        <p>
          Confira abaixo os imóveis que foram selecionados para o seu perfil. Clique em qualquer um deles para ver mais detalhes.
        </p>
      </div>

      <div className="folders-grid">
        {folder.properties.length === 0 ? (
          <div className="ui-empty" role="status">
            <h2>Nenhum imóvel disponível</h2>
          </div>
        ) : (
          folder.properties.map(({ property }) => {
            const propWithOverrides = applyTempOverrides(property);
            return (
              <PropertyCard key={property.id} prop={propWithOverrides} shareSlug={folder.slug} />
            );
          })
        )}
      </div>

    </main>
  );
}
