"use client";

import { useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LeafletMap } from "leaflet";
import { Layers, Minus, Plus, RotateCcw } from "lucide-react";
import type { Complex, Property, PublicTransaction } from "@/types/estate";
import type { Coordinate, MapBounds, MapMode, MapViewport } from "@/types/map";
import { INITIAL_MAP_VIEWPORT, zoomViewport } from "@/lib/map-viewport";
import { formatKoreanPrice } from "@/lib/estate-format";

type MapProvider = "leaflet" | "naver" | "kakao" | "google";

type PropertyMapProps = {
  properties: Property[];
  complexes: Complex[];
  transactions: PublicTransaction[];
  selectedPropertyId: string;
  viewport: MapViewport;
  mode: MapMode;
  boundsEnabled: boolean;
  showTransactions: boolean;
  onModeChange: (mode: MapMode) => void;
  onBoundsEnabledChange: (enabled: boolean) => void;
  onShowTransactionsChange: (enabled: boolean) => void;
  onSelectProperty: (propertyId: string) => void;
  onOpenComplex: (complexId: string) => void;
  onViewportChange: (viewport: MapViewport) => void;
};

type NaverMapsNamespace = {
  Event: {
    addListener: (
      target: unknown,
      eventName: string,
      handler: () => void,
    ) => unknown;
  };
  LatLng: new (lat: number, lng: number) => unknown;
  Map: new (
    element: HTMLElement,
    options: Record<string, unknown>,
  ) => {
    getBounds: () => {
      getNE: () => { lat: () => number; lng: () => number };
      getSW: () => { lat: () => number; lng: () => number };
    };
    getCenter: () => { lat: () => number; lng: () => number };
    getZoom: () => number;
    setCenter: (latLng: unknown) => void;
    setZoom: (zoom: number) => void;
  };
  Marker: new (options: Record<string, unknown>) => {
    setMap: (map: unknown | null) => void;
  };
  Point: new (x: number, y: number) => unknown;
};

type KakaoLatLng = {
  getLat: () => number;
  getLng: () => number;
};

type KakaoMapInstance = {
  getBounds: () => {
    getNorthEast: () => KakaoLatLng;
    getSouthWest: () => KakaoLatLng;
  };
  getCenter: () => KakaoLatLng;
  getLevel: () => number;
  setCenter: (latLng: KakaoLatLng) => void;
  setLevel: (level: number) => void;
};

type KakaoOverlayInstance = {
  setMap: (map: KakaoMapInstance | null) => void;
};

type KakaoMapsNamespace = {
  CustomOverlay: new (options: Record<string, unknown>) => KakaoOverlayInstance;
  event: {
    addListener: (
      target: unknown,
      eventName: string,
      handler: () => void,
    ) => unknown;
  };
  LatLng: new (lat: number, lng: number) => KakaoLatLng;
  load: (callback: () => void) => void;
  Map: new (element: HTMLElement, options: Record<string, unknown>) => KakaoMapInstance;
};

type GoogleLatLng = {
  lat: () => number;
  lng: () => number;
};

type GoogleOverlayBase = {
  getPanes: () => {
    overlayMouseTarget?: HTMLElement;
    overlayLayer?: HTMLElement;
  } | null;
  getProjection: () => {
    fromLatLngToDivPixel: (
      coordinate: GoogleLatLng,
    ) => { x: number; y: number } | null;
  } | null;
  setMap: (map: GoogleMapInstance | null) => void;
};

type GoogleMapInstance = {
  addListener: (eventName: string, handler: () => void) => unknown;
  getBounds: () =>
    | {
        getNorthEast: () => GoogleLatLng;
        getSouthWest: () => GoogleLatLng;
      }
    | undefined;
  getCenter: () => GoogleLatLng | undefined;
  getZoom: () => number | undefined;
  setCenter: (coordinate: Coordinate) => void;
  setZoom: (zoom: number) => void;
};

type GoogleOverlayInstance = {
  setMap: (map: GoogleMapInstance | null) => void;
};

type GoogleMapsNamespace = {
  Circle: new (options: Record<string, unknown>) => GoogleOverlayInstance;
  LatLng: new (lat: number, lng: number) => GoogleLatLng;
  Map: new (element: HTMLElement, options: Record<string, unknown>) => GoogleMapInstance;
  MapTypeId?: {
    ROADMAP: string;
  };
  Marker: new (options: Record<string, unknown>) => GoogleOverlayInstance & {
    addListener: (eventName: string, handler: () => void) => unknown;
  };
  OverlayView: new () => GoogleOverlayBase;
  RenderingType?: {
    VECTOR: string;
  };
  SymbolPath: {
    CIRCLE: number;
  };
};

declare global {
  interface Window {
    __estateMarketGoogleMapsCallback?: () => void;
    google?: {
      maps?: GoogleMapsNamespace;
    };
    kakao?: {
      maps?: KakaoMapsNamespace;
    };
    naver?: {
      maps?: NaverMapsNamespace;
    };
  }
}

const DEFAULT_CARTO_TILE_URL =
  "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png";
const DEFAULT_CARTO_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>';
const SUPPORTED_MAP_PROVIDERS = new Set<MapProvider>([
  "leaflet",
  "naver",
  "kakao",
  "google",
]);
let googleMapsPromise: Promise<GoogleMapsNamespace> | null = null;
let kakaoMapsPromise: Promise<KakaoMapsNamespace> | null = null;
let naverMapsPromise: Promise<NaverMapsNamespace> | null = null;
const MAX_CLUSTER_MARKERS = 240;
const MAX_INDIVIDUAL_PRICE_MARKERS = 450;
const MAX_TRANSACTION_MARKERS = 500;

function loadGoogleMaps(apiKey: string) {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise<GoogleMapsNamespace>((resolve, reject) => {
    const callbackName = "__estateMarketGoogleMapsCallback";
    const existingScript = document.querySelector<HTMLScriptElement>(
      "script[data-estate-market-google-map]",
    );

    window[callbackName] = () => {
      if (window.google?.maps) {
        resolve(window.google.maps);
      } else {
        reject(new Error("Google Maps namespace was not initialized."));
      }
    };

    if (existingScript) return;

    const script = document.createElement("script");
    const params = new URLSearchParams({
      callback: callbackName,
      key: apiKey,
      libraries: "maps,marker",
      loading: "async",
      v: "weekly",
    });

    script.dataset.estateMarketGoogleMap = "true";
    script.async = true;
    script.src = `https://maps.googleapis.com/maps/api/js?${params}`;
    script.onerror = () => reject(new Error("Failed to load Google Maps SDK."));

    document.head.appendChild(script);
  });

  return googleMapsPromise;
}

