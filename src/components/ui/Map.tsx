'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  CONSTITUENCY_SOURCE_ID,
  CONSTITUENCY_SOURCE_LAYER,
  getConstituencyTilesetSource,
  registerPmtilesProtocol,
  type VectorSourceConfig,
} from '@/lib/mapTiles';
import {
  buildResultPinFeatureCollection,
  createEmptyResultPinFeatureCollection,
  splitResultPinFeatureCollection,
  type ConstituencySourceFeatureLike,
} from '@/lib/mapPins';
import { requireEnv } from '@/lib/requiredEnv';
import { CONSTITUENCY_CENTROIDS } from '@/data/constituencies';

const DEFAULT_FILL_LAYER_ID = 'default-fill';
const RESULT_FILL_LAYER_ID = 'result-fill';
const DEFAULT_OUTLINE_LAYER_ID = 'default-outline';
const INTERACTIVE_LAYER_IDS = [DEFAULT_FILL_LAYER_ID, RESULT_FILL_LAYER_ID];
const RESULT_PIN_SOURCE_ID = 'result-pin-source';
const SELECTED_RESULT_PIN_SOURCE_ID = 'selected-result-pin-source';
const RESULT_PIN_LAYER_ID = 'result-pin';
const SELECTED_RESULT_PIN_LAYER_ID = 'selected-result-pin';
const RESULT_PIN_CLUSTER_LAYER_ID = 'result-pin-cluster';
const RESULT_PIN_CLUSTER_COUNT_LAYER_ID = 'result-pin-cluster-count';
const RESULT_PIN_IMAGE_ID = 'result-pin-image';
const RESULT_PIN_CLUSTER_IMAGE_ID = 'result-pin-cluster-image';
const RESULT_PIN_SELECTED_IMAGE_ID = 'result-pin-selected-image';
const mapboxToken = requireEnv(
  'NEXT_PUBLIC_MAPBOX_TOKEN',
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN,
);
const EMPTY_FILTER: mapboxgl.ExpressionSpecification = ['literal', false];
const FIT_BOUNDS_OPTIONS = {
  padding: { top: 88, bottom: 88, left: 88, right: 88 },
  duration: 1000,
  maxZoom: 10.5,
};
const CLUSTER_FIT_DURATION_MS = 800;
const CLUSTER_FIT_MAX_ZOOM = 10.3;
const FIT_BOUNDS_RETRY_DELAY_MS = 150;
const MAX_FIT_BOUNDS_RETRIES = 20;

interface MapProps {
  selectedConstituencyCode?: string;
  resultConstituencyCodes?: string[];
  height?: string;
  className?: string;
  onConstituencyClick?: (constituencyCode: string) => void;
}

interface TooltipState {
  x: number;
  y: number;
  name: string;
  code?: string;
  details?: string;
  lat?: number;
  long?: number;
}

interface PinImageOptions {
  fillColour: string;
  /** Cluster pins only — normal pins keep the transparent pin-head hole. */
  solidWhitePinHead?: boolean;
}

const RESULT_PIN_SVG_PATH =
  'M16 1C24.2843 1 31 7.71572 31 16C31 20.6998 28.9006 25.1425 26.3252 28.8311C24.0683 32.0636 21.4203 34.7532 19.416 36.5781L18.5996 37.3066C17.143 38.5788 15.0399 38.6186 13.543 37.4258L13.4004 37.3066C11.344 35.5109 8.25409 32.5253 5.6748 28.8311C3.09942 25.1425 1 20.6998 1 16C1 7.71572 7.71572 1 16 1ZM16 8.75C11.9959 8.75 8.75 11.9959 8.75 16C8.75 20.0041 11.9959 23.25 16 23.25C20.0041 23.25 23.25 20.0041 23.25 16C23.25 11.9959 20.0041 8.75 16 8.75Z';

/** Inner circle of RESULT_PIN_SVG_PATH (bounds 8.75–23.25 → r = 7.25). */
const RESULT_PIN_HEAD_CIRCLE = { cx: 16, cy: 16, r: 7.25 } as const;

function getMapHeight(height?: string): string {
  if (height) {
    return height;
  }

  const headerEl = document.querySelector('.nav') as HTMLElement | null;
  const footerEl = document.querySelector('.footer') as HTMLElement | null;
  const headerHeight = headerEl?.offsetHeight ?? 100;
  const footerHeight = footerEl?.offsetHeight ?? 0;

  return `calc(100vh - ${headerHeight}px - ${footerHeight}px)`;
}

function applyContainerHeight(
  mapContainer: HTMLDivElement,
  height?: string,
): void {
  mapContainer.style.height = getMapHeight(height);
}

function getFirstLabelLayerId(map: mapboxgl.Map): string | undefined {
  return map.getStyle().layers?.find((layer) => {
    if (layer.type !== 'symbol') return false;
    const layout = (layer as { layout?: Record<string, unknown> }).layout;
    return typeof layout?.['text-field'] !== 'undefined';
  })?.id;
}

