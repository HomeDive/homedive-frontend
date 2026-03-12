'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import {
  CONSTITUENCY_SOURCE_ID,
  CONSTITUENCY_SOURCE_LAYER,
  loadTilesetSource,
  type VectorSourceConfig,
} from '@/lib/mapTiles';

const DEFAULT_FILL_LAYER_ID = 'default-fill';
const RESULT_FILL_LAYER_ID = 'result-fill';
const DEFAULT_OUTLINE_LAYER_ID = 'default-outline';
const SELECTED_OUTLINE_LAYER_ID = 'selected-outline';
const INTERACTIVE_LAYER_IDS = [DEFAULT_FILL_LAYER_ID, RESULT_FILL_LAYER_ID];
const EMPTY_FILTER: mapboxgl.ExpressionSpecification = ['literal', false];
const FIT_BOUNDS_OPTIONS = {
  padding: { top: 88, bottom: 88, left: 88, right: 88 },
  duration: 1000,
  maxZoom: 10.5,
};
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
  code: string;
  lat?: number;
  long?: number;
}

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

function getInteractiveLayerIds(map: mapboxgl.Map): string[] {
  return INTERACTIVE_LAYER_IDS.filter((layerId) =>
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

function createSelectedFilter(
  selectedConstituencyCode?: string,
): mapboxgl.ExpressionSpecification {
  return selectedConstituencyCode
    ? ['==', ['get', 'PCON24CD'], selectedConstituencyCode]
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
    SELECTED_OUTLINE_LAYER_ID,
  ]);

  // Normalize basemap tone with separate water/non-water colours.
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

  if (!map.getLayer(SELECTED_OUTLINE_LAYER_ID)) {
    map.addLayer(
      {
        id: SELECTED_OUTLINE_LAYER_ID,
        type: 'line',
        source: CONSTITUENCY_SOURCE_ID,
        'source-layer': CONSTITUENCY_SOURCE_LAYER,
        filter: EMPTY_FILTER,
        paint: {
          'line-color': '#f97316',
          'line-width': 3,
        },
      },
      firstLabelLayerId,
    );
  }

  // Keep basemap contour/detail lines above custom constituency fills,
  // while still below symbol/text label layers.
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

function applyConstituencyFilters(
  map: mapboxgl.Map,
  resultConstituencyCodes: string[],
  selectedConstituencyCode?: string,
): boolean {
  if (
    !map.getLayer(DEFAULT_FILL_LAYER_ID) ||
    !map.getLayer(RESULT_FILL_LAYER_ID) ||
    !map.getLayer(SELECTED_OUTLINE_LAYER_ID)
  ) {
    return false;
  }

  const resultFilter = createResultFilter(resultConstituencyCodes);

  map.setFilter(
    DEFAULT_FILL_LAYER_ID,
    resultConstituencyCodes.length > 0 ? ['!', resultFilter] : undefined,
  );
  map.setFilter(RESULT_FILL_LAYER_ID, resultFilter);
  map.setFilter(
    SELECTED_OUTLINE_LAYER_ID,
    createSelectedFilter(selectedConstituencyCode),
  );

  return true;
}

function getResultBounds(
  map: mapboxgl.Map,
  resultConstituencyCodes: string[],
): mapboxgl.LngLatBoundsLike | null {
  const features = map.querySourceFeatures(CONSTITUENCY_SOURCE_ID, {
    sourceLayer: CONSTITUENCY_SOURCE_LAYER,
    filter: createResultFilter(resultConstituencyCodes),
  });

  if (features.length === 0) {
    return null;
  }

  let minLng = Infinity;
  let maxLng = -Infinity;
  let minLat = Infinity;
  let maxLat = -Infinity;

  features.forEach((feature) => {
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
      return;
    }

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

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
    if (!mapboxgl.accessToken) {
      return;
    }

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

    const handleClick = (event: mapboxgl.MapMouseEvent) => {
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
      const interactiveLayerIds = getInteractiveLayerIds(map);
      if (interactiveLayerIds.length === 0) {
        clearTooltip();
        return;
      }

      const features = map.queryRenderedFeatures(event.point, {
        layers: interactiveLayerIds,
      });

      if (features.length === 0) {
        clearTooltip();
        return;
      }

      const feature = features[0];
      const constituencyCode = feature.properties?.PCON24CD;

      if (
        typeof constituencyCode !== 'string' ||
        constituencyCode.length === 0
      ) {
        clearTooltip();
        return;
      }

      const nextTooltip: TooltipState = {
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
      };

      setTooltip(nextTooltip);
    };

    const initialiseMap = async () => {
      const sourceConfig = await loadTilesetSource();

      if (destroyed || mapRef.current !== map) {
        return;
      }

      ensureConstituencyLayers(map, sourceConfig);
      resizeMap();
      setIsMapReady(true);
    };

    map.on('click', handleClick);
    map.on('mousemove', handleMouseMove);
    map.on('mouseleave', clearTooltip);
    map.on('movestart', clearTooltip);
    map.on('zoomstart', clearTooltip);
    mapContainer.addEventListener('mouseleave', clearTooltip);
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
      mapContainer.removeEventListener('mouseleave', clearTooltip);
      setTooltip(null);
      setIsMapReady(false);
      lastFittedCodesRef.current = '';
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !isMapReady) return;

    if (
      !applyConstituencyFilters(
        map,
        resultConstituencyCodes,
        selectedConstituencyCode,
      )
    ) {
      return;
    }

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
  }, [
    isMapReady,
    resultCodesKey,
    resultConstituencyCodes,
    selectedConstituencyCode,
  ]);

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
            <div className="body-small neutral-500">Code: {tooltip.code}</div>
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
