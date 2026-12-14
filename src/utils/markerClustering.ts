import type { WeatherDisruptionEvent, WeatherDisruptionSeverity } from '../types/atlas';

export interface ProjectedHazardInput {
  event: WeatherDisruptionEvent;
  x: number;
  y: number;
}

export interface HazardMarkerCluster {
  id: string;
  x: number;
  y: number;
  centerCoordinates: [number, number];
  events: WeatherDisruptionEvent[];
  highestSeverity: WeatherDisruptionSeverity;
  isSingle: boolean;
}

const SEVERITY_RANK: Record<WeatherDisruptionSeverity, number> = {
  red: 3,
  orange: 2,
  advisory: 1,
};

/**
 * Deterministic screen-space spatial clustering for map hazard markers.
 * Keeps `selectedId` unclustered so an active hazard pin stays individually clickable,
 * and collapses dense overlapping pins into count badges when zoomed out.
 */
export function clusterProjectedHazards(
  projected: readonly ProjectedHazardInput[],
  options?: { radiusPx?: number; selectedId?: string | null }
): HazardMarkerCluster[] {
  const radius = Math.max(0, options?.radiusPx ?? 26);
  const selectedId = options?.selectedId ?? null;

  if (radius <= 0 || projected.length <= 1) {
    return projected.map((item) => ({
      id: item.event.id,
      x: item.x,
      y: item.y,
      centerCoordinates: item.event.coordinates,
      events: [item.event],
      highestSeverity: item.event.severity,
      isSingle: true,
    }));
  }

  // Process highest severity first so cluster anchors lock onto major alerts
  const sorted = [...projected].sort(
    (a, b) => (SEVERITY_RANK[b.event.severity] ?? 1) - (SEVERITY_RANK[a.event.severity] ?? 1)
  );
  const radiusSq = radius * radius;
  const clusters: Array<{
    sumX: number;
    sumY: number;
    sumLon: number;
    sumLat: number;
    anchorX: number;
    anchorY: number;
    events: WeatherDisruptionEvent[];
    highestSeverity: WeatherDisruptionSeverity;
    pinned: boolean;
  }> = [];

  for (const item of sorted) {
    const isSelected = Boolean(selectedId && item.event.id === selectedId);
    if (isSelected) {
      clusters.push({
        sumX: item.x,
        sumY: item.y,
        sumLon: item.event.coordinates[0],
        sumLat: item.event.coordinates[1],
        anchorX: item.x,
        anchorY: item.y,
        events: [item.event],
        highestSeverity: item.event.severity,
        pinned: true,
      });
      continue;
    }

    let matched: (typeof clusters)[number] | null = null;
    for (const c of clusters) {
      if (c.pinned) continue;
      const dx = item.x - c.anchorX;
      const dy = item.y - c.anchorY;
      if (dx * dx + dy * dy <= radiusSq) {
        matched = c;
        break;
      }
    }

    if (matched) {
      matched.events.push(item.event);
      matched.sumX += item.x;
      matched.sumY += item.y;
      matched.sumLon += item.event.coordinates[0];
      matched.sumLat += item.event.coordinates[1];
      if ((SEVERITY_RANK[item.event.severity] ?? 1) > (SEVERITY_RANK[matched.highestSeverity] ?? 1)) {
        matched.highestSeverity = item.event.severity;
      }
    } else {
      clusters.push({
        sumX: item.x,
        sumY: item.y,
        sumLon: item.event.coordinates[0],
        sumLat: item.event.coordinates[1],
        anchorX: item.x,
        anchorY: item.y,
        events: [item.event],
        highestSeverity: item.event.severity,
        pinned: false,
      });
    }
  }

  return clusters.map((c) => {
    const n = c.events.length;
    const isSingle = n === 1;
    return {
      id: isSingle ? c.events[0].id : `cluster-${c.events[0].id}-${n}`,
      x: c.sumX / n,
      y: c.sumY / n,
      centerCoordinates: [c.sumLon / n, c.sumLat / n],
      events: c.events,
      highestSeverity: c.highestSeverity,
      isSingle,
    };
  });
}

/**
 * Computes clustering radius in pixels based on current map zoom.
 * Returns 0 when zoomed deep enough that individual markers have breathing room.
 */
export function hazardClusterRadiusForZoom(zoom: number): number {
  if (zoom >= 2.5) return 0;
  if (zoom >= 1.8) return 16;
  return 28;
}