function getTopLayerId(map: mapboxgl.Map): string | undefined {
  const layers = map.getStyle().layers;

  if (!layers || layers.length === 0) {
    return undefined;
  }

  return layers[layers.length - 1]?.id;
}

function getInteractiveLayerIds(map: mapboxgl.Map): string[] {
  return INTERACTIVE_LAYER_IDS.filter((layerId) =>
    Boolean(map.getLayer(layerId)),
  );
}

function getResultPinLayerIds(map: mapboxgl.Map): string[] {
  return [SELECTED_RESULT_PIN_LAYER_ID, RESULT_PIN_LAYER_ID].filter((layerId) =>
    Boolean(map.getLayer(layerId)),
  );
}

function getClusterLayerIds(map: mapboxgl.Map): string[] {
  return [RESULT_PIN_CLUSTER_LAYER_ID].filter((layerId) =>
    Boolean(map.getLayer(layerId)),
  );
}

function createResultFilter(
  resultConstituencyCodes: string[],
): mapboxgl.ExpressionSpecification {
  return resultConstituencyCodes.length > 0
    ? ['in', ['get', 'PCON24CD'], ['literal', resultConstituencyCodes]]
    : EMPTY_FILTER;
}

function ensureConstituencyLayers(
  map: mapboxgl.Map,
  sourceConfig: VectorSourceConfig,
): void {
  const theme = getComputedStyle(document.documentElement);
  const defaultFillColour =
    theme.getPropertyValue('--brand-300').trim() || '#93c5fd';
  const resultFillColour =
    theme.getPropertyValue('--brand-500').trim() || '#2563eb';
  const outlineColour =
    theme.getPropertyValue('--brand-100').trim() || '#ffffff';
  const firstLabelLayerId = getFirstLabelLayerId(map);
  const waterTone = '#F9F9F9';
  const nonWaterTone = '#E7E7E7';
  const customLayerIds = new Set([
    DEFAULT_FILL_LAYER_ID,
    RESULT_FILL_LAYER_ID,
    DEFAULT_OUTLINE_LAYER_ID,
  ]);

  map.getStyle().layers?.forEach((layer) => {
    if (customLayerIds.has(layer.id)) return;

    const layerSource = (layer as { source?: string }).source;
    if (layerSource === CONSTITUENCY_SOURCE_ID) return;

    const layerIdLower = layer.id.toLowerCase();
    const isWaterLayer = layerIdLower.includes('water');

    if (layer.type === 'background') {
      map.setPaintProperty(layer.id, 'background-color', nonWaterTone);
    }
    if (layer.type === 'fill') {
      map.setPaintProperty(
        layer.id,
        'fill-color',
        isWaterLayer ? waterTone : nonWaterTone,
      );
    }
    if (layer.type === 'line') {
      map.setPaintProperty(
        layer.id,
        'line-color',
        isWaterLayer ? waterTone : nonWaterTone,
      );
      map.setPaintProperty(layer.id, 'line-opacity', 0.1);
    }
  });

  if (!map.getSource(CONSTITUENCY_SOURCE_ID)) {
    map.addSource(
      CONSTITUENCY_SOURCE_ID,
      sourceConfig as mapboxgl.VectorSourceSpecification,
    );
  }

  if (!map.getLayer(DEFAULT_FILL_LAYER_ID)) {
    map.addLayer(
      {
        id: DEFAULT_FILL_LAYER_ID,
        type: 'fill',
        source: CONSTITUENCY_SOURCE_ID,
        'source-layer': CONSTITUENCY_SOURCE_LAYER,
        paint: {
          'fill-color': defaultFillColour,
          'fill-opacity': 1,
        },
      },
      firstLabelLayerId,
    );
  }

  if (!map.getLayer(RESULT_FILL_LAYER_ID)) {
    map.addLayer(
      {
        id: RESULT_FILL_LAYER_ID,
        type: 'fill',
        source: CONSTITUENCY_SOURCE_ID,
        'source-layer': CONSTITUENCY_SOURCE_LAYER,
        filter: EMPTY_FILTER,
        paint: {
          'fill-color': resultFillColour,
          'fill-opacity': 1,
        },
      },
      firstLabelLayerId,
    );
  }

  if (!map.getLayer(DEFAULT_OUTLINE_LAYER_ID)) {
    map.addLayer(
      {
        id: DEFAULT_OUTLINE_LAYER_ID,
        type: 'line',
        source: CONSTITUENCY_SOURCE_ID,
        'source-layer': CONSTITUENCY_SOURCE_LAYER,
        layout: {
          'line-join': 'round',
          'line-cap': 'round',
        },
        paint: {
          'line-color': outlineColour,
          'line-width': 0.8,
          'line-opacity': 1,
        },
      },
      firstLabelLayerId,
    );
  }

  const basemapDetailLineLayerIds =
    map
      .getStyle()
      .layers?.filter((layer) => {
        if (customLayerIds.has(layer.id)) return false;
        const layerSource = (layer as { source?: string }).source;
        if (layerSource === CONSTITUENCY_SOURCE_ID) return false;
        return layer.type === 'line';
      })
      .map((layer) => layer.id) ?? [];

  basemapDetailLineLayerIds.forEach((layerId) => {
    if (!map.getLayer(layerId)) return;
    map.moveLayer(layerId, firstLabelLayerId);
  });

  const textLabelLayerIds =
    map
      .getStyle()
      .layers?.filter((layer) => {
        if (layer.type !== 'symbol') return false;
        const layout = (layer as { layout?: Record<string, unknown> }).layout;
        return typeof layout?.['text-field'] !== 'undefined';
      })
      .map((layer) => layer.id) ?? [];

  textLabelLayerIds.forEach((layerId) => {
    map.setPaintProperty(layerId, 'text-color', '#FFFFFF');
    map.setPaintProperty(layerId, 'text-halo-color', '#000000');
    map.setPaintProperty(layerId, 'text-halo-width', 0);
    map.setPaintProperty(layerId, 'text-halo-blur', 0);
  });
}

