import type { Coordinate, MapBounds } from "@/types/map";
import { REGION_CENTERS } from "@/lib/public-data/region-centers";

export type PublicRegion = {
  name: string;
  shortName: string;
  sidoName: string;
  lawdCd: string;
  center: Coordinate;
};

export const PUBLIC_REGIONS: PublicRegion[] = REGION_CENTERS.map((region) => ({
  ...region,
  center: { ...region.center },
}));

export const SEOUL_REGIONS = PUBLIC_REGIONS.filter(
  (region) => region.sidoName === "서울특별시",
);

function normalizeRegionQuery(value: string) {
  return value.replace(/\s+/g, "").toLowerCase();
}

function compactSidoName(value: string) {
  return value
    .replace("특별자치도", "")
    .replace("특별자치시", "")
    .replace("특별시", "")
    .replace("광역시", "")
    .replace("도", "");
}

function getRegionAliases(region: PublicRegion) {
  const compactSido = compactSidoName(region.sidoName);

  return [
    region.name,
    region.shortName,
    `${region.sidoName} ${region.shortName}`,
    `${compactSido} ${region.shortName}`,
  ];
}

function isRegionCenterInBounds(region: PublicRegion, bounds: MapBounds) {
  return (
    region.center.lat <= bounds.north &&
    region.center.lat >= bounds.south &&
    region.center.lng <= bounds.east &&
    region.center.lng >= bounds.west
  );
}

function getCoordinateDistance(left: Coordinate, right: Coordinate) {
  return (left.lat - right.lat) ** 2 + (left.lng - right.lng) ** 2;
}

function expandBounds(bounds: MapBounds, paddingRatio: number) {
  const latPadding = (bounds.north - bounds.south) * paddingRatio;
  const lngPadding = (bounds.east - bounds.west) * paddingRatio;

  return {
    north: bounds.north + latPadding,
    south: bounds.south - latPadding,
    east: bounds.east + lngPadding,
    west: bounds.west - lngPadding,
  };
}

export function matchesRegionQuery(region: PublicRegion, query: string) {
  const normalizedQuery = normalizeRegionQuery(query);
  if (!normalizedQuery) return true;

  return getRegionAliases(region).some((alias) =>
    normalizeRegionQuery(alias).includes(normalizedQuery),
  );
}

export function getRegionByName(name: string) {
  const normalizedName = normalizeRegionQuery(name);

  return PUBLIC_REGIONS.find((region) => {
    return getRegionAliases(region).some(
      (alias) => normalizeRegionQuery(alias) === normalizedName,
    );
  });
}

export function getRegionByLawdCd(lawdCd: string) {
  return PUBLIC_REGIONS.find((region) => region.lawdCd === lawdCd);
}

export function getRegionsInBounds(bounds: MapBounds) {
  return PUBLIC_REGIONS.filter((region) => isRegionCenterInBounds(region, bounds));
}

export function getRegionsAroundViewport({
  bounds,
  center,
  maxCount,
  minCount,
  paddingRatio,
}: {
  bounds: MapBounds;
  center: Coordinate;
  maxCount: number;
  minCount: number;
  paddingRatio: number;
}) {
  const expandedBounds = expandBounds(bounds, paddingRatio);
  const regionsByDistance = [...PUBLIC_REGIONS].sort(
    (left, right) =>
      getCoordinateDistance(left.center, center) -
      getCoordinateDistance(right.center, center),
  );
  const selectedRegions = new Map<string, PublicRegion>();

  for (const region of regionsByDistance) {
    if (!isRegionCenterInBounds(region, expandedBounds)) continue;

    selectedRegions.set(region.lawdCd, region);
    if (selectedRegions.size >= maxCount) break;
  }

  for (const region of regionsByDistance) {
    if (selectedRegions.size >= Math.min(minCount, maxCount)) break;
    selectedRegions.set(region.lawdCd, region);
  }

  return [...selectedRegions.values()].slice(0, maxCount);
}

export function getNearestRegion(center: Coordinate) {
  return PUBLIC_REGIONS.reduce((nearest, region) => {
    const nearestDistance = getCoordinateDistance(nearest.center, center);
    const regionDistance = getCoordinateDistance(region.center, center);

    return regionDistance < nearestDistance ? region : nearest;
  }, PUBLIC_REGIONS[0]);
}
