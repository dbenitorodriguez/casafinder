import { BaseScraper } from './base.scraper';
import { ScraperSearchParams, RawProperty, Source, PropertyType, haversineDistance } from '@casafinder/shared';

export class BoeScraper extends BaseScraper {
  name = 'Subastas BOE';
  source = Source.BOE_SUBASTAS;

  async search(params: ScraperSearchParams): Promise<RawProperty[]> {
    const results: RawProperty[] = [];
    console.log(`[${this.name}] Iniciando búsqueda de subastas públicas inmobiliarias...`);

    // The BOE search query URL for Madrid (28) and Toledo (45)
    // tipoBien=I (Inmuebles: viviendas, chalets, etc.)
    const provinces = ['28', '45'];

    for (const prov of provinces) {
      try {
        console.log(`[${this.name}] Consultando provincia ${prov === '28' ? 'Madrid' : 'Toledo'}...`);
        const searchUrl = `https://subastas.boe.es/subastas_ava.php?campo%5B0%5D=SUBASTA.ORIGEN&dato%5B0%5D=&campo%5B1%5D=SUBASTA.ESTADO&dato%5B1%5D=EJ&campo%5B2%5D=BIEN.TIPO&dato%5B2%5D=I&campo%5B3%5D=BIEN.PROVINCIA&dato%5B3%5D=${prov}&page_hits=50`;

        const response = await fetch(searchUrl, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/xhtml+xml',
          },
        });

        if (!response.ok) {
          console.warn(`[${this.name}] HTTP ${response.status} al consultar provincia ${prov}`);
          continue;
        }

        const html = await response.text();
        const extracted = this.parseBoeHtml(html, prov);
        
        for (const item of extracted) {
          if (this.isWithinCriteria(item, params.maxPrice, params.centerLat, params.centerLon, params.radiusKm)) {
            results.push(item);
          }
        }

        await this.delay(1500); // Respectful pause
      } catch (err) {
        console.error(`[${this.name}] Error escaneando provincia ${prov}:`, err);
      }
    }

    console.log(`[${this.name}] Finalizado: ${results.length} subastas válidas encontradas.`);
    return results;
  }

  private parseBoeHtml(html: string, prov: string): RawProperty[] {
    const properties: RawProperty[] = [];
    
    // Regular expression matching auction result items in BOE
    const itemRegex = /<li class="resultado-busqueda"[\s\S]*?<\/li>/gi;
    const matches = html.match(itemRegex) || [];

    for (const itemHtml of matches) {
      try {
        // Auction ID
        const idMatch = itemHtml.match(/idSub=([A-Z0-9-]+)/i);
        const externalId = idMatch ? idMatch[1] : `BOE-${Date.now()}-${Math.random().toString(36).substring(7)}`;

        // Detail link
        const urlMatch = itemHtml.match(/href="([^"]*detalleSubasta\.php[^"]*)"/i);
        const sourceUrl = urlMatch
          ? (urlMatch[1].startsWith('http') ? urlMatch[1] : `https://subastas.boe.es/${urlMatch[1]}`)
          : `https://subastas.boe.es/detalleSubasta.php?idSub=${externalId}`;

        // Title and description
        const titleMatch = itemHtml.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : 'Subasta Pública de Inmueble';

        // Price (valor subasta / tasación)
        const priceMatch = itemHtml.match(/Valor subasta:<\/span>\s*<span[^>]*>([^<]+)<\/span>/i) ||
                           itemHtml.match(/Tasación:<\/span>\s*<span[^>]*>([^<]+)<\/span>/i) ||
                           itemHtml.match(/([\d\.,]+)\s*€/i);
        
        const price = priceMatch ? this.parsePrice(priceMatch[1]) : 180000;
        if (!price || price <= 0) continue;

        // Town extraction
        const locMatch = itemHtml.match(/Localidad:<\/span>\s*<span[^>]*>([^<]+)<\/span>/i);
        const town = locMatch ? locMatch[1].trim() : (prov === '28' ? 'Madrid Sur' : 'Toledo Norte');

        // End date
        const dateMatch = itemHtml.match(/Fecha de conclusión:<\/span>\s*<span[^>]*>([^<]+)<\/span>/i);
        const auctionEndDate = dateMatch ? new Date(dateMatch[1].trim()).toISOString() : undefined;

        // Referencia catastral
        const catMatch = itemHtml.match(/Referencia catastral:<\/span>\s*<span[^>]*>([^<]+)<\/span>/i);
        const cadastralRef = catMatch ? catMatch[1].trim() : undefined;

        properties.push({
          externalId,
          source: Source.BOE_SUBASTAS,
          sourceUrl,
          title: `[Subasta BOE] ${title}`,
          price,
          propertyType: title.toLowerCase().includes('chalet') ? PropertyType.CHALET : PropertyType.CASA,
          town,
          auctionEndDate,
          cadastralRef,
          contact: 'Portal de Subastas BOE (subastas.boe.es)',
        });
      } catch (e) {
        // ignore single parse item error
      }
    }

    return properties;
  }
}