function createSvgPinImage(options: PinImageOptions): ImageData | null {
  const { fillColour, solidWhitePinHead = false } = options;
  const pixelRatio = 2;
  const width = 32;
  const height = 40;
  const canvas = document.createElement('canvas');
  canvas.width = width * pixelRatio;
  canvas.height = height * pixelRatio;

  const context = canvas.getContext('2d');
  if (!context) {
    return null;
  }

  context.scale(pixelRatio, pixelRatio);
  context.fillStyle = fillColour;
  const pinPath = new Path2D(RESULT_PIN_SVG_PATH);
  context.strokeStyle = '#ffffff';
  context.lineWidth = 2;
  context.lineJoin = 'round';
  context.fill(pinPath, 'evenodd');
  context.stroke(pinPath);

  if (solidWhitePinHead) {
    context.beginPath();
    context.arc(
      RESULT_PIN_HEAD_CIRCLE.cx,
      RESULT_PIN_HEAD_CIRCLE.cy,
      RESULT_PIN_HEAD_CIRCLE.r,
      0,
      Math.PI * 2,
    );
    context.fillStyle = '#ffffff';
    context.fill();
  }

  return context.getImageData(0, 0, canvas.width, canvas.height);
}

function ensureResultPinImage(
  map: mapboxgl.Map,
  imageId: string,
  options: PinImageOptions,
): void {
  if (map.hasImage(imageId)) {
    return;
  }

  const image = createSvgPinImage(options);
  if (!image) {
    return;
  }

  map.addImage(imageId, image, { pixelRatio: 2 });
}

function ensureClusterPinImage(map: mapboxgl.Map, imageId: string): void {
  if (map.hasImage(imageId)) {
    return;
  }

  const theme = getComputedStyle(document.documentElement);
  const clusterPinFill =
    theme.getPropertyValue('--brand-700').trim() || '#1b8675';
  const image = createSvgPinImage({
    fillColour: clusterPinFill,
    solidWhitePinHead: true,
  });
  if (!image) {
    return;
  }

  map.addImage(imageId, image, { pixelRatio: 2 });
}

