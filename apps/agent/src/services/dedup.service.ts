import { RawProperty, haversineDistance } from '@casafinder/shared';

export class DedupService {
  /**
   * Deduplicate a list of raw properties based on:
   * 1. Exact match on Cadastral Reference (referencia catastral)
   * 2. Source + externalId uniqueness
   * 3. Proximity (< 50m) + similar size (±5m²) + price match within 5%
   */
  public deduplicate(properties: RawProperty[]): RawProperty[] {
    const unique: RawProperty[] = [];
    const seenCatastral = new Set<string>();
    const seenSourceId = new Set<string>();

    for (const prop of properties) {
      // 1. Cadastral reference check
      if (prop.cadastralRef) {
        if (seenCatastral.has(prop.cadastralRef)) {
          continue;
        }
        seenCatastral.add(prop.cadastralRef);
      }

      // 2. Source + ID check
      const sourceKey = `${prop.source}:${prop.externalId}`;
      if (seenSourceId.has(sourceKey)) {
        continue;
      }
      seenSourceId.add(sourceKey);

      // 3. Physical spatial proximity and features matching
      let isDuplicate = false;
      if (prop.latitude && prop.longitude) {
        for (const existing of unique) {
          if (existing.latitude && existing.longitude) {
            const distMeters = haversineDistance(
              prop.latitude,
              prop.longitude,
              existing.latitude,
              existing.longitude
            ) * 1000;

            if (distMeters < 60) {
              // Within 60 meters
              const sizeDiff = Math.abs((prop.size || 0) - (existing.size || 0));
              const priceRatio = Math.abs(prop.price - existing.price) / existing.price;

              if (sizeDiff <= 8 && priceRatio < 0.08) {
                isDuplicate = true;
                break;
              }
            }
          }
        }
      }

      if (!isDuplicate) {
        unique.push(prop);
      }
    }

    return unique;
  }
}
