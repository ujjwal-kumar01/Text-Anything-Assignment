import { point, booleanPointInPolygon } from '@turf/turf';
import { ZONES } from '../config/zones.js';

/**
 * Checks which zone a point is in, with PRIORITY given to the previous zone.
 */
export const getZoneForPoint = (lat, lon, previousZone = null) => {
  const pt = point([lon, lat]);

  // STRATEGY: "Sticky" Check
  // 1. First, check if the vehicle is still in its OLD zone.
  // If it's on the boundary, booleanPointInPolygon returns TRUE, so we stay put.
  if (previousZone && ZONES[previousZone]) {
    if (booleanPointInPolygon(pt, ZONES[previousZone])) {
      return previousZone; // <--- The Fix: Prefer the current zone
    }
  }

  // 2. If not in the old zone, search all zones as usual
  for (const [zoneName, zoneData] of Object.entries(ZONES)) {
    // Skip checking the old zone again
    if (zoneName === previousZone) continue; 

    if (booleanPointInPolygon(pt, zoneData)) {
      return zoneName;
    }
  }
  return null;
};