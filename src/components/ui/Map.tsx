'use client';

import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

interface MapProps {
  selectedConstituencyCode?: string;
  resultConstituencyCodes?: string[];
  height?: string;
  className?: string;
  onConstituencyClick?: (constituencyCode: string) => void;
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
  const tooltipPositionRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasFittedBoundsRef = useRef(false);
  const previousCodesRef = useRef('');
  const shouldFitBoundsRef = useRef(false);
  const intersectionObserverRef = useRef<IntersectionObserver | null>(null);
  const resultCodesKey = [...resultConstituencyCodes].sort().join('|');
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    name: string;
    code: string;
    lat?: number;
    long?: number;
  } | null>(null);

  useEffect(() => {
    if (mapRef.current || !mapContainerRef.current) return;

    const sizeToViewport = () => {
      if (!mapContainerRef.current) return;
      if (height) {
        mapContainerRef.current.style.height = height;
        return;
      }

      const headerEl = document.querySelector('.nav') as HTMLElement | null;
      const footerEl = document.querySelector('.footer') as HTMLElement | null;
      const headerHeight = headerEl?.offsetHeight ?? 100;
      const footerHeight = footerEl?.offsetHeight ?? 0;

      mapContainerRef.current.style.height = `calc(100vh - ${headerHeight}px - ${footerHeight}px)`;
    };

    sizeToViewport();
    window.addEventListener('resize', sizeToViewport);

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
    if (!mapboxgl.accessToken) {
      window.removeEventListener('resize', sizeToViewport);
      return;
    }

    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-3, 55.5],
      zoom: 5.1,
      minZoom: 4.8,
      maxBounds: [
        [-11.5, 49.5],
        [2.5, 60.9],
      ],
      projection: 'mercator',
    });

    const addConstituencyLayers = () => {
      const map = mapRef.current;
      if (!map) return;
      const theme = getComputedStyle(document.documentElement);
      const defaultFill =
        theme.getPropertyValue('--brand-300').trim() || '#93c5fd';
      const resultFill =
        theme.getPropertyValue('--brand-500').trim() || '#2563eb';
      const outlineColour =
        theme.getPropertyValue('--brand-100').trim() || '#ffffff';
      const defaultFilter =
        resultConstituencyCodes.length > 0
          ? [
              '!',
              ['in', ['get', 'PCON24CD'], ['literal', resultConstituencyCodes]],
            ]
          : undefined;
      const resultFilter: mapboxgl.ExpressionSpecification =
        resultConstituencyCodes.length > 0
          ? ['in', ['get', 'PCON24CD'], ['literal', resultConstituencyCodes]]
          : ['literal', false];
      const selectedFilter: mapboxgl.ExpressionSpecification =
        selectedConstituencyCode
          ? ['==', ['get', 'PCON24CD'], selectedConstituencyCode]
          : ['literal', false];
      const customLayerIds = new Set([
        'default-fill',
        'result-fill',
        'default-outline',
        'selected-outline',
      ]);

      const firstLabelLayerId = map.getStyle().layers?.find((layer) => {
        if (layer.type !== 'symbol') return false;
        const layout = (layer as { layout?: Record<string, unknown> }).layout;
        return typeof layout?.['text-field'] !== 'undefined';
      })?.id;

      if (!map.getSource('mytiles')) {
        map.addSource('mytiles', {
          type: 'vector',
          tiles: ['/api/tiles/data/constituencies/{z}/{x}/{y}.pbf'],
          minzoom: 0,
          maxzoom: 14,
        });
      }

      if (!map.getLayer('default-fill')) {
        map.addLayer(
          {
            id: 'default-fill',
            type: 'fill',
            source: 'mytiles',
            'source-layer': 'constituencies',
            filter: defaultFilter,
            paint: {
              'fill-color': defaultFill,
              'fill-opacity': 1,
            },
          },
          firstLabelLayerId,
        );
      }

      if (!map.getLayer('result-fill')) {
        map.addLayer(
          {
            id: 'result-fill',
            type: 'fill',
            source: 'mytiles',
            'source-layer': 'constituencies',
            filter: resultFilter,
            paint: {
              'fill-color': resultFill,
              'fill-opacity': 1,
            },
          },
          firstLabelLayerId,
        );
      }

      if (!map.getLayer('default-outline')) {
        map.addLayer(
          {
            id: 'default-outline',
            type: 'line',
            source: 'mytiles',
            'source-layer': 'constituencies',
            layout: {
              'line-join': 'round',
              'line-cap': 'round',
            },
            paint: {
              'line-color': outlineColour,
              'line-width': 0.3,
              'line-opacity': 1,
            },
          },
          firstLabelLayerId,
        );
      }

      if (!map.getLayer('selected-outline')) {
        map.addLayer(
          {
            id: 'selected-outline',
            type: 'line',
            source: 'mytiles',
            'source-layer': 'constituencies',
            filter: selectedFilter,
            paint: {
              'line-color': '#f97316',
              'line-width': 3,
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
            if (layerSource === 'mytiles') return false;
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
            const layout = (layer as { layout?: Record<string, unknown> })
              .layout;
            return typeof layout?.['text-field'] !== 'undefined';
          })
          .map((layer) => layer.id) ?? [];

      textLabelLayerIds.forEach((layerId) => {
        map.setPaintProperty(layerId, 'text-color', '#FFFFFF');
        map.setPaintProperty(layerId, 'text-halo-color', '#000000');
        map.setPaintProperty(layerId, 'text-halo-width', 0);
        map.setPaintProperty(layerId, 'text-halo-blur', 0);
      });

      const baseTone = '#F9F9F9';
      map.getStyle().layers?.forEach((layer) => {
        if (customLayerIds.has(layer.id)) return;

        const layerSource = (layer as { source?: string }).source;
        if (layerSource === 'mytiles') return;

        if (layer.type === 'background') {
          map.setPaintProperty(layer.id, 'background-color', baseTone);
        }
        if (layer.type === 'fill') {
          map.setPaintProperty(layer.id, 'fill-color', baseTone);
        }
        if (layer.type === 'line') {
          map.setPaintProperty(layer.id, 'line-color', baseTone);
          map.setPaintProperty(layer.id, 'line-opacity', 0.2);
        }
      });
    };

    mapRef.current.on('style.load', addConstituencyLayers);

    const handleClick = (event: mapboxgl.MapMouseEvent) => {
      if (!onConstituencyClick) return;

      const map = mapRef.current;
      if (!map) return;

      const features = map.queryRenderedFeatures(event.point, {
        layers: ['default-fill', 'result-fill'],
      });
      const constituencyCode = features[0]?.properties?.PCON24CD;

      if (typeof constituencyCode === 'string' && constituencyCode.length > 0) {
        onConstituencyClick(constituencyCode);
      }
    };

    let hoveredConstituencyId: string | null = null;

    const updateTooltipPosition = () => {
      const position = tooltipPositionRef.current;
      if (position) {
        const { x, y } = position;
        tooltipPositionRef.current = null;
        setTooltip((previous) =>
          previous
            ? {
                ...previous,
                x,
                y,
              }
            : null,
        );
      }

      rafRef.current = null;
    };

    const handleMouseMove = (event: mapboxgl.MapMouseEvent) => {
      const map = mapRef.current;
      if (!map) return;

      const features = map.queryRenderedFeatures(event.point, {
        layers: ['default-fill', 'result-fill'],
      });

      if (features.length === 0) {
        if (hoveredConstituencyId !== null) {
          hoveredConstituencyId = null;
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          tooltipPositionRef.current = null;
          setTooltip(null);
        }
        return;
      }

      const feature = features[0];
      const constituencyCode = feature.properties?.PCON24CD;
      const constituencyName =
        feature.properties?.PCON24NM ||
        feature.properties?.PCON24CD ||
        'Unknown';
      const lat = feature.properties?.LAT
        ? parseFloat(feature.properties.LAT)
        : undefined;
      const long = feature.properties?.LONG
        ? parseFloat(feature.properties.LONG)
        : undefined;

      if (
        typeof constituencyCode === 'string' &&
        constituencyCode !== hoveredConstituencyId
      ) {
        hoveredConstituencyId = constituencyCode;
        if (rafRef.current) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
        tooltipPositionRef.current = null;
        setTooltip({
          x: event.point.x,
          y: event.point.y,
          name: constituencyName,
          code: constituencyCode,
          lat,
          long,
        });
        return;
      }

      if (typeof constituencyCode === 'string') {
        tooltipPositionRef.current = { x: event.point.x, y: event.point.y };
        if (!rafRef.current) {
          rafRef.current = requestAnimationFrame(updateTooltipPosition);
        }
      }
    };

    const handleMouseLeave = () => {
      hoveredConstituencyId = null;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tooltipPositionRef.current = null;
      setTooltip(null);
    };

    const handleMapMoveStart = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tooltipPositionRef.current = null;
      setTooltip(null);
    };

    const containerElement = mapContainerRef.current;
    const handleContainerMouseLeave = () => {
      hoveredConstituencyId = null;
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tooltipPositionRef.current = null;
      setTooltip(null);
    };

    mapRef.current.on('mousemove', handleMouseMove);
    mapRef.current.on('mouseleave', handleMouseLeave);
    mapRef.current.on('click', handleClick);
    mapRef.current.on('movestart', handleMapMoveStart);
    mapRef.current.on('zoomstart', handleMapMoveStart);
    containerElement?.addEventListener('mouseleave', handleContainerMouseLeave);

    mapRef.current.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
        showCompass: false,
        showZoom: true,
      }),
      'top-right',
    );

    return () => {
      window.removeEventListener('resize', sizeToViewport);
      containerElement?.removeEventListener(
        'mouseleave',
        handleContainerMouseLeave,
      );
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      setTooltip(null);
      mapRef.current?.off('click', handleClick);
      mapRef.current?.off('mousemove', handleMouseMove);
      mapRef.current?.off('mouseleave', handleMouseLeave);
      mapRef.current?.off('movestart', handleMapMoveStart);
      mapRef.current?.off('zoomstart', handleMapMoveStart);
      mapRef.current?.off('style.load', addConstituencyLayers);
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [height]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (previousCodesRef.current !== resultCodesKey) {
      hasFittedBoundsRef.current = false;
      previousCodesRef.current = resultCodesKey;
    }

    const updateResultFilters = () => {
      if (!map.getLayer('default-fill') || !map.getLayer('result-fill')) {
        return;
      }

      if (resultConstituencyCodes.length === 0) {
        map.setFilter('default-fill', undefined);
        map.setFilter('result-fill', ['literal', false]);
        shouldFitBoundsRef.current = false;
        hasFittedBoundsRef.current = false;
        return;
      }

      const resultFilter: mapboxgl.ExpressionSpecification = [
        'in',
        ['get', 'PCON24CD'],
        ['literal', resultConstituencyCodes],
      ];

      map.setFilter('default-fill', ['!', resultFilter]);
      map.setFilter('result-fill', resultFilter);
      if (!hasFittedBoundsRef.current) {
        shouldFitBoundsRef.current = true;
      }
    };

    if (map.isStyleLoaded()) {
      updateResultFilters();
      return;
    }

    map.once('styledata', updateResultFilters);
    return () => {
      map.off('styledata', updateResultFilters);
    };
  }, [resultCodesKey, resultConstituencyCodes]);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    const performFitBoundsWhenVisible = () => {
      if (
        !mapRef.current ||
        !shouldFitBoundsRef.current ||
        hasFittedBoundsRef.current ||
        resultConstituencyCodes.length === 0
      ) {
        return;
      }

      const map = mapRef.current;

      const tryFitBounds = () => {
        if (!map.loaded() || !map.getSource('mytiles')) {
          map.once('styledata', tryFitBounds);
          return;
        }

        setTimeout(() => {
          const features = map.querySourceFeatures('mytiles', {
            sourceLayer: 'constituencies',
            filter: [
              'in',
              ['get', 'PCON24CD'],
              ['literal', resultConstituencyCodes],
            ],
          });

          if (features.length === 0) return;

          let minLng = Infinity;
          let maxLng = -Infinity;
          let minLat = Infinity;
          let maxLat = -Infinity;

          features.forEach((feature) => {
            const lat = feature.properties?.LAT
              ? parseFloat(feature.properties.LAT)
              : null;
            const lng = feature.properties?.LONG
              ? parseFloat(feature.properties.LONG)
              : null;

            if (
              lat !== null &&
              lng !== null &&
              !Number.isNaN(lat) &&
              !Number.isNaN(lng)
            ) {
              minLng = Math.min(minLng, lng);
              maxLng = Math.max(maxLng, lng);
              minLat = Math.min(minLat, lat);
              maxLat = Math.max(maxLat, lat);
            }
          });

          if (
            minLng === Infinity ||
            maxLng === -Infinity ||
            minLat === Infinity ||
            maxLat === -Infinity
          ) {
            return;
          }

          const minPadding = 0.01;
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

          map.fitBounds(
            [
              [minLng, minLat],
              [maxLng, maxLat],
            ],
            {
              padding: { top: 50, bottom: 50, left: 50, right: 50 },
              duration: 1000,
              maxZoom: 12,
            },
          );

          hasFittedBoundsRef.current = true;
          shouldFitBoundsRef.current = false;
        }, 100);
      };

      tryFitBounds();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (
            entry.isIntersecting &&
            shouldFitBoundsRef.current &&
            !hasFittedBoundsRef.current
          ) {
            performFitBoundsWhenVisible();
          }
        });
      },
      {
        threshold: 0.7,
      },
    );

    observer.observe(mapContainerRef.current);
    intersectionObserverRef.current = observer;

    const rect = mapContainerRef.current.getBoundingClientRect();
    const isVisible =
      rect.top < window.innerHeight &&
      rect.bottom > 0 &&
      rect.left < window.innerWidth &&
      rect.right > 0;

    if (
      isVisible &&
      shouldFitBoundsRef.current &&
      !hasFittedBoundsRef.current
    ) {
      performFitBoundsWhenVisible();
    }

    return () => {
      intersectionObserverRef.current?.disconnect();
      intersectionObserverRef.current = null;
    };
  }, [resultCodesKey, resultConstituencyCodes]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateSelectedFilter = () => {
      if (!map.getLayer('selected-outline')) return;

      if (!selectedConstituencyCode) {
        map.setFilter('selected-outline', ['literal', false]);
        return;
      }

      map.setFilter('selected-outline', [
        '==',
        ['get', 'PCON24CD'],
        selectedConstituencyCode,
      ]);
    };

    if (map.isStyleLoaded()) {
      updateSelectedFilter();
      return;
    }

    map.once('styledata', updateSelectedFilter);
    return () => {
      map.off('styledata', updateSelectedFilter);
    };
  }, [selectedConstituencyCode]);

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