function loadKakaoMaps(appKey: string) {
  if (window.kakao?.maps) {
    return new Promise<KakaoMapsNamespace>((resolve) => {
      window.kakao?.maps?.load(() => resolve(window.kakao!.maps!));
    });
  }
  if (kakaoMapsPromise) return kakaoMapsPromise;

  kakaoMapsPromise = new Promise<KakaoMapsNamespace>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      "script[data-estate-market-kakao-map]",
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        window.kakao?.maps?.load(() => resolve(window.kakao!.maps!));
      });
      existingScript.addEventListener("error", reject);
      return;
    }

    const script = document.createElement("script");
    const params = new URLSearchParams({
      appkey: appKey,
      autoload: "false",
      libraries: "services",
    });

    script.dataset.estateMarketKakaoMap = "true";
    script.async = true;
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?${params}`;
    script.onload = () => {
      if (window.kakao?.maps) {
        window.kakao.maps.load(() => resolve(window.kakao!.maps!));
      } else {
        reject(new Error("Kakao Maps namespace was not initialized."));
      }
    };
    script.onerror = () => reject(new Error("Failed to load Kakao Maps SDK."));

    document.head.appendChild(script);
  });

  return kakaoMapsPromise;
}

function loadNaverMaps(clientId: string) {
  if (window.naver?.maps) return Promise.resolve(window.naver.maps);
  if (naverMapsPromise) return naverMapsPromise;

  naverMapsPromise = new Promise<NaverMapsNamespace>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      "script[data-estate-market-naver-map]",
    );

    if (existingScript) {
      existingScript.addEventListener("load", () => {
        if (window.naver?.maps) resolve(window.naver.maps);
      });
      existingScript.addEventListener("error", reject);
      return;
    }

    const script = document.createElement("script");
    const params = new URLSearchParams({
      ncpKeyId: clientId,
      submodules: "geocoder",
    });

    script.dataset.estateMarketNaverMap = "true";
    script.async = true;
    script.src = `https://oapi.map.naver.com/openapi/v3/maps.js?${params}`;
    script.onload = () => {
      if (window.naver?.maps) {
        resolve(window.naver.maps);
      } else {
        reject(new Error("NAVER Maps namespace was not initialized."));
      }
    };
    script.onerror = () => reject(new Error("Failed to load NAVER Maps SDK."));

    document.head.appendChild(script);
  });

  return naverMapsPromise;
}

function getMarkerPrice(property: Property) {
  if (property.dealType === "monthly") return `${property.monthlyRent}만`;
  return formatKoreanPrice(property.salePrice ?? property.deposit);
}

function getTransactionPrice(transaction: PublicTransaction) {
  if (transaction.dealType === "jeonse") return transaction.deposit ?? 0;
  return transaction.price;
}

function getTransactionCoordinate(
  transaction: PublicTransaction,
  complexes: Complex[],
) {
  if (
    typeof transaction.lat === "number" &&
    typeof transaction.lng === "number"
  ) {
    return {
      lat: transaction.lat,
      lng: transaction.lng,
    };
  }

  const complex = complexes.find((item) => item.id === transaction.complexId);
  if (!complex) return null;

  return {
    lat: complex.lat + (transaction.floor % 4) * 0.0009,
    lng: complex.lng + (transaction.floor % 3) * 0.0011,
  };
}

function getClusterCellSize(zoom: number) {
  if (zoom <= 11) return 0.03;
  if (zoom <= 12) return 0.018;
  if (zoom <= 13) return 0.01;
  if (zoom <= 14) return 0.006;
  if (zoom <= 15) return 0.0035;
  return 0.002;
}

function shouldClusterProperties({
  mode,
  properties,
  zoom,
}: {
  mode: MapMode;
  properties: Property[];
  zoom: number;
}) {
  return (
    mode !== "complexes" &&
    (zoom <= 14 || properties.length > MAX_INDIVIDUAL_PRICE_MARKERS)
  );
}

function getRenderableTransactions(transactions: PublicTransaction[]) {
  if (transactions.length <= MAX_TRANSACTION_MARKERS) return transactions;

  const stride = Math.ceil(transactions.length / MAX_TRANSACTION_MARKERS);
  return transactions
    .filter((_, index) => index % stride === 0)
    .slice(0, MAX_TRANSACTION_MARKERS);
}

function buildClusterPoints(properties: Property[], cellSize: number) {
  const grouped = new Map<string, Property[]>();

  for (const property of properties) {
    const latCell = Math.floor(property.lat / cellSize);
    const lngCell = Math.floor(property.lng / cellSize);
    const key = `${latCell}:${lngCell}`;
    const current = grouped.get(key) ?? [];
    current.push(property);
    grouped.set(key, current);
  }

  return [...grouped.values()].map((group) => {
    const center = group.reduce<Coordinate>(
      (acc, property) => ({
        lat: acc.lat + property.lat / group.length,
        lng: acc.lng + property.lng / group.length,
      }),
      { lat: 0, lng: 0 },
    );
    const priceValues = group
      .map((property) => property.salePrice ?? property.deposit ?? 0)
      .filter((price) => price > 0);
    const districtSet = new Set(group.map((property) => property.district));

    return {
      district:
        districtSet.size === 1
          ? group[0].district
          : `${group[0].district} 일대`,
      center,
      count: group.length,
      minPrice: priceValues.length ? Math.min(...priceValues) : 0,
    };
  });
}

function getClusterPoints(properties: Property[], zoom: number) {
  let cellSize = getClusterCellSize(zoom);
  let clusters = buildClusterPoints(properties, cellSize);

  while (clusters.length > MAX_CLUSTER_MARKERS && cellSize < 0.08) {
    cellSize *= 1.55;
    clusters = buildClusterPoints(properties, cellSize);
  }

  return clusters;
}

function getRequestedMapProvider(): MapProvider | "auto" {
  const rawProvider = process.env.NEXT_PUBLIC_MAP_PROVIDER?.toLowerCase();

  if (!rawProvider || rawProvider === "auto") return "auto";
  if (SUPPORTED_MAP_PROVIDERS.has(rawProvider as MapProvider)) {
    return rawProvider as MapProvider;
  }

  return "auto";
}

