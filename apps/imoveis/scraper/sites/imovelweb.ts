import { Page } from 'playwright';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ScrapedProperty } from '../types';
import { normalizeCityName, cleanNeighborhoodName } from '../fix-db-cities-and-neighborhoods';

export class ImovelwebScraper extends BaseScraper {
  siteName = 'imovelweb';
  baseUrl = 'https://www.imovelweb.com.br';

  private buildUrl(location: string, pageNum: number): string {
    const parts = location.split('+');
    const citySlug = parts[1] ? parts[1].toLowerCase() : 'curitiba';
    const neighborhoodSlug = parts[3] ? parts[3].toLowerCase() : null;

    let path = `imoveis-venda-${citySlug}`;
    if (neighborhoodSlug) {
      path += `-${neighborhoodSlug}`;
    }

    if (pageNum > 1) {
      return `${this.baseUrl}/${path}-pagina-${pageNum}.html`;
    }
    return `${this.baseUrl}/${path}.html`;
  }

  async scrapeLocation(
    page: Page,
    location: string,
    onProgress?: (properties: ScrapedProperty[]) => Promise<void>
  ): Promise<ScrapedProperty[]> {
    console.log(`[Imovelweb] Buscando em: ${location}`);

    let allProperties: ScrapedProperty[] = [];
    const maxPages = 10;
    const globalSeenIds = new Set<string>(); // deduplicação global entre páginas

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      const url = this.buildUrl(location, pageNum);
      console.log(`[Imovelweb] Acessando página ${pageNum} de ${maxPages}: ${url}`);

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 35000 });
        await page.waitForTimeout(3000);
      } catch (e) {
        console.error(`[Imovelweb] Timeout página ${pageNum}. Continuando...`);
        break;
      }

      await page.evaluate(() => window.scrollTo(0, 1500));
      await page.waitForTimeout(1500);
      await page.evaluate(() => window.scrollTo(0, 3000));
      await page.waitForTimeout(1000);

      const html = await page.content();
      const $ = cheerio.load(html);

      const properties: ScrapedProperty[] = [];

      $('a[href*="/propriedades/"]').each((i, el) => {
        try {
          const linkEl = $(el);
          const urlPath = linkEl.attr('href') || '';
          if (!urlPath.includes('.html')) return;

          const sourceUrl = urlPath.startsWith('http') ? urlPath : `${this.baseUrl}${urlPath}`;

          const idMatch = sourceUrl.match(/-(\d{7,})\./);
          const sourceId = idMatch ? idMatch[1] : `iw-${pageNum}-${i}`;

          if (globalSeenIds.has(sourceId)) return;
          globalSeenIds.add(sourceId);

          // Navega para o card pai
          let card = linkEl.closest('div[class*="postingCard"], div[data-id], article, section[class*="posting"]');
          if (card.length === 0 || card.is('body') || card.is('html')) card = linkEl.parent().parent();
          if (card.length === 0) card = linkEl;

          const textNodes = card.text();

          let title = card.find('h2, h3, [class*="Title"], [class*="title"]').first().text().replace(/\s+/g, ' ').trim();
          const address = card.find('[class*="Location"], [class*="location"], [class*="Address"]').first().text().replace(/\s+/g, ' ').trim();
          if (!title || title.length < 5) title = address || 'Imóvel no Imovelweb';

          // Extrai preço: tenta texto do card e depois a URL
          let price: number | undefined = undefined;
          const priceInText = textNodes.match(/R\$\s*([\d\.]+)/g);
          if (priceInText && priceInText.length > 0) {
            price = this.extractNumber(priceInText[0]);
          }
          // Fallback: preço no slug da URL
          if (!price) {
            const priceInSlug = sourceUrl.match(/RS(\d+)/i);
            if (priceInSlug) price = parseInt(priceInSlug[1]);
          }

          // Imagens — ImovelWeb usa vários atributos de lazy load
          const images: string[] = [];
          card.find('img, [data-flickity-lazyload], [data-to-src], [data-src]').each((idx, imgEl) => {
            const el = $(imgEl);
            let src = el.attr('src')
              || el.attr('data-flickity-lazyload')
              || el.attr('data-to-src')
              || el.attr('data-src')
              || el.attr('data-lazy-src');
            if (!src) {
              const srcset = el.attr('srcset') || el.attr('data-srcset');
              if (srcset) src = srcset.split(',')[0].trim().split(' ')[0];
            }
            if (src) {
              if (src.startsWith('//')) src = `https:${src}`;
              if (src.startsWith('http') && !src.includes('data:image')) images.push(src);
            }
          });

          const areaMatch = textNodes.match(/(\d+)\s*m²/i);
          const bedroomMatch = textNodes.match(/(\d+)\s*quarto/i) || textNodes.match(/(\d+)\s*dorm/i);
          const bathroomMatch = textNodes.match(/(\d+)\s*banheiro/i) || textNodes.match(/(\d+)\s*ban\.?/i);
          const parkingMatch = textNodes.match(/(\d+)\s*vaga/i) || textNodes.match(/(\d+)\s*garagem/i);

          // ─── Localização (deve vir ANTES da validação de cidade) ───
          const locationParts = location.split('+');
          const stateStr = locationParts[0] ? locationParts[0].toUpperCase() : 'PR';
          const rawCity = locationParts[1] ? locationParts[1].replace(/-/g, ' ') : 'Curitiba';
          const cityStr = normalizeCityName(rawCity);
          const rawNeighborhoodFromUrl = locationParts[3] ? locationParts[3].replace(/-/g, ' ') : undefined;
          const neighborhoodStr = cleanNeighborhoodName(rawNeighborhoodFromUrl) || undefined;

          // ─── Validação de cidade ───
          // O ImovelWeb mistura anúncios patrocinados de outras cidades.
          // Verifica se o imóvel pertence à cidade esperada.
          const expectedCityRaw = rawCity.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const sourceUrlNorm = sourceUrl.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const titleNorm = title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
          const addressNorm = address.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

          // Cidades claramente erradas na URL (anúncios de SP, DF, GO, RJ etc.)
          const REGIOES_FORA = ['sao-paulo', 'brasilia', 'goiania', 'rio-de-janeiro', 'belo-horizonte', 'salvador', 'fortaleza', 'manaus', 'belem', 'campo-grande', 'cuiaba', 'porto-alegre'];
          const urlTemCidadeErrada = REGIOES_FORA.some(r => sourceUrlNorm.includes(r));

          if (urlTemCidadeErrada) return; // Rejeita anúncio de outra região

          const typeFromUrl = sourceUrl.match(/(apartamento|casa|sobrado|terreno|cobertura|flat|sala-comercial|lote)/i)?.[1];
          const typeFromTitle = title.match(/(Casa|Apartamento|Sobrado|Terreno|Comercial|Lote|Cobertura|Flat)/i)?.[1];
          const typeRaw = typeFromTitle || typeFromUrl || 'Outros';
          const typeMatch = typeRaw.charAt(0).toUpperCase() + typeRaw.slice(1).toLowerCase();

          // Aceita com ID longo (real) mesmo sem preço
          if (sourceUrl && idMatch) {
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

      console.log(`[Imovelweb] Página ${pageNum}: ${uniqueProps.length} imóveis extraídos`);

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
