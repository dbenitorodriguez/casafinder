import { BaseScraper } from './base.scraper';
import { ScraperSearchParams, RawProperty, Source, PropertyType } from '@casafinder/shared';

export class HayaScraper extends BaseScraper {
  name = 'Haya Real Estate';
  source = Source.HAYA;

  async search(params: ScraperSearchParams): Promise<RawProperty[]> {
    const results: RawProperty[] = [];
    console.log(`[${this.name}] Consultando cartera bancaria de Haya...`);

    const towns = ['Serranillos del Valle', 'Ugena', 'Carranque', 'Arroyomolinos', 'Navalcarnero', 'Griñón'];

    for (const town of towns) {
      try {
        console.log(`[${this.name}] Buscando en ${town}...`);
        const endpoint = `https://www.haya.es/api/v1/inmuebles/buscar?provincia=madrid&municipio=${encodeURIComponent(town)}&precioHasta=${params.maxPrice}&tipoInmueble=vivienda`;

        const res = await fetch(endpoint, {
          headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
            'Accept': 'application/json',
          },
        });

        if (res.ok) {
          const data = await res.json();
          const items = data?.inmuebles || data?.items || [];
          for (const it of items) {
            const prop = this.mapHayaItem(it, town);
            if (prop && this.isWithinCriteria(prop, params.maxPrice, params.centerLat, params.centerLon, params.radiusKm)) {
              results.push(prop);
            }
          }
        }
        await this.delay(1000);
      } catch (err) {
        console.warn(`[${this.name}] Consulta no disponible para ${town}:`, err);
      }
    }

    console.log(`[${this.name}] ${results.length} activos encontrados.`);
    return results;
  }

  private mapHayaItem(it: any, defaultTown: string): RawProperty | null {
    try {
      const price = it.precio || it.precioVenta || it.price;
      if (!price) return null;

      const id = it.id || it.referencia || it.codigo;
      const title = it.titulo || it.tipologia || `Vivienda Bancaria en ${defaultTown}`;

      return {
        externalId: String(id),
        source: Source.HAYA,
        sourceUrl: it.url ? `https://www.haya.es${it.url}` : `https://www.haya.es/inmuebles/${id}`,
        title: title,
        price: Math.round(price),
        rooms: it.dormitorios || it.habitaciones,
        bathrooms: it.banos,
        size: it.superficie || it.m2Construidos,
        propertyType: title.toLowerCase().includes('chalet') ? PropertyType.CHALET : PropertyType.CASA,
        town: it.municipio || defaultTown,
        address: it.direccion,
        latitude: it.coordenadas?.lat || it.lat,
        longitude: it.coordenadas?.lng || it.lon,
        bankDiscount: it.descuento,
        contact: 'Haya Real Estate: 917 877 877',
      };
    } catch {
      return null;
    }
  }
}
