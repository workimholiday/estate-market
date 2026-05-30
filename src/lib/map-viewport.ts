import type { Coordinate, MapBounds, MapViewport } from "@/types/map";

export const INITIAL_MAP_VIEWPORT: MapViewport = createViewport({
  center: { lat: 37.532, lng: 126.986 },
  zoom: 12,
});

export const DISTRICT_CENTERS: Record<string, Coordinate> = {
  서초구: { lat: 37.5048, lng: 126.999 },
  성동구: { lat: 37.5446, lng: 127.0446 },
  마포구: { lat: 37.552, lng: 126.936 },
  강남구: { lat: 37.501, lng: 127.036 },
};

export function clampZoom(zoom: number) {
  return Math.min(16, Math.max(10, zoom));
}

export function getBoundsFromCenter(center: Coordinate, zoom: number): MapBounds {
  const normalizedZoom = clampZoom(zoom);
  const latSpan = 0.42 / 2 ** (normalizedZoom - 10);
  const lngSpan = 0.68 / 2 ** (normalizedZoom - 10);

  return {
    north: center.lat + latSpan / 2,
    south: center.lat - latSpan / 2,
    east: center.lng + lngSpan / 2,
    west: center.lng - lngSpan / 2,
  };
}

export function createViewport({
  center,
  zoom,
}: {
  center: Coordinate;
  zoom: number;
}): MapViewport {
  const normalizedZoom = clampZoom(zoom);

  return {
    center,
    zoom: normalizedZoom,
    bounds: getBoundsFromCenter(center, normalizedZoom),
  };
}

export function createDistrictViewport(district: string) {
  const center = DISTRICT_CENTERS[district] ?? INITIAL_MAP_VIEWPORT.center;
  return createViewport({ center, zoom: district === "all" ? 12 : 13 });
}

export function isCoordinateInBounds(
  coordinate: Coordinate,
  bounds: MapBounds,
) {
  return (
    coordinate.lat <= bounds.north &&
    coordinate.lat >= bounds.south &&
    coordinate.lng <= bounds.east &&
    coordinate.lng >= bounds.west
  );
}

export function projectCoordinateToPercent(
  coordinate: Coordinate,
  bounds: MapBounds,
) {
  const x = ((coordinate.lng - bounds.west) / (bounds.east - bounds.west)) * 100;
  const y = ((bounds.north - coordinate.lat) / (bounds.north - bounds.south)) * 100;

  return {
    x,
    y,
    visible: x >= -8 && x <= 108 && y >= -8 && y <= 108,
  };
}

export function panViewport(
  viewport: MapViewport,
  direction: "north" | "south" | "east" | "west",
) {
  const latSpan = viewport.bounds.north - viewport.bounds.south;
  const lngSpan = viewport.bounds.east - viewport.bounds.west;
  const distance = 0.28;
  const nextCenter = { ...viewport.center };

  if (direction === "north") nextCenter.lat += latSpan * distance;
  if (direction === "south") nextCenter.lat -= latSpan * distance;
  if (direction === "east") nextCenter.lng += lngSpan * distance;
  if (direction === "west") nextCenter.lng -= lngSpan * distance;

  return createViewport({ center: nextCenter, zoom: viewport.zoom });
}

export function zoomViewport(viewport: MapViewport, delta: number) {
  return createViewport({
    center: viewport.center,
    zoom: viewport.zoom + delta,
  });
}
