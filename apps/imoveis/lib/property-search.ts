import type { Prisma } from '@prisma/client';
import { resolveCityName } from '../scraper/city-utils';

const NEIGHBORHOOD_ACCENTS: Record<string, string> = {
  'sitio cercado': 'Sítio Cercado',
  'alto boqueirao': 'Alto Boqueirão',
  'agua verde': 'Água Verde',
  'sao braz': 'São Braz',
  'sao francisco': 'São Francisco',
  'sao joao': 'São João',
  'sao lourenco': 'São Lourenço',
  'sao miguel': 'São Miguel',
  'santa candida': 'Santa Cândida',
  'jardim botanico': 'Jardim Botânico',
  reboucas: 'Rebouças',
  merces: 'Mercês',
  mossungue: 'Mossunguê',
  'campina do siqueira': 'Campina do Siqueira',
  pinheirinho: 'Pinheirinho',
  guaraituba: 'Guaraituba',
  'campo comprido': 'Campo Comprido',
  'boa vista': 'Boa Vista',
  taboao: 'Taboão',
  taruma: 'Tarumaã',
  guabirotuba: 'Guabirotuba',
  guaira: 'Guaíra',
  'lamenha pequena': 'Lamenha Pequena',
  'roca grande': 'Roça Grande',
  'colonia rio grande': 'Colônia Rio Grande',
};

const TYPE_ALIASES: Record<string, string[]> = {
  terreno: ['lote'],
};

function removeAccents(value: string): string {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function neighborhoodSearchVariants(input: string): string[] {
  const trimmed = input.trim();
  const unaccented = removeAccents(trimmed);
  const normalized = unaccented.replace(/-/g, ' ').toLowerCase();
  const variants = [trimmed, unaccented, normalized, trimmed.replace(/\b\w/g, (c) => c.toUpperCase())];
  const accented = NEIGHBORHOOD_ACCENTS[normalized];
  if (accented) variants.push(accented);
  return [...new Set(variants)];
}

function citySearchVariants(input: string): string[] {
  const trimmed = input.trim();
  const resolved = resolveCityName(trimmed);
  return [...new Set([resolved, trimmed, removeAccents(trimmed), removeAccents(resolved)].filter(Boolean))];
}

export interface PropertySearchFilters {
  city?: string;
  neighborhoods?: string[];
  minPrice?: number;
  maxPrice?: number;
  types?: string[];
  minBedrooms?: number;
  minBathrooms?: number;
}

export function buildPropertyWhere(filters: PropertySearchFilters): Prisma.PropertyWhereInput {
  const conditions: Prisma.PropertyWhereInput[] = [];

  if (filters.city?.trim()) {
    conditions.push({
      OR: citySearchVariants(filters.city).map((city) => ({ city: { equals: city, mode: 'insensitive' } })),
    });
  }

  const neighborhoods = filters.neighborhoods?.flatMap(neighborhoodSearchVariants) ?? [];
  if (neighborhoods.length > 0) {
    conditions.push({
      OR: neighborhoods.map((neighborhood) => ({ neighborhood: { contains: neighborhood, mode: 'insensitive' } })),
    });
  }

  const types = filters.types?.flatMap((type) => [type.trim(), ...(TYPE_ALIASES[type.trim().toLowerCase()] ?? [])]) ?? [];
  if (types.length > 0) {
    conditions.push({
      OR: [...new Set(types)].map((type) => ({ type: { equals: type, mode: 'insensitive' } })),
    });
  }

  return {
    active: true,
    ...(conditions.length > 0 ? { AND: conditions } : {}),
    ...(filters.minPrice !== undefined || filters.maxPrice !== undefined
      ? { price: { gte: filters.minPrice, lte: filters.maxPrice } }
      : {}),
    ...(filters.minBedrooms !== undefined ? { bedrooms: { gte: filters.minBedrooms } } : {}),
    ...(filters.minBathrooms !== undefined ? { bathrooms: { gte: filters.minBathrooms } } : {}),
  };
}