function ensureResultPinLayers(map: mapboxgl.Map): void {
  const theme = getComputedStyle(document.documentElement);
  const topLayerId = getTopLayerId(map);
  const defaultPinFill =
    theme.getPropertyValue('--brand-500').trim() || '#1b8675';
  const selectedPinFill =
    theme.getPropertyValue('--brand-800').trim() || '#19564e';
  const clusterCountTextColour =
    theme.getPropertyValue('--brand-900').trim() || '#194842';

  ensureResultPinImage(map, RESULT_PIN_IMAGE_ID, {
    fillColour: defaultPinFill,
  });
  ensureResultPinImage(map, RESULT_PIN_SELECTED_IMAGE_ID, {
    fillColour: selectedPinFill,
  });
  ensureClusterPinImage(map, RESULT_PIN_CLUSTER_IMAGE_ID);

  if (!map.getSource(RESULT_PIN_SOURCE_ID)) {
    map.addSource(RESULT_PIN_SOURCE_ID, {
      type: 'geojson',
      data: createEmptyResultPinFeatureCollection(),
      cluster: true,
      clusterMaxZoom: 7,
      clusterRadius: 54,
    });
  }

  if (!map.getSource(SELECTED_RESULT_PIN_SOURCE_ID)) {
    map.addSource(SELECTED_RESULT_PIN_SOURCE_ID, {
      type: 'geojson',
      data: createEmptyResultPinFeatureCollection(),
    });
  }

  if (!map.getLayer(RESULT_PIN_CLUSTER_LAYER_ID)) {
    map.addLayer(
      {
        id: RESULT_PIN_CLUSTER_LAYER_ID,
        type: 'symbol',
        source: RESULT_PIN_SOURCE_ID,
        filter: ['has', 'point_count'],
        layout: {
          'icon-image': RESULT_PIN_CLUSTER_IMAGE_ID,
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
      topLayerId,
    );
  }

  if (!map.getLayer(RESULT_PIN_CLUSTER_COUNT_LAYER_ID)) {
    map.addLayer(
      {
        id: RESULT_PIN_CLUSTER_COUNT_LAYER_ID,
        type: 'symbol',
        source: RESULT_PIN_SOURCE_ID,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['DIN Offc Pro Bold', 'Arial Unicode MS Regular'],
          'text-size': 14,
          // Cluster point = pin tip (icon-anchor bottom). Negative y moves label up into the white head (ems).
          'text-offset': [0, -1.7],
          'text-anchor': 'center',
          'text-allow-overlap': true,
          'text-ignore-placement': true,
        },
        paint: {
          'text-color': clusterCountTextColour,
        },
      },
      topLayerId,
    );
  }

  if (!map.getLayer(RESULT_PIN_LAYER_ID)) {
    map.addLayer(
      {
        id: RESULT_PIN_LAYER_ID,
        type: 'symbol',
        source: RESULT_PIN_SOURCE_ID,
        filter: ['!', ['has', 'point_count']],
        layout: {
          'icon-image': RESULT_PIN_IMAGE_ID,
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
      topLayerId,
    );
  }

  if (!map.getLayer(SELECTED_RESULT_PIN_LAYER_ID)) {
    map.addLayer(
      {
        id: SELECTED_RESULT_PIN_LAYER_ID,
        type: 'symbol',
        source: SELECTED_RESULT_PIN_SOURCE_ID,
        layout: {
          'icon-image': RESULT_PIN_SELECTED_IMAGE_ID,
          'icon-anchor': 'bottom',
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
      topLayerId,
    );
  }
}

function applyConstituencyFilters(
  map: mapboxgl.Map,
  resultConstituencyCodes: string[],
): boolean {
  if (
    !map.getLayer(DEFAULT_FILL_LAYER_ID) ||
    !map.getLayer(RESULT_FILL_LAYER_ID)
  ) {
    return false;
  }

  const resultFilter = createResultFilter(resultConstituencyCodes);

  map.setFilter(
    DEFAULT_FILL_LAYER_ID,
    resultConstituencyCodes.length > 0 ? ['!', resultFilter] : undefined,
  );
  map.setFilter(RESULT_FILL_LAYER_ID, resultFilter);

  return true;
}

function setResultPinData(
  map: mapboxgl.Map,
  featureCollection: ReturnType<typeof createEmptyResultPinFeatureCollection>,
): void {
  const { defaultPins, selectedPins } =
    splitResultPinFeatureCollection(featureCollection);
  const defaultPinSource = map.getSource(RESULT_PIN_SOURCE_ID);
  const selectedPinSource = map.getSource(SELECTED_RESULT_PIN_SOURCE_ID);

  if (defaultPinSource) {
    (defaultPinSource as mapboxgl.GeoJSONSource).setData(defaultPins);
  }

  if (selectedPinSource) {
    (selectedPinSource as mapboxgl.GeoJSONSource).setData(selectedPins);
  }
}

function getResultBounds(
  map: mapboxgl.Map,
  resultConstituencyCodes: string[],
): mapboxgl.LngLatBoundsLike | null {
  const lookupCoordinates = getConstituencyCoordinates(resultConstituencyCodes);
  const features = map.querySourceFeatures(CONSTITUENCY_SOURCE_ID, {
    sourceLayer: CONSTITUENCY_SOURCE_LAYER,
    filter: createResultFilter(resultConstituencyCodes),
  });
  const coordinates = features.flatMap((feature) => {
    const lat = feature.properties?.LAT
      ? parseFloat(feature.properties.LAT)
      : undefined;
    const lon = feature.properties?.LONG
      ? parseFloat(feature.properties.LONG)
      : undefined;

    if (
      lat === undefined ||
      lon === undefined ||
      Number.isNaN(lat) ||
      Number.isNaN(lon)
    ) {
      return [];
    }

    return [[lon, lat] as [number, number]];
  });

  return getBoundsFromCoordinates([...lookupCoordinates, ...coordinates]);
}

function getResultBoundsFromLookup(
  resultConstituencyCodes: string[],
): mapboxgl.LngLatBoundsLike | null {
  const coordinates = getConstituencyCoordinates(resultConstituencyCodes);

  if (coordinates.length !== resultConstituencyCodes.length) {
    return null;
  }

  return getBoundsFromCoordinates(coordinates);
}

function getConstituencyCoordinates(
  constituencyCodes: string[],
): [number, number][] {
  return constituencyCodes.flatMap((code) => {
    const centroid = CONSTITUENCY_CENTROIDS[code];

    if (!centroid) {
      return [];
    }

    return [[centroid.lon, centroid.lat] as [number, number]];
  });
}

function getConstituencySourceFeatures(
  constituencyCodes: string[],
): ConstituencySourceFeatureLike[] {
  return constituencyCodes.flatMap((code) => {
    const centroid = CONSTITUENCY_CENTROIDS[code];

    if (!centroid) {
      return [];
    }

    return [
      {
        properties: {
          PCON24CD: code,
          PCON24NM: centroid.name,
          LAT: centroid.lat,
          LONG: centroid.lon,
        },
      },
    ];
  });
}

function getBoundsFromCoordinates(
  coordinates: [number, number][],
): mapboxgl.LngLatBoundsLike | null {
  if (coordinates.length === 0) {
    return null;
  }

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  coordinates.forEach(([lon, lat]) => {
    minLng = Math.min(minLng, lon);
    maxLng = Math.max(maxLng, lon);
    minLat = Math.min(minLat, lat);
    maxLat = Math.max(maxLat, lat);
  });

  if (
    minLng === Infinity ||
    maxLng === -Infinity ||
    minLat === Infinity ||
    maxLat === -Infinity
  ) {
    return null;
  }

  const minPadding = 0.03;
  if (maxLng - minLng < minPadding) {
    const centreLng = (minLng + maxLng) / 2;
    minLng = centreLng - minPadding / 2;
    maxLng = centreLng + minPadding / 2;
  }
  if (maxLat - minLat < minPadding) {
    const centreLat = (minLat + maxLat) / 2;
    minLat = centreLat - minPadding / 2;
    maxLat = centreLat + minPadding / 2;
  }

  return [
    [minLng, minLat],
    [maxLng, maxLat],
  ];
}

function getFeatureCoordinates(feature: {
  geometry?: {
    type?: string;
    coordinates?: unknown;
  } | null;
}): [number, number] | null {
  if (feature.geometry?.type !== 'Point') {
    return null;
  }

  const coordinates = feature.geometry.coordinates;
  if (!Array.isArray(coordinates) || coordinates.length < 2) {
    return null;
  }

  const [longitude, latitude] = coordinates;

  if (
    typeof longitude !== 'number' ||
    typeof latitude !== 'number' ||
    !Number.isFinite(longitude) ||
    !Number.isFinite(latitude)
  ) {
    return null;
  }

  return [longitude, latitude];
}

function getClusterFitPadding(map: mapboxgl.Map): mapboxgl.PaddingOptions {
  const container = map.getContainer();

  return {
    top: Math.max(48, Math.round(container.clientHeight * 0.08)),
    right: Math.max(32, Math.round(container.clientWidth * 0.06)),
    bottom: Math.max(120, Math.round(container.clientHeight * 0.16)),
    left: Math.max(32, Math.round(container.clientWidth * 0.06)),
  };
}

function zoomToCluster(
  map: mapboxgl.Map,
  clusterFeature: mapboxgl.MapboxGeoJSONFeature,
): void {
  const clusterIdValue = clusterFeature.properties?.cluster_id;
  const clusterId =
    typeof clusterIdValue === 'number'
      ? clusterIdValue
      : Number(clusterIdValue);
  const pointCountValue = clusterFeature.properties?.point_count;
  const pointCount =
    typeof pointCountValue === 'number'
      ? pointCountValue
      : Number(pointCountValue);

  if (!Number.isFinite(clusterId) || !Number.isFinite(pointCount)) {
    return;
  }

  const source = map.getSource(RESULT_PIN_SOURCE_ID);
  if (!source) {
    return;
  }

  (source as mapboxgl.GeoJSONSource).getClusterLeaves(
    clusterId,
    Math.max(1, pointCount),
    0,
    (error, features) => {
      if (error) {
        return;
      }

      const bounds = getBoundsFromCoordinates(
        (features ?? []).flatMap((feature) => {
          const coordinates = getFeatureCoordinates(feature);
          return coordinates ? [coordinates] : [];
        }),
      );

      if (!bounds) {
        return;
      }

      map.fitBounds(bounds, {
        padding: getClusterFitPadding(map),
        duration: CLUSTER_FIT_DURATION_MS,
        maxZoom: CLUSTER_FIT_MAX_ZOOM,
        essential: true,
      });
    },
  );
}

export default function Map({
  selectedConstituencyCode,
  resultConstituencyCodes = [],
  height,
  className = '',
  onConstituencyClick,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const onConstituencyClickRef = useRef(onConstituencyClick);
  const heightRef = useRef(height);
  const lastFittedCodesRef = useRef('');
  const lastCentredConstituencyCodeRef = useRef('');
  const [isMapReady, setIsMapReady] = useState(false);
  const [tooltip, setTooltip] = useState<TooltipState | null>(null);
  const resultCodesKey = [...resultConstituencyCodes].sort().join('|');

  useEffect(() => {
    onConstituencyClickRef.current = onConstituencyClick;
  }, [onConstituencyClick]);

  useEffect(() => {
    heightRef.current = height;

    if (!mapContainerRef.current) return;

    applyContainerHeight(mapContainerRef.current, height);
    mapRef.current?.resize();
  }, [height]);

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    mapboxgl.accessToken = mapboxToken;

    const mapContainer = mapContainerRef.current;
    applyContainerHeight(mapContainer, heightRef.current);

    const map = new mapboxgl.Map({
      container: mapContainer,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-3, 55.5],
      zoom: 5.1,
      projection: 'mercator',
      renderWorldCopies: false,
    });

    mapRef.current = map;

    const resizeMap = () => {
      applyContainerHeight(mapContainer, heightRef.current);
      map.resize();
    };

    window.addEventListener('resize', resizeMap);

    const resizeObserver = new ResizeObserver(resizeMap);
    resizeObserver.observe(mapContainer);
    if (mapContainer.parentElement) {
      resizeObserver.observe(mapContainer.parentElement);
    }

    let destroyed = false;

    const clearTooltip = () => {
      setTooltip(null);
    };

    const handleContainerMouseLeave = () => {
      map.getCanvas().style.cursor = '';
      clearTooltip();
    };

    const handleClick = (event: mapboxgl.MapMouseEvent) => {
      const pinLayerIds = getResultPinLayerIds(map);
      if (pinLayerIds.length > 0) {
        const pinFeatures = map.queryRenderedFeatures(event.point, {
          layers: pinLayerIds,
        });
        const constituencyCode = pinFeatures[0]?.properties?.constituencyCode;

        if (
          typeof constituencyCode === 'string' &&
          constituencyCode.length > 0 &&
          onConstituencyClickRef.current
        ) {
          onConstituencyClickRef.current(constituencyCode);
          return;
        }
      }

      const clusterLayerIds = getClusterLayerIds(map);
      if (clusterLayerIds.length > 0) {
        const clusterFeatures = map.queryRenderedFeatures(event.point, {
          layers: clusterLayerIds,
        });

        if (clusterFeatures.length > 0) {
          zoomToCluster(map, clusterFeatures[0]);
          return;
        }
      }

      if (!onConstituencyClickRef.current) return;

      const interactiveLayerIds = getInteractiveLayerIds(map);
      if (interactiveLayerIds.length === 0) return;

      const features = map.queryRenderedFeatures(event.point, {
        layers: interactiveLayerIds,
      });
      const constituencyCode = features[0]?.properties?.PCON24CD;

      if (typeof constituencyCode === 'string' && constituencyCode.length > 0) {
        onConstituencyClickRef.current(constituencyCode);
      }
    };

    const handleMouseMove = (event: mapboxgl.MapMouseEvent) => {
      const pinLayerIds = getResultPinLayerIds(map);
      if (pinLayerIds.length > 0) {
        const pinFeatures = map.queryRenderedFeatures(event.point, {
          layers: pinLayerIds,
        });

        if (pinFeatures.length > 0) {
          const feature = pinFeatures[0];
          const longitude = Number(feature.properties?.longitude);
          const latitude = Number(feature.properties?.latitude);

          map.getCanvas().style.cursor = 'pointer';
          setTooltip({
            x: event.point.x,
            y: event.point.y,
            name:
              feature.properties?.constituencyName ||
              feature.properties?.constituencyCode ||
              'Unknown',
            code:
              typeof feature.properties?.constituencyCode === 'string'
                ? feature.properties.constituencyCode
                : undefined,
            lat: Number.isFinite(latitude) ? latitude : undefined,
            long: Number.isFinite(longitude) ? longitude : undefined,
          });
          return;
        }
      }

      const clusterLayerIds = getClusterLayerIds(map);
      if (clusterLayerIds.length > 0) {
        const clusterFeatures = map.queryRenderedFeatures(event.point, {
          layers: clusterLayerIds,
        });

        if (clusterFeatures.length > 0) {
          const pointCount = Number(
            clusterFeatures[0]?.properties?.point_count,
          );

          map.getCanvas().style.cursor = 'pointer';
          setTooltip({
            x: event.point.x,
            y: event.point.y,
            name: `${pointCount} constituencies`,
            details: 'Zoom in to split this cluster',
          });
          return;
        }
      }

      const interactiveLayerIds = getInteractiveLayerIds(map);
      if (interactiveLayerIds.length === 0) {
        map.getCanvas().style.cursor = '';
        clearTooltip();
        return;
      }

      const features = map.queryRenderedFeatures(event.point, {
        layers: interactiveLayerIds,
      });

      if (features.length === 0) {
        map.getCanvas().style.cursor = '';
        clearTooltip();
        return;
      }

      const feature = features[0];
      const constituencyCode = feature.properties?.PCON24CD;

      if (
        typeof constituencyCode !== 'string' ||
        constituencyCode.length === 0
      ) {
        map.getCanvas().style.cursor = '';
        clearTooltip();
        return;
      }

      map.getCanvas().style.cursor = 'pointer';
      setTooltip({
        x: event.point.x,
        y: event.point.y,
        name:
          feature.properties?.PCON24NM ||
          feature.properties?.PCON24CD ||
          'Unknown',
        code: constituencyCode,
        lat: feature.properties?.LAT
          ? parseFloat(feature.properties.LAT)
          : undefined,
        long: feature.properties?.LONG
          ? parseFloat(feature.properties.LONG)
          : undefined,
      });
    };

    const initialiseMap = async () => {
      registerPmtilesProtocol();
      const sourceConfig = getConstituencyTilesetSource();

      if (destroyed || mapRef.current !== map) {
        return;
      }

      ensureConstituencyLayers(map, sourceConfig);
      ensureResultPinLayers(map);
      resizeMap();
      setIsMapReady(true);
    };

    map.on('click', handleClick);
    map.on('mousemove', handleMouseMove);
    map.on('mouseleave', () => {
      map.getCanvas().style.cursor = '';
      clearTooltip();
    });
    map.on('movestart', clearTooltip);
    map.on('zoomstart', clearTooltip);
    mapContainer.addEventListener('mouseleave', handleContainerMouseLeave);
    map.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
        showCompass: false,
        showZoom: true,
      }),
      'top-right',
    );
    map.on('load', () => {
      void initialiseMap();
    });

    if (map.loaded()) {
      void initialiseMap();
    }

    return () => {
      destroyed = true;
      window.removeEventListener('resize', resizeMap);
      resizeObserver.disconnect();
      mapContainer.removeEventListener('mouseleave', handleContainerMouseLeave);
      map.getCanvas().style.cursor = '';
      setTooltip(null);
      setIsMapReady(false);
      lastFittedCodesRef.current = '';
      lastCentredConstituencyCodeRef.current = '';
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    applyConstituencyFilters(map, resultConstituencyCodes);

    if (resultCodesKey.length === 0) {
      lastFittedCodesRef.current = '';
      return;
    }

    if (lastFittedCodesRef.current === resultCodesKey) {
      return;
    }

    let cancelled = false;
    let retries = 0;
    let retryTimerId: number | null = null;

    const tryFitBounds = () => {
      if (cancelled) {
        return;
      }

      const lookupBounds = getResultBoundsFromLookup(resultConstituencyCodes);
      if (lookupBounds) {
        map.resize();
        map.fitBounds(lookupBounds, FIT_BOUNDS_OPTIONS);
        lastFittedCodesRef.current = resultCodesKey;
        return;
      }

      if (
        !map.getSource(CONSTITUENCY_SOURCE_ID) ||
        !map.isSourceLoaded(CONSTITUENCY_SOURCE_ID)
      ) {
        if (retries >= MAX_FIT_BOUNDS_RETRIES) {
          return;
        }
        retries += 1;
        retryTimerId = window.setTimeout(
          tryFitBounds,
          FIT_BOUNDS_RETRY_DELAY_MS,
        );
        return;
      }

      const bounds = getResultBounds(map, resultConstituencyCodes);
      if (!bounds) {
        if (retries >= MAX_FIT_BOUNDS_RETRIES) {
          return;
        }
        retries += 1;
        retryTimerId = window.setTimeout(
          tryFitBounds,
          FIT_BOUNDS_RETRY_DELAY_MS,
        );
        return;
      }

      map.resize();
      map.fitBounds(bounds, FIT_BOUNDS_OPTIONS);
      lastFittedCodesRef.current = resultCodesKey;
    };

    tryFitBounds();

    return () => {
      cancelled = true;
      if (retryTimerId !== null) {
        window.clearTimeout(retryTimerId);
      }
    };
  }, [isMapReady, resultCodesKey, resultConstituencyCodes]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (resultConstituencyCodes.length === 0) {
      setResultPinData(map, createEmptyResultPinFeatureCollection());
      return;
    }

    let cancelled = false;
    let retries = 0;
    let retryTimerId: number | null = null;

    const trySetPins = () => {
      if (cancelled) {
        return;
      }

      const lookupFeatures = getConstituencySourceFeatures(
        resultConstituencyCodes,
      );
      if (lookupFeatures.length === resultConstituencyCodes.length) {
        const featureCollection = buildResultPinFeatureCollection({
          resultConstituencyCodes,
          sourceFeatures: lookupFeatures,
          selectedConstituencyCode,
        });
        setResultPinData(map, featureCollection);
        return;
      }

      if (
        !map.getSource(CONSTITUENCY_SOURCE_ID) ||
        !map.isSourceLoaded(CONSTITUENCY_SOURCE_ID)
      ) {
        if (retries >= MAX_FIT_BOUNDS_RETRIES) {
          return;
        }

        retries += 1;
        retryTimerId = window.setTimeout(trySetPins, FIT_BOUNDS_RETRY_DELAY_MS);
        return;
      }

      const featureCollection = buildResultPinFeatureCollection({
        resultConstituencyCodes,
        sourceFeatures: [
          ...getConstituencySourceFeatures(resultConstituencyCodes),
          ...map.querySourceFeatures(CONSTITUENCY_SOURCE_ID, {
            sourceLayer: CONSTITUENCY_SOURCE_LAYER,
            filter: createResultFilter(resultConstituencyCodes),
          }),
        ],
        selectedConstituencyCode,
      });

      setResultPinData(map, featureCollection);
    };

    trySetPins();

    return () => {
      cancelled = true;
      if (retryTimerId !== null) {
        window.clearTimeout(retryTimerId);
      }
    };
  }, [
    isMapReady,
    resultCodesKey,
    resultConstituencyCodes,
    selectedConstituencyCode,
  ]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (!selectedConstituencyCode) {
      lastCentredConstituencyCodeRef.current = '';
      return;
    }

    if (lastCentredConstituencyCodeRef.current === selectedConstituencyCode) {
      return;
    }

    let cancelled = false;
    let retries = 0;
    let retryTimerId: number | null = null;

    const tryCentreMap = () => {
      if (cancelled) {
        return;
      }

      const lookupCoordinates = getConstituencyCoordinates([
        selectedConstituencyCode,
      ])[0];
      if (lookupCoordinates) {
        map.easeTo({
          center: lookupCoordinates,
          duration: 850,
          essential: true,
        });
        lastCentredConstituencyCodeRef.current = selectedConstituencyCode;
        return;
      }

      if (
        !map.getSource(CONSTITUENCY_SOURCE_ID) ||
        !map.isSourceLoaded(CONSTITUENCY_SOURCE_ID)
      ) {
        if (retries >= MAX_FIT_BOUNDS_RETRIES) {
          return;
        }

        retries += 1;
        retryTimerId = window.setTimeout(
          tryCentreMap,
          FIT_BOUNDS_RETRY_DELAY_MS,
        );
        return;
      }

      const featureCollection = buildResultPinFeatureCollection({
        resultConstituencyCodes: [selectedConstituencyCode],
        sourceFeatures: [
          ...getConstituencySourceFeatures([selectedConstituencyCode]),
          ...map.querySourceFeatures(CONSTITUENCY_SOURCE_ID, {
            sourceLayer: CONSTITUENCY_SOURCE_LAYER,
            filter: ['==', ['get', 'PCON24CD'], selectedConstituencyCode],
          }),
        ],
        selectedConstituencyCode,
      });
      const coordinates = featureCollection.features[0]?.geometry.coordinates;

      if (!coordinates) {
        if (retries >= MAX_FIT_BOUNDS_RETRIES) {
          return;
        }

        retries += 1;
        retryTimerId = window.setTimeout(
          tryCentreMap,
          FIT_BOUNDS_RETRY_DELAY_MS,
        );
        return;
      }

      map.easeTo({
        center: coordinates,
        duration: 850,
        essential: true,
      });
      lastCentredConstituencyCodeRef.current = selectedConstituencyCode;
    };

    tryCentreMap();

    return () => {
      cancelled = true;
      if (retryTimerId !== null) {
        window.clearTimeout(retryTimerId);
      }
    };
  }, [isMapReady, selectedConstituencyCode]);

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%' }}>
      <div
        ref={mapContainerRef}
        className={className}
        style={{ width: '100%', height: '100%' }}
      />
      {tooltip && (
        <div
          className="map-tooltip"
          style={{
            left: `${tooltip.x + 5}px`,
            top: `${tooltip.y - 5}px`,
          }}
        >
          <div className="label-medium neutral-950">{tooltip.name}</div>
          <div className="flex-v-2 lhs">
            {tooltip.code && (
              <div className="body-small neutral-500">Code: {tooltip.code}</div>
            )}
            {tooltip.details && (
              <div className="body-small neutral-500">{tooltip.details}</div>
            )}
            {tooltip.lat !== undefined && tooltip.long !== undefined && (
              <div className="flex-h-6">
                <div className="body-small neutral-500">
                  Lat: {tooltip.lat.toFixed(4)}
                </div>
                <div className="map-tooltip-dot"></div>
                <div className="body-small neutral-500">
                  Lon: {tooltip.long.toFixed(4)}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
