import { Page } from 'playwright';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ScrapedProperty } from '../types';
import { normalizeCityName, cleanNeighborhoodName } from '../fix-db-cities-and-neighborhoods';

export class ChavesNaMaoScraper extends BaseScraper {
  siteName = 'chavesnamao';
  baseUrl = 'https://www.chavesnamao.com.br';

  private buildUrl(location: string, pageNum: number): string {
    const parts = location.split('+');
    const stateSlug = parts[0] ? parts[0].toLowerCase() : 'pr';
    const citySlug = parts[1] ? parts[1].toLowerCase() : 'curitiba';
    const neighborhoodSlug = parts[3] ? parts[3].toLowerCase() : null;

    let path = `imoveis-a-venda/${stateSlug}-${citySlug}`;
    if (neighborhoodSlug) {
      path += `/${neighborhoodSlug}`;
    }

    if (pageNum > 1) {
      return `${this.baseUrl}/${path}/?pagina=${pageNum}`;
    }
    return `${this.baseUrl}/${path}/`;
  }

  async scrapeLocation(
    page: Page,
    location: string,
    onProgress?: (properties: ScrapedProperty[]) => Promise<void>
  ): Promise<ScrapedProperty[]> {
    console.log(`[Chaves na Mão] Buscando em: ${location}`);

    let allProperties: ScrapedProperty[] = [];
    const maxPages = 10;
    const globalSeenIds = new Set<string>(); // deduplicação global entre páginas

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const url = this.buildUrl(location, pageNum);
      console.log(`[Chaves na Mão] Acessando página ${pageNum} de ${maxPages}: ${url}`);

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
        await page.waitForTimeout(3500);
      } catch (e) {
        console.error(`[Chaves na Mão] Timeout página ${pageNum}. Continuando...`);
        break;
      }

      await page.evaluate(() => window.scrollTo(0, 1500));
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, 3000));
      await page.waitForTimeout(1000);

      const html = await page.content();
      const $ = cheerio.load(html);

      const properties: ScrapedProperty[] = [];

      // Chaves na Mão: links de imóvel ficam em a[href*="/imovel/"] e têm preço na URL
      $('a[href*="/imovel/"]').each((i, el) => {
        try {
          const linkEl = $(el);
          const urlPath = linkEl.attr('href') || '';

          // Filtra só links de imóvel real (tem /id-NUMERO/ no final)
          if (!urlPath.match(/\/id-\d+/)) return;

          const sourceUrl = urlPath.startsWith('http') ? urlPath : `${this.baseUrl}${urlPath}`;

          // Extrai ID do imóvel da URL
          const idMatch = sourceUrl.match(/\/id-(\d+)/);
          if (!idMatch) return;
          const sourceId = idMatch[1];

          if (globalSeenIds.has(sourceId)) return;
          globalSeenIds.add(sourceId);

          // Extrai preço direto da URL — ex: RS3895000
          let price: number | undefined = undefined;
          const priceInUrl = sourceUrl.match(/RS(\d+)/i);
          if (priceInUrl) {
            price = parseInt(priceInUrl[1]);
          }

          // Extrai infos da URL — ex: /imovel/apartamento-a-venda-3-quartos-pr-curitiba-batel-219m2-RS3650000/id-43237049/
          const urlSlug = sourceUrl.split('/imovel/')[1] || '';

          // Tipo a partir do slug
          const typeFromSlug = urlSlug.match(/^(casa|apartamento|sobrado|terreno|sala-comercial|cobertura|flat|lote|fazenda)/i)?.[1] || 'Outros';
          const typeFormatted = typeFromSlug.charAt(0).toUpperCase() + typeFromSlug.slice(1).toLowerCase();

          // Área a partir do slug — ex: 219m2
          const areaInUrl = urlSlug.match(/(\d+)m2/i);
          const area = areaInUrl ? parseInt(areaInUrl[1]) : undefined;

          // Quartos a partir do slug
          const bedroomsInUrl = urlSlug.match(/(\d+)-quartos/i) || urlSlug.match(/(\d+)-dormitorios/i);
          const bedrooms = bedroomsInUrl ? parseInt(bedroomsInUrl[1]) : undefined;

          // Localização
          const locationParts = location.split('+');
          const stateStr = locationParts[0] ? locationParts[0].toUpperCase() : 'PR';
          const rawCity = locationParts[1] ? locationParts[1].replace(/-/g, ' ') : 'Curitiba';
          const cityStr = normalizeCityName(rawCity);
          const rawNeighborhoodFromUrl = locationParts[3] ? locationParts[3].replace(/-/g, ' ') : undefined;
          const neighborhoodStr = cleanNeighborhoodName(rawNeighborhoodFromUrl) || undefined;

          // Tenta pegar mais infos do card HTML se disponível
          let card = linkEl.closest('article, [class*="card"], [class*="Card"], [data-id]');
          if (card.length === 0 || card.is('body') || card.is('html')) {
            card = linkEl.parent();
          }

          const textNodes = card.text();

          // Título: da tag title do link, h2/h3 do card ou monta a partir do slug
          let rawTitle = linkEl.attr('title') || linkEl.attr('aria-label') || '';
          if (!rawTitle) rawTitle = card.find('h2, h3').first().text().trim();
          if (!rawTitle || rawTitle.length < 5) {
            // Monta título do slug
            const slugParts = urlSlug.split('-').slice(0, 8).join(' ');
            rawTitle = slugParts.charAt(0).toUpperCase() + slugParts.slice(1);
          }
          const title = rawTitle.replace(/\s+/g, ' ').trim().substring(0, 200);

          // Banheiros e vagas do card
          const bathroomMatch = textNodes.match(/(\d+)\s*ban/i);
          const parkingMatch = textNodes.match(/(\d+)\s*vaga/i);

          const images: string[] = [];
          card.find('img').each((idx, imgEl) => {
            const src = $(imgEl).attr('src') || $(imgEl).attr('data-src');
            if (src && src.startsWith('http') && !src.includes('data:image')) images.push(src);
          });

          // Salva mesmo sem preço se tiver ID válido (para imóveis com preço oculto)
          if (sourceUrl && sourceId) {
            properties.push({
              sourceId,
              sourceSite: this.siteName,
              sourceUrl,
              title: title || `Imóvel em ${cityStr}`,
              description: title || `Imóvel em ${cityStr}`,
              price,
              images,
              features: [],
              area,
              bedrooms,
              bathrooms: bathroomMatch ? parseInt(bathroomMatch[1]) : undefined,
              parkingSpaces: parkingMatch ? parseInt(parkingMatch[1]) : undefined,
              neighborhood: neighborhoodStr,
              city: cityStr,
              state: stateStr,
              type: typeFormatted,
            });
          }
        } catch (err) {}
      });

      const uniqueProps = Array.from(new Map(properties.map(item => [item.sourceId, item])).values());

      console.log(`[Chaves na Mão] Página ${pageNum}: ${uniqueProps.length} imóveis extraídos`);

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
