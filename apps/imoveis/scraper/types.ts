export interface ScrapedProperty {
  sourceId: string;
  sourceUrl: string;
  sourceSite: string;

  title: string;
  description?: string;
  price?: number;
  condoFee?: number;
  taxFee?: number; // IPTU

  area?: number;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;

  city?: string;
  neighborhood?: string;
  state?: string;
  street?: string;

  type?: string;

  images: string[];
  features: string[];
}
