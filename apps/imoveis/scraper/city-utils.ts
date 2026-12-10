// Utilitários de normalização de nomes de cidades e bairros.
// Extraído de fix-db-cities-and-neighborhoods.ts para poder ser importado
// por componentes client-side sem arrastar o PrismaClient.

// Mapeamento de nomes de cidades padronizados com acentos
export const CITY_NAME_MAP: Record<string, string> = {
  'araucaria': 'Araucária',
  'sao jose dos pinhais': 'São José dos Pinhais',
  'sao-jose-dos-pinhais': 'São José dos Pinhais',
  'sao jose': 'São José dos Pinhais',
  'sao jose pinhais': 'São José dos Pinhais',
  'sjp': 'São José dos Pinhais',
  'curitiba': 'Curitiba',
  'colombo': 'Colombo',
  'fazenda rio grande': 'Fazenda Rio Grande',
  'fazenda-rio-grande': 'Fazenda Rio Grande',
  'fazenda': 'Fazenda Rio Grande',
  'pinhais': 'Pinhais',
  'almirante tamandare': 'Almirante Tamandaré',
  'almirante-tamandare': 'Almirante Tamandaré',
  'almirante': 'Almirante Tamandaré',
  'piraquara': 'Piraquara',
  'campo largo': 'Campo Largo',
  'campo-largo': 'Campo Largo',
  'campina grande do sul': 'Campina Grande do Sul',
  'campina grande': 'Campina Grande do Sul',
  'quatro barras': 'Quatro Barras',
  'campo magro': 'Campo Magro',
  'mandirituba': 'Mandirituba',
  'rio branco do sul': 'Rio Branco do Sul',
  'rio branco': 'Rio Branco do Sul',
  'itaperucu': 'Itaperuçu',
  'balsa nova': 'Balsa Nova',
  'bocaiuva do sul': 'Bocaiúva do Sul',
  'bocaiuva': 'Bocaiúva do Sul',
  'contenda': 'Contenda',
  'quitandinha': 'Quitandinha',
  'tijucas do sul': 'Tijucas do Sul',
  'tijucas': 'Tijucas do Sul',
  'agudos do sul': 'Agudos do Sul',
  'agudos': 'Agudos do Sul',
  'cerro azul': 'Cerro Azul',
  'doutor ulysses': 'Doutor Ulysses',
  'lapa': 'Lapa',
  'pien': 'Piên',
  'tunas do parana': 'Tunas do Paraná',
  'tunas': 'Tunas do Paraná',
  'campo do tenente': 'Campo do Tenente',
  'rio negro': 'Rio Negro',
};

export function normalizeCityName(rawCity?: string | null): string {
  if (!rawCity) return 'Curitiba';
  const cleanKey = rawCity.trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, ""); // remove acentos para busca na chave
  return CITY_NAME_MAP[cleanKey] || rawCity.trim();
}

export function resolveCityName(rawCity?: string | null): string {
  if (!rawCity || !rawCity.trim()) return '';
  const cleanKey = rawCity.trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  if (CITY_NAME_MAP[cleanKey]) {
    return CITY_NAME_MAP[cleanKey];
  }

  const matchedKey = Object.keys(CITY_NAME_MAP).find(k => k.startsWith(cleanKey));
  if (matchedKey) {
    return CITY_NAME_MAP[matchedKey];
  }

  return rawCity.trim();
}

export function cleanNeighborhoodName(rawNeighborhood?: string | null): string | null {
  if (!rawNeighborhood) return null;
  let cleaned = rawNeighborhood.trim();

  // Remove "em " do início (ex: "em Novo Mundo" -> "Novo Mundo")
  cleaned = cleaned.replace(/^em\s+/i, '');

  // Se contiver lixo de scraped title como "1 vaga na garagem em ...", limpa
  if (cleaned.includes('em ')) {
    const parts = cleaned.split(/\bem\s+/i);
    cleaned = parts[parts.length - 1].trim();
  }

  // Remove caracteres estranhos do começo/fim
  cleaned = cleaned.replace(/^[\s,-]+|[\s,-]+$/g, '');

  if (cleaned.length === 0 || cleaned.length > 50) return null;
  return cleaned;
}
