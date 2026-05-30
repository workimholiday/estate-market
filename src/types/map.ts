export type Coordinate = {
  lat: number;
  lng: number;
};

export type MapBounds = {
  north: number;
  south: number;
  east: number;
  west: number;
};

export type MapViewport = {
  center: Coordinate;
  zoom: number;
  bounds: MapBounds;
};

export type MapMode = "listings" | "complexes" | "insight";
