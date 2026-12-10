import { Page } from 'playwright';
import { ScrapedProperty } from '../types';

export abstract class BaseScraper {
  /**
   * O nome do site (ex: 'vivareal', 'zapimoveis')
   */
  abstract siteName: string;

  /**
   * URL base do site
   */
  abstract baseUrl: string;

  /**
   * Método principal que deve ser implementado por cada scraper específico.
   * Ele recebe uma página do Playwright e a região/cidade para buscar.
   * @param page Instância do Playwright Page
   * @param location Localização para buscar (ex: 'sao-paulo-sp')
   * @returns Lista de propriedades extraídas
   */
  abstract scrapeLocation(
    page: Page,
    location: string,
    onProgress?: (properties: ScrapedProperty[]) => Promise<void>
  ): Promise<ScrapedProperty[]>;

  /**
   * Utilitário para extrair apenas os números de uma string (ex: 'R$ 1.500,00' -> 1500)
   */
  protected extractNumber(text: string | null | undefined): number | undefined {
    if (!text) return undefined;
    const match = text.replace(/[^0-9,.-]/g, '').replace(/\./g, '').replace(',', '.');
    const parsed = parseFloat(match);
    return isNaN(parsed) ? undefined : parsed;
  }
}
