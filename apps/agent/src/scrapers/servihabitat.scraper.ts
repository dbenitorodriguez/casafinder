import { BaseScraper } from './base.scraper';
import { ScraperSearchParams, RawProperty, Source, PropertyType } from '@casafinder/shared';

export class ServihabitatScraper extends BaseScraper {
  name = 'Servihabitat';
  source = Source.SERVIHABITAT;

  async search(params: ScraperSearchParams): Promise<RawProperty[]> {
    const results: RawProperty[] = [];
    console.log(`[${this.name}] Consultando inmuebles bancarios de Servihabitat...`);

    const towns = ['Serranillos del Valle', 'Ugena', 'Carranque', 'Arroyomolinos', 'Navalcarnero'];

    for (const town of towns) {
      try {
        const endpoint = `https://www.servihabitat.com/es/inmuebles/viviendas/madrid/${encodeURIComponent(town.toLowerCase())}?precioMax=${params.maxPrice}`;
        const res = await fetch(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'text/html,application/json',
          },
        });

        if (res.ok) {
          const html = await res.text();
          // Extract JSON data or property listings
          const jsonMatch = html.match(/window\.__INITIAL_STATE__\s*=\s*(\{[\s\S]*?\});/i);
          if (jsonMatch) {
            try {
              const state = JSON.parse(jsonMatch[1]);
              const items = state?.properties?.list || [];
              for (const it of items) {
                const prop = this.mapServihabitatItem(it, town);
                if (prop && this.isWithinCriteria(prop, params.maxPrice, params.centerLat, params.centerLon, params.radiusKm)) {
                  results.push(prop);
                }
              }
            } catch {}
          }
        }
        await this.delay(1000);
      } catch (err) {
        console.warn(`[${this.name}] Error consultando ${town}:`, err);
      }
    }

    console.log(`[${this.name}] ${results.length} activos encontrados.`);
    return results;
  }

  private mapServihabitatItem(it: any, defaultTown: string): RawProperty | null {
    try {
      const price = it.price || it.precio;
      if (!price) return null;

      const id = it.id || it.propertyId || it.ref;
      const title = it.title || `Vivienda Servihabitat en ${defaultTown}`;

      return {
        externalId: String(id),
        source: Source.SERVIHABITAT,
        sourceUrl: it.url ? `https://www.servihabitat.com${it.url}` : `https://www.servihabitat.com/es/inmueble/${id}`,
        title: title,
        price: Math.round(price),
        rooms: it.bedrooms || it.rooms,
        bathrooms: it.bathrooms,
        size: it.surface || it.area,
        propertyType: title.toLowerCase().includes('chalet') ? PropertyType.CHALET : PropertyType.CASA,
        town: it.town || defaultTown,
        address: it.address,
        latitude: it.latitude,
        longitude: it.longitude,
        bankDiscount: it.discount,
        contact: 'Servihabitat: 942 049 000',
      };
    } catch {
      return null;
    }
  }
}
