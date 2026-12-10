import { Page } from 'playwright';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ScrapedProperty } from '../types';
import { normalizeCityName, cleanNeighborhoodName } from '../fix-db-cities-and-neighborhoods';

export class VivaRealScraper extends BaseScraper {
  siteName = 'vivareal';
  baseUrl = 'https://www.vivareal.com.br';

  private buildUrl(location: string, pageNum: number): string {
    const parts = location.split('+');
    const rawState = parts[0] ? parts[0].toLowerCase() : 'pr';
    const rawCity = parts[1] ? parts[1].toLowerCase() : 'curitiba';
    const rawNeighborhood = parts[3] ? parts[3].toLowerCase() : null;

    let path = `venda/${rawState}/${rawCity}/`;
    if (rawNeighborhood) {
      path += `bairros/${rawNeighborhood}/`;
    }

    return `${this.baseUrl}/${path}?pagina=${pageNum}`;
  }

  async scrapeLocation(
    page: Page,
    location: string,
    onProgress?: (properties: ScrapedProperty[]) => Promise<void>
  ): Promise<ScrapedProperty[]> {
    console.log(`[VivaReal] Buscando em: ${location}`);

    let allProperties: ScrapedProperty[] = [];
    const maxPages = 10;
    const globalSeenUrls = new Set<string>(); // deduplicação global entre páginas

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const url = this.buildUrl(location, pageNum);
      console.log(`[VivaReal] Acessando página ${pageNum} de ${maxPages}: ${url}`);

      try {
        await page.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
        await page.waitForTimeout(3000);
      } catch (e) {
        try {
          // Fallback: domcontentloaded se networkidle der timeout
          await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
          await page.waitForTimeout(4000);
        } catch (e2) {
          console.error(`[VivaReal] Timeout página ${pageNum}. Continuando...`);
          break;
        }
      }

      // Scroll para carregar lazy content
      await page.evaluate(() => window.scrollTo(0, 1000));
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, 2500));
      await page.waitForTimeout(1500);

      const html = await page.content();
      const $ = cheerio.load(html);

      const properties: ScrapedProperty[] = [];

      // VivaReal renderiza via JS: os links ficam em <a href="/imovel/..."> dentro de article ou section
      // Tentamos múltiplos seletores para garantir compatibilidade
      const selectors = [
        'a[href*="/imovel/"][href*="id-"]',
        'a[href*="/imovel/"]',
        'article a[href]',
        '[data-listing-id] a',
        '.property-card a',
      ];

      let propertyLinks = $();
      for (const sel of selectors) {
        propertyLinks = $(sel);
        if (propertyLinks.length > 0) {
          console.log(`[VivaReal] Seletor "${sel}" encontrou ${propertyLinks.length} links`);
          break;
        }
      }

      if (propertyLinks.length === 0) {
        console.log(`[VivaReal] Nenhum imóvel encontrado na página ${pageNum}. Títutlo: "${$('title').text().trim()}"`);
        break;
      }

      // Coleta URLs únicas para processar (globalmente entre páginas)
      propertyLinks.each((i, el) => {
        try {
          const linkEl = $(el);
          const urlPath = linkEl.attr('href') || '';
          if (!urlPath.includes('/imovel/')) return;

          const sourceUrl = urlPath.startsWith('http') ? urlPath : `${this.baseUrl}${urlPath}`;
          if (globalSeenUrls.has(sourceUrl)) return;
          globalSeenUrls.add(sourceUrl);

          const idMatch = sourceUrl.match(/id-(\d+)/);
          const sourceId = idMatch ? idMatch[1] : `vr-temp-${pageNum}-${i}`;

          // Navega para o card pai (article, div com classe de card, etc)
          let card = linkEl.closest('article, [class*="property-card"], [class*="listing"], [data-listing-id], section');
          if (card.length === 0 || card.is('html') || card.is('body')) card = linkEl.parent().parent();
          if (card.length === 0) card = linkEl;

          const textNodes = card.length > 1 ? $(card[0]).text() : card.text();

          let title = card.find('h2, h3, [class*="title"], [class*="Title"]').first().text().replace(/\s+/g, ' ').trim();
          const address = card.find('[class*="address"], [class*="Address"], [class*="location"], [class*="Location"]').first().text().replace(/\s+/g, ' ').trim();

          if (!title || title.length < 5) title = address || 'Imóvel no VivaReal';
          if (!title || title.length < 5) title = urlPath.split('/').filter(Boolean).slice(-2).join(' ');

          // Extrai preço: tenta no texto do card e na URL
          let price: number | undefined = undefined;
          const priceInText = textNodes.match(/R\$\s*([\d\.]+)/g);
          if (priceInText && priceInText.length > 0) {
            price = this.extractNumber(priceInText[0]);
          }
          // Fallback: preço na URL ex: "venda-RS450000"
          if (!price) {
            const priceInUrl = sourceUrl.match(/RS(\d+)/i);
            if (priceInUrl) price = parseInt(priceInUrl[1]);
          }

          const images: string[] = [];
          card.find('img').each((idx, imgEl) => {
            const src = $(imgEl).attr('src') || $(imgEl).attr('data-src') || $(imgEl).attr('data-lazy');
            if (src && src.startsWith('http') && !src.includes('data:image')) images.push(src);
          });

          const areaMatch = textNodes.match(/(\d+)\s*m²/i);
          const bedroomMatch = textNodes.match(/(\d+)\s*quarto/i) || textNodes.match(/(\d+)\s*dormit/i);
          const bathroomMatch = textNodes.match(/(\d+)\s*banheiro/i) || textNodes.match(/(\d+)\s*suíte/i);
          const parkingMatch = textNodes.match(/(\d+)\s*vaga/i);

          const locationParts = location.split('+');
          const stateStr = locationParts[0] ? locationParts[0].toUpperCase() : 'PR';
          const rawCity = locationParts[1] ? locationParts[1].replace(/-/g, ' ') : 'Curitiba';
          const cityStr = normalizeCityName(rawCity);
          const rawNeighborhoodFromUrl = locationParts[3] ? locationParts[3].replace(/-/g, ' ') : undefined;
          const neighborhoodStr = cleanNeighborhoodName(rawNeighborhoodFromUrl) || undefined;

          // Tenta extrair tipo da URL
          const typeFromUrl = sourceUrl.match(/(casa|apartamento|sobrado|terreno|cobertura|flat|comercial|lote)/i)?.[1];
          const typeFromTitle = title.match(/(Casa|Apartamento|Sobrado|Terreno|Comercial|Lote|Cobertura|Flat)/i)?.[1];
          const typeMatch = (typeFromTitle || typeFromUrl || 'Outros');

          // Aceita mesmo sem preço se tiver sourceId válido (para não perder imóveis)
          if (sourceUrl && sourceId && !sourceId.includes('vr-temp')) {
            properties.push({
              sourceId,
              sourceSite: this.siteName,
              sourceUrl,
              title: title.substring(0, 200),
              description: address || title,
              price,
              images,
              features: [],
              area: areaMatch ? parseInt(areaMatch[1]) : undefined,
              bedrooms: bedroomMatch ? parseInt(bedroomMatch[1]) : undefined,
              bathrooms: bathroomMatch ? parseInt(bathroomMatch[1]) : undefined,
              parkingSpaces: parkingMatch ? parseInt(parkingMatch[1]) : undefined,
              neighborhood: neighborhoodStr,
              city: cityStr,
              state: stateStr,
              type: typeMatch,
            });
          } else if (sourceUrl && price) {
            properties.push({
              sourceId,
              sourceSite: this.siteName,
              sourceUrl,
              title: title.substring(0, 200),
              description: address || title,
              price,
              images,
              features: [],
              area: areaMatch ? parseInt(areaMatch[1]) : undefined,
              bedrooms: bedroomMatch ? parseInt(bedroomMatch[1]) : undefined,
              bathrooms: bathroomMatch ? parseInt(bathroomMatch[1]) : undefined,
              parkingSpaces: parkingMatch ? parseInt(parkingMatch[1]) : undefined,
              neighborhood: neighborhoodStr,
              city: cityStr,
              state: stateStr,
              type: typeMatch,
            });
          }
        } catch (err) {}
      });

      const uniqueProps = Array.from(new Map(properties.map(item => [item.sourceId, item])).values());

      console.log(`[VivaReal] Página ${pageNum}: ${uniqueProps.length} imóveis extraídos`);

      if (uniqueProps.length === 0) {
        break;
      }

      if (onProgress) {
        await onProgress(uniqueProps);
      }

      allProperties = allProperties.concat(uniqueProps);
    }

    return allProperties;
  }
}