function getLeafletTileConfig() {
  return {
    attribution:
      process.env.NEXT_PUBLIC_LEAFLET_TILE_ATTRIBUTION ??
      DEFAULT_CARTO_ATTRIBUTION,
    url: process.env.NEXT_PUBLIC_LEAFLET_TILE_URL ?? DEFAULT_CARTO_TILE_URL,
  };
}

function kakaoLevelToMapZoom(level: number) {
  return Math.min(18, Math.max(10, 18 - level));
}

function mapZoomToKakaoLevel(zoom: number) {
  return Math.min(12, Math.max(1, 18 - zoom));
}

function createTextMarkerElement({
  className,
  label,
  onClick,
}: {
  className: string;
  label: string;
  onClick: () => void;
}) {
  const button = document.createElement("button");
  button.className = className;
  button.textContent = label;
  button.type = "button";
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });
  return button;
}

function createClusterMarkerElement({
  district,
  count,
  minPrice,
  onClick,
}: {
  district: string;
  count: number;
  minPrice: number;
  onClick: () => void;
}) {
  const button = document.createElement("button");
  const countElement = document.createElement("strong");
  const districtElement = document.createElement("span");
  const priceElement = document.createElement("small");

  button.className = "leaflet-cluster-marker";
  button.type = "button";
  countElement.textContent = String(count);
  districtElement.textContent = district;
  priceElement.textContent = `${formatKoreanPrice(minPrice)}~`;

  button.append(countElement, districtElement, priceElement);
  button.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    onClick();
  });

  return button;
}

function createTransactionMarkerElement(transaction: PublicTransaction) {
  const dot = document.createElement("span");
  dot.className = "leaflet-transaction-marker";
  dot.title = `${transaction.complexName} ${formatKoreanPrice(
    getTransactionPrice(transaction),
  )}`;
  return dot;
}

function createHeatMarkerElement(complex: Complex) {
  const heat = document.createElement("span");
  const size = 180 + Math.max(0, complex.transactionChange) * 18;

  heat.className = "sdk-heat-marker";
  heat.style.height = `${size}px`;
  heat.style.width = `${size}px`;

  return heat;
}

function buildBoundsFromNaverMap(
  map: InstanceType<NaverMapsNamespace["Map"]>,
): MapViewport {
  const bounds = map.getBounds();
  const northEast = bounds.getNE();
  const southWest = bounds.getSW();
  const center = map.getCenter();
  const nextBounds: MapBounds = {
    north: northEast.lat(),
    south: southWest.lat(),
    east: northEast.lng(),
    west: southWest.lng(),
  };

  return {
    center: {
      lat: center.lat(),
      lng: center.lng(),
    },
    zoom: map.getZoom(),
    bounds: nextBounds,
  };
}

function buildBoundsFromKakaoMap(map: KakaoMapInstance): MapViewport {
  const bounds = map.getBounds();
  const northEast = bounds.getNorthEast();
  const southWest = bounds.getSouthWest();
  const center = map.getCenter();

  return {
    center: {
      lat: center.getLat(),
      lng: center.getLng(),
    },
    zoom: kakaoLevelToMapZoom(map.getLevel()),
    bounds: {
      north: northEast.getLat(),
      south: southWest.getLat(),
      east: northEast.getLng(),
      west: southWest.getLng(),
    },
  };
}

function buildBoundsFromGoogleMap(
  map: GoogleMapInstance,
  fallback: MapViewport,
): MapViewport {
  const bounds = map.getBounds();
  const center = map.getCenter();
  const zoom = map.getZoom() ?? fallback.zoom;

  if (!bounds || !center) {
    return {
      ...fallback,
      zoom,
    };
  }

  const northEast = bounds.getNorthEast();
  const southWest = bounds.getSouthWest();

  return {
    center: {
      lat: center.lat(),
      lng: center.lng(),
    },
    zoom,
    bounds: {
      north: northEast.lat(),
      south: southWest.lat(),
      east: northEast.lng(),
      west: southWest.lng(),
    },
  };
}

function buildBoundsFromLeafletMap(map: LeafletMap): MapViewport {
  const bounds = map.getBounds();
  const center = map.getCenter();

  return {
    center: {
      lat: center.lat,
      lng: center.lng,
    },
    zoom: map.getZoom(),
    bounds: {
      north: bounds.getNorth(),
      south: bounds.getSouth(),
      east: bounds.getEast(),
      west: bounds.getWest(),
    },
  };
}

function createGoogleHtmlOverlay({
  maps,
  map,
  position,
  element,
  zIndex,
}: {
  maps: GoogleMapsNamespace;
  map: GoogleMapInstance;
  position: Coordinate;
  element: HTMLElement;
  zIndex: number;
}) {
  class GoogleHtmlOverlay extends maps.OverlayView {
    private readonly contentElement = element;
    private readonly latLng = new maps.LatLng(position.lat, position.lng);

    onAdd() {
      const panes = (this as unknown as GoogleOverlayBase).getPanes();
      const pane = panes?.overlayMouseTarget ?? panes?.overlayLayer;

      this.contentElement.style.position = "absolute";
      this.contentElement.style.transform = "translate(-50%, -50%)";
      this.contentElement.style.zIndex = String(zIndex);
      pane?.appendChild(this.contentElement);
    }

    draw() {
      const projection = (this as unknown as GoogleOverlayBase).getProjection();
      const point = projection?.fromLatLngToDivPixel(this.latLng);

      if (!point) return;

      this.contentElement.style.left = `${point.x}px`;
      this.contentElement.style.top = `${point.y}px`;
    }

    onRemove() {
      this.contentElement.remove();
    }
  }

  const overlay = new GoogleHtmlOverlay() as GoogleOverlayInstance;
  overlay.setMap(map);
  return overlay;
}

