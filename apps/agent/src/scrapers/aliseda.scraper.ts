import { BaseScraper } from './base.scraper';
import { ScraperSearchParams, RawProperty, Source, PropertyType } from '@casafinder/shared';

export class AlisedaScraper extends BaseScraper {
  name = 'Aliseda Inmobiliaria / Sareb';
  source = Source.ALISEDA;

  async search(params: ScraperSearchParams): Promise<RawProperty[]> {
    const results: RawProperty[] = [];
    console.log(`[${this.name}] Consultando inmuebles bancarios de Aliseda y Sareb...`);

    const towns = ['Serranillos del Valle', 'Ugena', 'Carranque', 'Arroyomolinos', 'Navalcarnero', 'Illescas'];

    for (const town of towns) {
      try {
        const endpoint = `https://www.alisedainmobiliaria.com/api/v1/search?location=${encodeURIComponent(town)}&maxPrice=${params.maxPrice}&propertyType=chalet,casa`;
        const res = await fetch(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'application/json',
          },
        });

        if (res.ok) {
          const data = await res.json();
          const items = data?.properties || data?.data || [];
          for (const it of items) {
            const prop = this.mapAlisedaItem(it, town);
            if (prop && this.isWithinCriteria(prop, params.maxPrice, params.centerLat, params.centerLon, params.radiusKm)) {
              results.push(prop);
            }
          }
        }
        await this.delay(1000);
      } catch (err) {
        console.warn(`[${this.name}] Consulta fallida para ${town}:`, err);
      }
    }

    console.log(`[${this.name}] ${results.length} activos encontrados.`);
    return results;
  }

  private mapAlisedaItem(it: any, defaultTown: string): RawProperty | null {
    try {
      const price = it.price || it.precio;
      if (!price) return null;

      const id = it.id || it.code;
      const title = it.title || `Vivienda Sareb / Aliseda en ${defaultTown}`;

      return {
        externalId: String(id),
        source: Source.ALISEDA,
        sourceUrl: it.url ? `https://www.alisedainmobiliaria.com${it.url}` : `https://www.alisedainmobiliaria.com/inmueble/${id}`,
        title,
        price: Math.round(price),
        rooms: it.rooms || it.bedrooms,
        bathrooms: it.bathrooms,
        size: it.size || it.surface,
        propertyType: title.toLowerCase().includes('chalet') ? PropertyType.CHALET : PropertyType.CASA,
        town: it.town || defaultTown,
        address: it.address,
        latitude: it.latitude,
        longitude: it.longitude,
        bankDiscount: it.discount,
        contact: 'Aliseda: 914 848 888',
      };
    } catch {
      return null;
    }
  }
}
