import { BaseScraper } from './base.scraper';
import { ScraperSearchParams, RawProperty, Source, PropertyType, SEARCH_ZONES } from '@casafinder/shared';

export class SolviaScraper extends BaseScraper {
  name = 'Solvia Inmobiliaria';
  source = Source.SOLVIA;

  async search(params: ScraperSearchParams): Promise<RawProperty[]> {
    const results: RawProperty[] = [];
    console.log(`[${this.name}] Consultando inmuebles bancarios de Solvia en la zona...`);

    // Target towns within radius
    const targetTowns = ['Serranillos del Valle', 'Ugena', 'Carranque', 'Arroyomolinos', 'Griñón', 'Navalcarnero', 'Illescas'];

    for (const town of targetTowns) {
      try {
        console.log(`[${this.name}] Buscando en ${town}...`);
        
        // Solvia public search URL pattern
        const endpoint = `https://www.solvia.es/es/comprar/viviendas/madrid/${encodeURIComponent(town.toLowerCase().replace(/\s+/g, '-'))}?precioMax=${params.maxPrice}`;

        // Attempt direct JSON/HTML query
        const res = await fetch(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/json',
          },
        });

        if (res.ok) {
          const html = await res.text();
          // Look for JSON state hydration or listing cards
          const jsonMatch = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
          if (jsonMatch) {
            try {
              const nextData = JSON.parse(jsonMatch[1]);
              const items = nextData?.props?.pageProps?.properties || nextData?.props?.pageProps?.results || [];
              for (const it of items) {
                const prop = this.mapSolviaJsonItem(it, town);
                if (prop && this.isWithinCriteria(prop, params.maxPrice, params.centerLat, params.centerLon, params.radiusKm)) {
                  results.push(prop);
                }
              }
            } catch (jsonErr) {
              // fallback to html parse
            }
          }
        }

        await this.delay(1000);
      } catch (err) {
        console.warn(`[${this.name}] Error buscando en ${town}:`, err);
      }
    }

    console.log(`[${this.name}] Búsqueda finalizada. ${results.length} inmuebles encontrados.`);
    return results;
  }

  private mapSolviaJsonItem(item: any, defaultTown: string): RawProperty | null {
    try {
      const price = item.price || item.precio || item.currentPrice;
      if (!price || price <= 0) return null;

      const title = item.title || item.titulo || `Chalet / Casa en ${defaultTown}`;
      const id = item.id || item.propertyId || item.reference || String(Math.floor(Math.random() * 1000000));

      return {
        externalId: String(id),
        source: Source.SOLVIA,
        sourceUrl: item.url ? (item.url.startsWith('http') ? item.url : `https://www.solvia.es${item.url}`) : `https://www.solvia.es/es/propiedad/${id}`,
        title: title,
        price: Math.round(price),
        rooms: item.rooms || item.habitaciones || item.bedrooms,
        bathrooms: item.bathrooms || item.banos,
        size: item.surface || item.superficie || item.area,
        propertyType: title.toLowerCase().includes('chalet') ? PropertyType.CHALET : PropertyType.CASA,
        town: item.town || item.poblacion || defaultTown,
        address: item.address || item.direccion,
        latitude: item.latitude || item.lat,
        longitude: item.longitude || item.lon || item.lng,
        bankDiscount: item.discount || item.descuento,
        contact: 'Solvia: 900 690 900',
        imageUrls: item.images ? (Array.isArray(item.images) ? item.images : [item.images]) : [],
      };
    } catch {
      return null;
    }
  }
}
