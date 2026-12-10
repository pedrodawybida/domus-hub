import { Page } from 'playwright';
import * as cheerio from 'cheerio';
import { BaseScraper } from './base';
import { ScrapedProperty } from '../types';
import { normalizeCityName, cleanNeighborhoodName } from '../fix-db-cities-and-neighborhoods';

export class ZapImoveisScraper extends BaseScraper {
  siteName = 'zapimoveis';
  baseUrl = 'https://www.zapimoveis.com.br';

  async scrapeLocation(
    page: Page,
    location: string,
    onProgress?: (properties: ScrapedProperty[]) => Promise<void>
  ): Promise<ScrapedProperty[]> {
    console.log(`[Zap Imóveis] Navegando para buscar em: ${location}`);

    let allProperties: ScrapedProperty[] = [];
    const maxPages = 10; // Limite razoável para a extração

    for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
      // Usa a localização passada por parâmetro (ex: pr+curitiba++cabral)
      const url = `${this.baseUrl}/venda/imoveis/${location}/?pagina=${pageNum}`;

      console.log(`[Zap Imóveis] Acessando página ${pageNum} de ${maxPages}...`);

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 45000 });
        await page.waitForTimeout(4000);
      } catch (e) {
        console.error(`[Zap Imóveis] Erro ao acessar a página ${pageNum}. Parando paginação.`);
        break;
      }

      // Rolagem natural para carregar lazy images
      await page.evaluate(() => window.scrollTo(0, 1500));
      await page.waitForTimeout(2000);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight / 2));
      await page.waitForTimeout(2000);

      const html = await page.content();
      const $ = cheerio.load(html);

      const properties: ScrapedProperty[] = [];

      $('a[href*="/imovel/"]').each((i, el) => {
        try {
          const linkEl = $(el);
          const urlPath = linkEl.attr('href') || '';

          if (!urlPath.includes('/imovel/')) return;
          if (!urlPath.includes('id-')) return;

          const sourceUrl = urlPath.startsWith('http') ? urlPath : `${this.baseUrl}${urlPath}`;
          const idMatch = sourceUrl.match(/id-(\d+)/);
          const sourceId = idMatch ? idMatch[1] : `zap-temp-${pageNum}-${i}`;

          let card = linkEl;

          let title = card.find('h2').text().replace(/\n/g, '').trim();
          if (!title || title.length < 5) title = card.text().replace(/\n/g, '').trim().substring(0, 100);
          if (!title || title.length < 5) title = 'Imóvel no Zap Imóveis';

          let price: number | undefined = undefined;
          const textNodes = $(el).text();
          const priceMatches = textNodes.match(/R\$\s*([\d\.]+)/g);

          if (priceMatches && priceMatches.length > 0) {
            price = this.extractNumber(priceMatches[0]);
          }

          const images: string[] = [];
          $(el).find('img').each((idx, imgEl) => {
            const src = $(imgEl).attr('src') || $(imgEl).attr('data-src');
            if (src && src.startsWith('http')) images.push(src);
          });

          const areaMatch = title.match(/(\d+)\s*m²/i);
          const bedroomMatch = title.match(/(\d+)\s*quarto/i) || title.match(/(\d+)\s*dormit/i);
          const bathroomMatch = title.match(/(\d+)\s*banheiro/i) || title.match(/(\d+)\s*suíte/i);
          const parkingMatch = title.match(/(\d+)\s*vaga/i);

          // O bairro geralmente vem depois de "em ", seguido da cidade
          const typeRaw = title.match(/(Casa|Apartamento|Sobrado|Terreno|Comercial|Lote|Cobertura|Flat|Chácara)/i)?.[1] || 'Outros';
          const typeMatch = typeRaw.charAt(0).toUpperCase() + typeRaw.slice(1).toLowerCase();

          const locationParts = location.split('+');
          const stateStr = locationParts[0] ? locationParts[0].toUpperCase() : 'PR';

          const rawCity = locationParts[1] ? locationParts[1].replace(/-/g, ' ') : 'Curitiba';
          const cityStr = normalizeCityName(rawCity);
          const rawNeighborhoodFromUrl = locationParts[3] ? locationParts[3].replace(/-/g, ' ') : undefined;

          // Tenta obter o bairro do titulo, senão usa o da URL
          const neighborhoodMatch = title.match(/em\s+([^,]+?),\s*(Curitiba|São Paulo|Rio de Janeiro|PR|SP|RJ|São José|Colombo|Araucária)/i);
          const rawNeighborhood = neighborhoodMatch ? neighborhoodMatch[1].trim() : rawNeighborhoodFromUrl;
          const finalNeighborhood = cleanNeighborhoodName(rawNeighborhood) || undefined;

          if (sourceUrl && price) {
            properties.push({
              sourceId,
              sourceSite: this.siteName,
              sourceUrl,
              title,
              description: title,
              price,
              images,
              features: [],
              area: areaMatch ? parseInt(areaMatch[1]) : undefined,
              bedrooms: bedroomMatch ? parseInt(bedroomMatch[1]) : undefined,
              bathrooms: bathroomMatch ? parseInt(bathroomMatch[1]) : undefined,
              parkingSpaces: parkingMatch ? parseInt(parkingMatch[1]) : undefined,
              neighborhood: finalNeighborhood,
              type: typeMatch,
              city: cityStr,
              state: stateStr
            });
          }
        } catch (err) {}
      });

      const uniqueProps = Array.from(new Map(properties.map(item => [item.sourceId, item])).values());

      if (uniqueProps.length === 0) {
        console.log(`[Zap Imóveis] Nenhum imóvel encontrado na página ${pageNum}. Encerrando paginação.`);
        break;
      }

      // Envia os dados parciais de forma assíncrona para o motor principal salvar
      if (onProgress) {
        await onProgress(uniqueProps);
      }

      allProperties = allProperties.concat(uniqueProps);
    }

    return allProperties;
  }
}