function MapControls({
  providerLabel,
  viewport,
  mode,
  boundsEnabled,
  showTransactions,
  onModeChange,
  onBoundsEnabledChange,
  onShowTransactionsChange,
  onReset,
  onZoom,
}: {
  providerLabel: string;
  viewport: MapViewport;
  mode: MapMode;
  boundsEnabled: boolean;
  showTransactions: boolean;
  onModeChange: (mode: MapMode) => void;
  onBoundsEnabledChange: (enabled: boolean) => void;
  onShowTransactionsChange: (enabled: boolean) => void;
  onReset: () => void;
  onZoom: (delta: number) => void;
}) {
  return (
    <>
      <div className="map-toolbar">
        <span>
          <Layers size={14} aria-hidden="true" />
          {providerLabel}
        </span>
        <button
          className={mode === "listings" ? "map-tool active" : "map-tool"}
          onClick={() => onModeChange("listings")}
          type="button"
        >
          시세
        </button>
        <button
          className={mode === "complexes" ? "map-tool active" : "map-tool"}
          onClick={() => onModeChange("complexes")}
          type="button"
        >
          단지
        </button>
        <button
          className={mode === "insight" ? "map-tool active" : "map-tool"}
          onClick={() => onModeChange("insight")}
          type="button"
        >
          실거래
        </button>
        <button
          className={boundsEnabled ? "map-tool active" : "map-tool"}
          onClick={() => onBoundsEnabledChange(!boundsEnabled)}
          type="button"
        >
          영역 기준
        </button>
        <button
          className={showTransactions ? "map-tool active" : "map-tool"}
          onClick={() => onShowTransactionsChange(!showTransactions)}
          type="button"
        >
          거래점
        </button>
      </div>

      <div className="map-zoom-panel" aria-label="지도 조작">
        <button onClick={() => onZoom(1)} type="button" aria-label="확대">
          <Plus size={16} aria-hidden="true" />
        </button>
        <strong>{viewport.zoom}</strong>
        <button onClick={() => onZoom(-1)} type="button" aria-label="축소">
          <Minus size={16} aria-hidden="true" />
        </button>
        <button onClick={onReset} type="button" aria-label="지도 초기화">
          <RotateCcw size={16} aria-hidden="true" />
        </button>
      </div>
    </>
  );
}

function NaverPropertyMap({
  clientId,
  properties,
  complexes,
  transactions,
  selectedPropertyId,
  viewport,
  mode,
  boundsEnabled,
  showTransactions,
  onModeChange,
  onBoundsEnabledChange,
  onShowTransactionsChange,
  onSelectProperty,
  onOpenComplex,
  onViewportChange,
}: PropertyMapProps & { clientId: string }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<InstanceType<NaverMapsNamespace["Map"]> | null>(null);
  const markersRef = useRef<Array<{ setMap: (map: unknown | null) => void }>>([]);
  const initialViewportRef = useRef(viewport);
  const onViewportChangeRef = useRef(onViewportChange);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    onViewportChangeRef.current = onViewportChange;
  }, [onViewportChange]);

  useEffect(() => {
    let disposed = false;
    const initialViewport = initialViewportRef.current;

    async function setupMap() {
      try {
        const maps = await loadNaverMaps(clientId);
        if (!mapElementRef.current || disposed) return;

        const map = new maps.Map(mapElementRef.current, {
          center: new maps.LatLng(
            initialViewport.center.lat,
            initialViewport.center.lng,
          ),
          zoom: initialViewport.zoom,
          zoomControl: false,
          mapDataControl: false,
        });

        mapRef.current = map;
        maps.Event.addListener(map, "idle", () => {
          onViewportChangeRef.current(buildBoundsFromNaverMap(map));
        });
        setLoadState("ready");
      } catch {
        if (!disposed) setLoadState("error");
      }
    }

    setupMap();

    return () => {
      disposed = true;
      markersRef.current.forEach((marker) => marker.setMap(null));
      markersRef.current = [];
    };
  }, [clientId]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = window.naver?.maps;
    if (!map || !maps) return;

    const currentCenter = map.getCenter();
    const latDelta = Math.abs(currentCenter.lat() - viewport.center.lat);
    const lngDelta = Math.abs(currentCenter.lng() - viewport.center.lng);

    if (latDelta > 0.0001 || lngDelta > 0.0001) {
      map.setCenter(new maps.LatLng(viewport.center.lat, viewport.center.lng));
    }

    if (map.getZoom() !== viewport.zoom) {
      map.setZoom(viewport.zoom);
    }
  }, [viewport.center.lat, viewport.center.lng, viewport.zoom]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = window.naver?.maps;
    if (!map || !maps || loadState !== "ready") return;

    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];

    const shouldShowProperties = mode === "listings" || mode === "insight";
    const shouldShowComplexes =
      mode === "complexes" || mode === "insight" || properties.length === 0;
    const shouldCluster = shouldClusterProperties({
      mode,
      properties,
      zoom: viewport.zoom,
    });

    if (mode === "insight") {
      for (const complex of complexes) {
        const heatSize = 180 + Math.max(0, complex.transactionChange) * 18;
        const marker = new maps.Marker({
          position: new maps.LatLng(complex.lat, complex.lng),
          map,
          icon: {
            content: `<span class="sdk-heat-marker" style="width: ${heatSize}px; height: ${heatSize}px;"></span>`,
            anchor: new maps.Point(heatSize / 2, heatSize / 2),
          },
          zIndex: 4,
        });

        markersRef.current.push(marker);
      }
    }

    if (showTransactions && mode !== "listings") {
      for (const transaction of getRenderableTransactions(transactions)) {
        const coordinate = getTransactionCoordinate(transaction, complexes);
        if (!coordinate) continue;

        const marker = new maps.Marker({
          position: new maps.LatLng(coordinate.lat, coordinate.lng),
          map,
          icon: {
            content: `<span class="leaflet-transaction-marker" title="${
              transaction.complexName
            } ${formatKoreanPrice(getTransactionPrice(transaction))}"></span>`,
            anchor: new maps.Point(9, 9),
          },
          zIndex: 28,
        });

        markersRef.current.push(marker);
      }
    }

    if (shouldShowProperties && shouldCluster) {
      for (const cluster of getClusterPoints(properties, viewport.zoom)) {
        const marker = new maps.Marker({
          position: new maps.LatLng(cluster.center.lat, cluster.center.lng),
          map,
          icon: {
            content: `<button class="leaflet-cluster-marker"><strong>${
              cluster.count
            }</strong><span>${cluster.district}</span><small>${formatKoreanPrice(
              cluster.minPrice,
            )}~</small></button>`,
            anchor: new maps.Point(48, 32),
          },
          zIndex: 34,
        });

        maps.Event.addListener(marker, "click", () => {
          map.setCenter(new maps.LatLng(cluster.center.lat, cluster.center.lng));
          map.setZoom(viewport.zoom + 2);
        });
        markersRef.current.push(marker);
      }
    } else if (shouldShowProperties) {
      for (const property of properties) {
        const selected = property.id === selectedPropertyId;
        const marker = new maps.Marker({
          position: new maps.LatLng(property.lat, property.lng),
          map,
          icon: {
            content: `<button class="leaflet-price-marker ${property.dealType} ${
              selected ? "selected" : ""
            }">${getMarkerPrice(property)}</button>`,
            anchor: new maps.Point(42, 18),
          },
          zIndex: selected ? 40 : 20,
        });

        maps.Event.addListener(marker, "click", () => onSelectProperty(property.id));
        markersRef.current.push(marker);
      }
    }

    if (shouldShowComplexes) {
      for (const complex of complexes) {
        const marker = new maps.Marker({
          position: new maps.LatLng(complex.lat, complex.lng),
          map,
          icon: {
            content: `<div class="naver-complex-content">${complex.name}</div>`,
            anchor: new maps.Point(70, 18),
          },
          zIndex: 18,
        });

        maps.Event.addListener(marker, "click", () => onOpenComplex(complex.id));
        markersRef.current.push(marker);
      }
    }
  }, [
    loadState,
    properties,
    complexes,
    transactions,
    selectedPropertyId,
    mode,
    showTransactions,
    viewport.zoom,
    onSelectProperty,
    onOpenComplex,
  ]);

  if (loadState === "error") {
    return (
      <LeafletPropertyMap
        properties={properties}
        complexes={complexes}
        transactions={transactions}
        selectedPropertyId={selectedPropertyId}
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onSelectProperty={onSelectProperty}
        onOpenComplex={onOpenComplex}
        onViewportChange={onViewportChange}
        providerLabel="CARTO Voyager"
      />
    );
  }

  return (
    <>
      <div className="real-map-canvas" ref={mapElementRef} />
      <MapControls
        providerLabel="네이버 지도"
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onReset={() => onViewportChange(INITIAL_MAP_VIEWPORT)}
        onZoom={(delta) => onViewportChange(zoomViewport(viewport, delta))}
      />
      {loadState === "loading" && (
        <div className="map-loading">네이버 지도를 불러오는 중입니다.</div>
      )}
    </>
  );
}

