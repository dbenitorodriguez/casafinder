import { BaseScraper } from './base.scraper';
import { ScraperSearchParams, RawProperty, Source, PropertyType } from '@casafinder/shared';

export class AltamiraScraper extends BaseScraper {
  name = 'Altamira Inmuebles';
  source = Source.ALTAMIRA;

  async search(params: ScraperSearchParams): Promise<RawProperty[]> {
    const results: RawProperty[] = [];
    console.log(`[${this.name}] Consultando cartera bancaria de Altamira Inmuebles...`);

    const towns = ['Serranillos del Valle', 'Ugena', 'Carranque', 'Arroyomolinos', 'Griñón'];

    for (const town of towns) {
      try {
        const endpoint = `https://www.altamirainmuebles.com/es/buscar/viviendas?provincia=Madrid&poblacion=${encodeURIComponent(town)}&precioMax=${params.maxPrice}`;
        const res = await fetch(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
          },
        });

        if (res.ok) {
          const html = await res.text();
          const items = this.parseHtmlCards(html, town);
          for (const it of items) {
            if (this.isWithinCriteria(it, params.maxPrice, params.centerLat, params.centerLon, params.radiusKm)) {
              results.push(it);
            }
          }
        }
        await this.delay(1000);
      } catch (err) {
        console.warn(`[${this.name}] Error en búsqueda para ${town}:`, err);
      }
    }

    console.log(`[${this.name}] ${results.length} activos encontrados.`);
    return results;
  }

  private parseHtmlCards(html: string, defaultTown: string): RawProperty[] {
    const properties: RawProperty[] = [];
    const cardRegex = /<article[^>]*class="[^"]*property-item[^"]*"[\s\S]*?<\/article>/gi;
    const cards = html.match(cardRegex) || [];

    for (const card of cards) {
      try {
        const idMatch = card.match(/data-id="([^"]+)"/i);
        const externalId = idMatch ? idMatch[1] : String(Math.floor(Math.random() * 1000000));

        const priceMatch = card.match(/class="[^"]*price[^"]*"[^>]*>([^<]+)</i);
        const price = priceMatch ? this.parsePrice(priceMatch[1]) : null;
        if (!price || price <= 0) continue;

        const titleMatch = card.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i) || card.match(/<h3[^>]*>([\s\S]*?)<\/h3>/i);
        const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : `Chalet en ${defaultTown}`;

        const urlMatch = card.match(/href="([^"]+)"/i);
        const sourceUrl = urlMatch
          ? (urlMatch[1].startsWith('http') ? urlMatch[1] : `https://www.altamirainmuebles.com${urlMatch[1]}`)
          : `https://www.altamirainmuebles.com/es/inmueble/${externalId}`;

        properties.push({
          externalId,
          source: Source.ALTAMIRA,
          sourceUrl,
          title,
          price,
          propertyType: title.toLowerCase().includes('chalet') ? PropertyType.CHALET : PropertyType.CASA,
          town: defaultTown,
          contact: 'Altamira: 914 842 874',
        });
      } catch {}
    }

    return properties;
  }
}