function KakaoPropertyMap({
  appKey,
  properties,
  complexes,
  transactions,
  selectedPropertyId,
  viewport,
  mode,
  boundsEnabled,
  showTransactions,
  onModeChange,
  onBoundsEnabledChange,
  onShowTransactionsChange,
  onSelectProperty,
  onOpenComplex,
  onViewportChange,
}: PropertyMapProps & { appKey: string }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<KakaoMapInstance | null>(null);
  const overlaysRef = useRef<KakaoOverlayInstance[]>([]);
  const initialViewportRef = useRef(viewport);
  const onViewportChangeRef = useRef(onViewportChange);
  const onSelectPropertyRef = useRef(onSelectProperty);
  const onOpenComplexRef = useRef(onOpenComplex);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    onViewportChangeRef.current = onViewportChange;
  }, [onViewportChange]);

  useEffect(() => {
    onSelectPropertyRef.current = onSelectProperty;
  }, [onSelectProperty]);

  useEffect(() => {
    onOpenComplexRef.current = onOpenComplex;
  }, [onOpenComplex]);

  useEffect(() => {
    let disposed = false;
    const initialViewport = initialViewportRef.current;

    async function setupMap() {
      try {
        const maps = await loadKakaoMaps(appKey);
        if (!mapElementRef.current || disposed) return;

        const map = new maps.Map(mapElementRef.current, {
          center: new maps.LatLng(
            initialViewport.center.lat,
            initialViewport.center.lng,
          ),
          level: mapZoomToKakaoLevel(initialViewport.zoom),
        });

        mapRef.current = map;
        maps.event.addListener(map, "idle", () => {
          onViewportChangeRef.current(buildBoundsFromKakaoMap(map));
        });
        setLoadState("ready");
      } catch {
        if (!disposed) setLoadState("error");
      }
    }

    setupMap();

    return () => {
      disposed = true;
      overlaysRef.current.forEach((overlay) => overlay.setMap(null));
      overlaysRef.current = [];
    };
  }, [appKey]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = window.kakao?.maps;
    if (!map || !maps) return;

    const currentCenter = map.getCenter();
    const latDelta = Math.abs(currentCenter.getLat() - viewport.center.lat);
    const lngDelta = Math.abs(currentCenter.getLng() - viewport.center.lng);
    const nextLevel = mapZoomToKakaoLevel(viewport.zoom);

    if (latDelta > 0.0001 || lngDelta > 0.0001) {
      map.setCenter(new maps.LatLng(viewport.center.lat, viewport.center.lng));
    }

    if (map.getLevel() !== nextLevel) {
      map.setLevel(nextLevel);
    }
  }, [viewport.center.lat, viewport.center.lng, viewport.zoom]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = window.kakao?.maps;
    if (!map || !maps || loadState !== "ready") return;

    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    overlaysRef.current = [];

    const addOverlay = ({
      content,
      position,
      zIndex,
    }: {
      content: HTMLElement;
      position: Coordinate;
      zIndex: number;
    }) => {
      const overlay = new maps.CustomOverlay({
        content,
        position: new maps.LatLng(position.lat, position.lng),
        xAnchor: 0.5,
        yAnchor: 0.5,
        zIndex,
      });
      overlay.setMap(map);
      overlaysRef.current.push(overlay);
    };

    const shouldShowProperties = mode === "listings" || mode === "insight";
    const shouldShowComplexes =
      mode === "complexes" || mode === "insight" || properties.length === 0;
    const shouldCluster = shouldClusterProperties({
      mode,
      properties,
      zoom: viewport.zoom,
    });

    if (mode === "insight") {
      for (const complex of complexes) {
        addOverlay({
          content: createHeatMarkerElement(complex),
          position: { lat: complex.lat, lng: complex.lng },
          zIndex: 4,
        });
      }
    }

    if (showTransactions && mode !== "listings") {
      for (const transaction of getRenderableTransactions(transactions)) {
        const coordinate = getTransactionCoordinate(transaction, complexes);
        if (!coordinate) continue;

        addOverlay({
          content: createTransactionMarkerElement(transaction),
          position: coordinate,
          zIndex: 28,
        });
      }
    }

    if (shouldShowComplexes) {
      for (const complex of complexes) {
        addOverlay({
          content: createTextMarkerElement({
            className: "leaflet-complex-marker",
            label: complex.name,
            onClick: () => onOpenComplexRef.current(complex.id),
          }),
          position: { lat: complex.lat, lng: complex.lng },
          zIndex: 32,
        });
      }
    }

    if (shouldShowProperties && shouldCluster) {
      for (const cluster of getClusterPoints(properties, viewport.zoom)) {
        addOverlay({
          content: createClusterMarkerElement({
            district: cluster.district,
            count: cluster.count,
            minPrice: cluster.minPrice,
            onClick: () => {
              map.setCenter(
                new maps.LatLng(cluster.center.lat, cluster.center.lng),
              );
              map.setLevel(mapZoomToKakaoLevel(viewport.zoom + 2));
            },
          }),
          position: cluster.center,
          zIndex: 36,
        });
      }
    } else if (shouldShowProperties) {
      for (const property of properties) {
        const selected = property.id === selectedPropertyId;

        addOverlay({
          content: createTextMarkerElement({
            className: `leaflet-price-marker ${property.dealType} ${
              selected ? "selected" : ""
            }`,
            label: getMarkerPrice(property),
            onClick: () => onSelectPropertyRef.current(property.id),
          }),
          position: { lat: property.lat, lng: property.lng },
          zIndex: selected ? 44 : 30,
        });
      }
    }
  }, [
    complexes,
    loadState,
    mode,
    properties,
    selectedPropertyId,
    showTransactions,
    transactions,
    viewport.zoom,
  ]);

  if (loadState === "error") {
    return (
      <LeafletPropertyMap
        properties={properties}
        complexes={complexes}
        transactions={transactions}
        selectedPropertyId={selectedPropertyId}
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onSelectProperty={onSelectProperty}
        onOpenComplex={onOpenComplex}
        onViewportChange={onViewportChange}
        providerLabel="CARTO Voyager"
      />
    );
  }

  return (
    <>
      <div className="real-map-canvas" ref={mapElementRef} />
      <MapControls
        providerLabel="카카오맵"
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onReset={() => onViewportChange(INITIAL_MAP_VIEWPORT)}
        onZoom={(delta) => onViewportChange(zoomViewport(viewport, delta))}
      />
      {loadState === "loading" && (
        <div className="map-loading">카카오맵을 불러오는 중입니다.</div>
      )}
    </>
  );
}

function GooglePropertyMap({
  apiKey,
  mapId,
  properties,
  complexes,
  transactions,
  selectedPropertyId,
  viewport,
  mode,
  boundsEnabled,
  showTransactions,
  onModeChange,
  onBoundsEnabledChange,
  onShowTransactionsChange,
  onSelectProperty,
  onOpenComplex,
  onViewportChange,
}: PropertyMapProps & { apiKey: string; mapId?: string }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<GoogleMapInstance | null>(null);
  const overlaysRef = useRef<GoogleOverlayInstance[]>([]);
  const initialViewportRef = useRef(viewport);
  const viewportRef = useRef(viewport);
  const onViewportChangeRef = useRef(onViewportChange);
  const onSelectPropertyRef = useRef(onSelectProperty);
  const onOpenComplexRef = useRef(onOpenComplex);
  const [loadState, setLoadState] = useState<"loading" | "ready" | "error">(
    "loading",
  );

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    onViewportChangeRef.current = onViewportChange;
  }, [onViewportChange]);

  useEffect(() => {
    onSelectPropertyRef.current = onSelectProperty;
  }, [onSelectProperty]);

  useEffect(() => {
    onOpenComplexRef.current = onOpenComplex;
  }, [onOpenComplex]);

  useEffect(() => {
    let disposed = false;
    const initialViewport = initialViewportRef.current;

    async function setupMap() {
      try {
        const maps = await loadGoogleMaps(apiKey);
        if (!mapElementRef.current || disposed) return;
        const vectorMapOptions = mapId
          ? {
              headingInteractionEnabled: true,
              isFractionalZoomEnabled: true,
              mapId,
              renderingType: maps.RenderingType?.VECTOR,
              tiltInteractionEnabled: true,
            }
          : {};

        const map = new maps.Map(mapElementRef.current, {
          center: initialViewport.center,
          clickableIcons: true,
          disableDefaultUI: true,
          fullscreenControl: false,
          gestureHandling: "greedy",
          keyboardShortcuts: true,
          mapTypeControl: false,
          mapTypeId: maps.MapTypeId?.ROADMAP ?? "roadmap",
          maxZoom: 20,
          minZoom: 10,
          scaleControl: true,
          streetViewControl: false,
          zoom: initialViewport.zoom,
          ...vectorMapOptions,
        });

        mapRef.current = map;
        map.addListener("idle", () => {
          onViewportChangeRef.current(
            buildBoundsFromGoogleMap(map, viewportRef.current),
          );
        });
        setLoadState("ready");
      } catch {
        if (!disposed) setLoadState("error");
      }
    }

    setupMap();

    return () => {
      disposed = true;
      overlaysRef.current.forEach((overlay) => overlay.setMap(null));
      overlaysRef.current = [];
    };
  }, [apiKey, mapId]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const currentCenter = map.getCenter();
    const latDelta = currentCenter
      ? Math.abs(currentCenter.lat() - viewport.center.lat)
      : 0;
    const lngDelta = currentCenter
      ? Math.abs(currentCenter.lng() - viewport.center.lng)
      : 0;

    if (!currentCenter || latDelta > 0.0001 || lngDelta > 0.0001) {
      map.setCenter({
        lat: viewport.center.lat,
        lng: viewport.center.lng,
      });
    }

    if (map.getZoom() !== viewport.zoom) {
      map.setZoom(viewport.zoom);
    }
  }, [viewport.center.lat, viewport.center.lng, viewport.zoom]);

  useEffect(() => {
    const map = mapRef.current;
    const maps = window.google?.maps;
    if (!map || !maps || loadState !== "ready") return;

    overlaysRef.current.forEach((overlay) => overlay.setMap(null));
    overlaysRef.current = [];

    const addOverlay = ({
      content,
      position,
      zIndex,
    }: {
      content: HTMLElement;
      position: Coordinate;
      zIndex: number;
    }) => {
      const overlay = createGoogleHtmlOverlay({
        maps,
        map,
        position,
        element: content,
        zIndex,
      });

      overlaysRef.current.push(overlay);
    };

    const shouldShowProperties = mode === "listings" || mode === "insight";
    const shouldShowComplexes =
      mode === "complexes" || mode === "insight" || properties.length === 0;
    const shouldCluster = shouldClusterProperties({
      mode,
      properties,
      zoom: viewport.zoom,
    });

    if (mode === "insight") {
      for (const complex of complexes) {
        addOverlay({
          content: createHeatMarkerElement(complex),
          position: { lat: complex.lat, lng: complex.lng },
          zIndex: 4,
        });
      }
    }

    if (showTransactions && mode !== "listings") {
      for (const transaction of getRenderableTransactions(transactions)) {
        const coordinate = getTransactionCoordinate(transaction, complexes);
        if (!coordinate) continue;

        addOverlay({
          content: createTransactionMarkerElement(transaction),
          position: coordinate,
          zIndex: 28,
        });
      }
    }

    if (shouldShowComplexes) {
      for (const complex of complexes) {
        addOverlay({
          content: createTextMarkerElement({
            className: "leaflet-complex-marker",
            label: complex.name,
            onClick: () => onOpenComplexRef.current(complex.id),
          }),
          position: { lat: complex.lat, lng: complex.lng },
          zIndex: 32,
        });
      }
    }

    if (shouldShowProperties && shouldCluster) {
      for (const cluster of getClusterPoints(properties, viewport.zoom)) {
        addOverlay({
          content: createClusterMarkerElement({
            district: cluster.district,
            count: cluster.count,
            minPrice: cluster.minPrice,
            onClick: () => {
              map.setCenter(cluster.center);
              map.setZoom(viewport.zoom + 2);
            },
          }),
          position: cluster.center,
          zIndex: 36,
        });
      }
    } else if (shouldShowProperties) {
      for (const property of properties) {
        const selected = property.id === selectedPropertyId;

        addOverlay({
          content: createTextMarkerElement({
            className: `leaflet-price-marker ${property.dealType} ${
              selected ? "selected" : ""
            }`,
            label: getMarkerPrice(property),
            onClick: () => onSelectPropertyRef.current(property.id),
          }),
          position: { lat: property.lat, lng: property.lng },
          zIndex: selected ? 44 : 30,
        });
      }
    }
  }, [
    complexes,
    loadState,
    mode,
    properties,
    selectedPropertyId,
    showTransactions,
    transactions,
    viewport.zoom,
  ]);

  if (loadState === "error") {
    return (
      <LeafletPropertyMap
        properties={properties}
        complexes={complexes}
        transactions={transactions}
        selectedPropertyId={selectedPropertyId}
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onSelectProperty={onSelectProperty}
        onOpenComplex={onOpenComplex}
        onViewportChange={onViewportChange}
        providerLabel="CARTO Voyager"
      />
    );
  }

  return (
    <>
      <div className="real-map-canvas" ref={mapElementRef} />
      <MapControls
        providerLabel={mapId ? "구글맵 Vector" : "구글맵"}
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onReset={() => onViewportChange(INITIAL_MAP_VIEWPORT)}
        onZoom={(delta) => onViewportChange(zoomViewport(viewport, delta))}
      />
      {loadState === "loading" && (
        <div className="map-loading">구글맵을 불러오는 중입니다.</div>
      )}
    </>
  );
}

function LeafletPropertyMap({
  properties,
  complexes,
  transactions,
  selectedPropertyId,
  viewport,
  mode,
  boundsEnabled,
  showTransactions,
  onModeChange,
  onBoundsEnabledChange,
  onShowTransactionsChange,
  onSelectProperty,
  onOpenComplex,
  onViewportChange,
  providerLabel = "CARTO Voyager",
}: PropertyMapProps & { providerLabel?: string }) {
  const mapElementRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMap | null>(null);
  const layersRef = useRef<LayerGroup[]>([]);
  const initialViewportRef = useRef(viewport);
  const onViewportChangeRef = useRef(onViewportChange);
  const onSelectPropertyRef = useRef(onSelectProperty);
  const onOpenComplexRef = useRef(onOpenComplex);
  const [loadState, setLoadState] = useState<"loading" | "ready">("loading");

  useEffect(() => {
    onViewportChangeRef.current = onViewportChange;
  }, [onViewportChange]);

  useEffect(() => {
    onSelectPropertyRef.current = onSelectProperty;
  }, [onSelectProperty]);

  useEffect(() => {
    onOpenComplexRef.current = onOpenComplex;
  }, [onOpenComplex]);

  useEffect(() => {
    let disposed = false;
    const initialViewport = initialViewportRef.current;

    async function setupLeaflet() {
      const leaflet = await import("leaflet");
      if (!mapElementRef.current || disposed) return;
      const tileConfig = getLeafletTileConfig();

      const map = leaflet.map(mapElementRef.current, {
        attributionControl: true,
        center: [initialViewport.center.lat, initialViewport.center.lng],
        maxZoom: 20,
        minZoom: 10,
        preferCanvas: true,
        scrollWheelZoom: true,
        zoom: initialViewport.zoom,
        zoomControl: false,
      });

      leaflet
        .tileLayer(tileConfig.url, {
          attribution: tileConfig.attribution,
          detectRetina: true,
          maxZoom: 20,
          maxNativeZoom: 20,
          subdomains: "abcd",
        })
        .addTo(map);

      map.on("moveend zoomend", () => {
        onViewportChangeRef.current(buildBoundsFromLeafletMap(map));
      });

      mapRef.current = map;
      setLoadState("ready");
    }

    setupLeaflet();

    return () => {
      disposed = true;
      layersRef.current.forEach((layer) => layer.remove());
      layersRef.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const currentCenter = map.getCenter();
    const latDelta = Math.abs(currentCenter.lat - viewport.center.lat);
    const lngDelta = Math.abs(currentCenter.lng - viewport.center.lng);

    if (latDelta > 0.0001 || lngDelta > 0.0001) {
      map.setView([viewport.center.lat, viewport.center.lng], viewport.zoom, {
        animate: true,
        duration: 0.35,
      });
      return;
    }

    if (map.getZoom() !== viewport.zoom) {
      map.setZoom(viewport.zoom, { animate: true });
    }
  }, [viewport.center.lat, viewport.center.lng, viewport.zoom]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || loadState !== "ready") return;
    const currentMap = map;
    let disposed = false;

    async function renderLayers() {
      const leaflet = await import("leaflet");
      if (disposed) return;

      const nextLayers: LayerGroup[] = [];
      const shouldCluster = shouldClusterProperties({
        mode,
        properties,
        zoom: viewport.zoom,
      });
      const shouldShowProperties = mode === "listings" || mode === "insight";
      const shouldShowComplexes =
        mode === "complexes" || mode === "insight" || properties.length === 0;

      layersRef.current.forEach((layer) => layer.remove());
      layersRef.current = [];

      if (mode === "insight") {
        const heatLayer = leaflet.layerGroup(
          complexes.map((complex) =>
            leaflet.circle([complex.lat, complex.lng], {
              className: "leaflet-heat-circle",
              color: "#d7574f",
              fillColor: "#d7574f",
              fillOpacity: 0.12,
              opacity: 0.18,
              radius: 900 + complex.transactionChange * 130,
              stroke: false,
            }),
          ),
        );
        heatLayer.addTo(currentMap);
        nextLayers.push(heatLayer);
      }

      if (showTransactions && mode !== "listings") {
        const transactionLayer = leaflet.layerGroup(
          getRenderableTransactions(transactions).flatMap((transaction) => {
            const coordinate = getTransactionCoordinate(transaction, complexes);
            if (!coordinate) return [];

            return [
              leaflet
                .marker(
                  [coordinate.lat, coordinate.lng],
                  {
                    icon: leaflet.divIcon({
                      className: "",
                      html: '<span class="leaflet-transaction-marker"></span>',
                      iconAnchor: [9, 9],
                      iconSize: [18, 18],
                    }),
                    zIndexOffset: 180,
                  },
                )
                .bindTooltip(
                  `${transaction.complexName} ${formatKoreanPrice(
                    getTransactionPrice(transaction),
                  )}`,
                ),
            ];
          }),
        );
        transactionLayer.addTo(currentMap);
        nextLayers.push(transactionLayer);
      }

      if (shouldShowComplexes) {
        const complexLayer = leaflet.layerGroup(
          complexes.map((complex) => {
            const marker = leaflet.marker([complex.lat, complex.lng], {
              icon: leaflet.divIcon({
                className: "",
                html: `<button class="leaflet-complex-marker">${complex.name}</button>`,
                iconAnchor: [70, 18],
                iconSize: [140, 36],
              }),
              zIndexOffset: 300,
            });

            marker.on("click", () => onOpenComplexRef.current(complex.id));
            return marker;
          }),
        );
        complexLayer.addTo(currentMap);
        nextLayers.push(complexLayer);
      }

      if (shouldShowProperties && shouldCluster) {
        const clusterLayer = leaflet.layerGroup(
          getClusterPoints(properties, viewport.zoom).map((cluster) => {
            const marker = leaflet.marker([cluster.center.lat, cluster.center.lng], {
              icon: leaflet.divIcon({
                className: "",
                html: `<button class="leaflet-cluster-marker"><strong>${cluster.count}</strong><span>${cluster.district}</span><small>${formatKoreanPrice(
                  cluster.minPrice,
                )}~</small></button>`,
                iconAnchor: [48, 32],
                iconSize: [96, 64],
              }),
              zIndexOffset: 200,
            });

            marker.on("click", () => {
              currentMap.setView(
                [cluster.center.lat, cluster.center.lng],
                viewport.zoom + 2,
                {
                  animate: true,
                },
              );
            });
            return marker;
          }),
        );
        clusterLayer.addTo(currentMap);
        nextLayers.push(clusterLayer);
      } else if (shouldShowProperties) {
        const propertyLayer = leaflet.layerGroup(
          properties.map((property) => {
            const selected = property.id === selectedPropertyId;
            const marker = leaflet.marker([property.lat, property.lng], {
              icon: leaflet.divIcon({
                className: "",
                html: `<button class="leaflet-price-marker ${property.dealType} ${
                  selected ? "selected" : ""
                }">${getMarkerPrice(property)}</button>`,
                iconAnchor: [42, 18],
                iconSize: [84, 36],
              }),
              zIndexOffset: selected ? 500 : 250,
            });

            marker.on("click", () => onSelectPropertyRef.current(property.id));
            return marker;
          }),
        );
        propertyLayer.addTo(currentMap);
        nextLayers.push(propertyLayer);
      }

      layersRef.current = nextLayers;
    }

    renderLayers();

    return () => {
      disposed = true;
    };
  }, [
    complexes,
    loadState,
    mode,
    properties,
    selectedPropertyId,
    showTransactions,
    transactions,
    viewport.zoom,
  ]);

  return (
    <>
      <div className="leaflet-map-canvas" ref={mapElementRef} />
      <MapControls
        providerLabel={providerLabel}
        viewport={viewport}
        mode={mode}
        boundsEnabled={boundsEnabled}
        showTransactions={showTransactions}
        onModeChange={onModeChange}
        onBoundsEnabledChange={onBoundsEnabledChange}
        onShowTransactionsChange={onShowTransactionsChange}
        onReset={() => onViewportChange(INITIAL_MAP_VIEWPORT)}
        onZoom={(delta) => {
          const map = mapRef.current;
          if (map) {
            map.setZoom(map.getZoom() + delta, { animate: true });
          } else {
            onViewportChange(zoomViewport(viewport, delta));
          }
        }}
      />
      {loadState === "loading" && (
        <div className="map-loading">고밀도 Voyager 지도 타일을 불러오는 중입니다.</div>
      )}
    </>
  );
}

export function PropertyMap(props: PropertyMapProps) {
  const provider = getRequestedMapProvider();
  const naverClientId = process.env.NEXT_PUBLIC_NAVER_MAP_CLIENT_ID;
  const kakaoAppKey = process.env.NEXT_PUBLIC_KAKAO_MAP_APP_KEY;
  const googleApiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const googleMapId = process.env.NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID;

  if (provider === "naver" && naverClientId) {
    return <NaverPropertyMap {...props} clientId={naverClientId} />;
  }

  if (provider === "kakao" && kakaoAppKey) {
    return <KakaoPropertyMap {...props} appKey={kakaoAppKey} />;
  }

  if (provider === "google" && googleApiKey) {
    return (
      <GooglePropertyMap
        {...props}
        apiKey={googleApiKey}
        mapId={googleMapId}
      />
    );
  }

  if (provider === "auto") {
    if (naverClientId) {
      return <NaverPropertyMap {...props} clientId={naverClientId} />;
    }

    if (kakaoAppKey) {
      return <KakaoPropertyMap {...props} appKey={kakaoAppKey} />;
    }

    if (googleApiKey) {
      return (
        <GooglePropertyMap
          {...props}
          apiKey={googleApiKey}
          mapId={googleMapId}
        />
      );
    }
  }

  return <LeafletPropertyMap {...props} />;
}
