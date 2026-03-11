'use client';

import { useEffect, useRef, useState, useMemo } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { logger } from '@/lib/logger';

interface MapProps {
  selectedConstituencyCode?: string;
  resultConstituencyCodes?: string[];
  height?: string;
  className?: string;
  onConstituencyClick?: (constituencyCode: string) => void;
}

export default function Map({
  resultConstituencyCodes = [],
  height,
  className = '',
  onConstituencyClick,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const tooltipPositionRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasFittedBoundsRef = useRef<boolean>(false);
  const previousCodesRef = useRef<string>('');
  const shouldFitBoundsRef = useRef<boolean>(false);
  const intersectionObserverRef = useRef<IntersectionObserver | null>(null);
  const [tooltip, setTooltip] = useState<{
    show: boolean;
    x: number;
    y: number;
    name: string;
    code: string;
    lat?: number;
    long?: number;
  } | null>(null);

  // Memoize resultConstituencyCodes to prevent unnecessary re-renders
  const memoizedResultCodes = useMemo(() => {
    return resultConstituencyCodes;
  }, [JSON.stringify([...resultConstituencyCodes].sort())]);

  useEffect(() => {
    // Prevent re-initialization if map already exists
    if (mapRef.current || !mapContainerRef.current) return;

    const sizeToViewport = () => {
      if (!mapContainerRef.current) return;
      if (height) {
        mapContainerRef.current.style.height = height;
      } else {
        const headerEl = document.querySelector('.nav') as HTMLElement | null;
        const footerEl = document.querySelector(
          '.footer',
        ) as HTMLElement | null;
        const headerH = headerEl?.offsetHeight ?? 100;
        const footerH = footerEl?.offsetHeight ?? 0;
        mapContainerRef.current.style.height = `calc(100vh - ${headerH}px - ${footerH}px)`;
      }
    };
    sizeToViewport();
    window.addEventListener('resize', sizeToViewport);

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || '';
    if (!mapboxgl.accessToken) {
      window.removeEventListener('resize', sizeToViewport);
      return;
    }

    const tileServerUrl = process.env.NEXT_PUBLIC_TILESERVER_URL;
    const tileUrl = `${tileServerUrl}/data/constituencies/{z}/{x}/{y}.pbf`;
    const ukBounds: mapboxgl.LngLatBoundsLike = [
      [-11.5, 49.5], // Southwest UK
      [2.5, 60.9], // Northeast UK
    ];

    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/light-v11',
      center: [-3, 55.5],
      zoom: 5.1,
      minZoom: 4.8,
      maxBounds: ukBounds,
    });

    const map = mapRef.current;

    map.on('load', () => {
      const defaultFill = getComputedStyle(document.documentElement)
        .getPropertyValue('--brand-300')
        .trim();
      const resultFill = getComputedStyle(document.documentElement)
        .getPropertyValue('--brand-500')
        .trim();
      const outlineColour = getComputedStyle(document.documentElement)
        .getPropertyValue('--brand-100')
        .trim();

      const defaultFilter =
        memoizedResultCodes.length > 0
          ? ['!', ['in', ['get', 'PCON24CD'], ['literal', memoizedResultCodes]]]
          : undefined;
      const resultFilter: mapboxgl.ExpressionSpecification =
        memoizedResultCodes.length > 0
          ? ['in', ['get', 'PCON24CD'], ['literal', memoizedResultCodes]]
          : ['literal', false];
      const customLayerIds = new Set([
        'default-fill',
        'result-fill',
        'default-outline',
      ]);

      // Keep place-name labels above custom constituency layers.
      const firstLabelLayerId = map.getStyle().layers?.find((layer) => {
        if (layer.type !== 'symbol') return false;
        const layout = (layer as { layout?: Record<string, unknown> }).layout;
        return typeof layout?.['text-field'] !== 'undefined';
      })?.id;

      map.addSource('mytiles', {
        type: 'vector',
        tiles: [tileUrl],
        minzoom: 0,
        maxzoom: 14,
      });

      map.addLayer(
        {
          id: 'default-fill',
          type: 'fill',
          source: 'mytiles',
          'source-layer': 'constituencies',
          filter: defaultFilter,
          paint: {
            'fill-opacity': 1.0,
            'fill-color': defaultFill,
          },
        },
        firstLabelLayerId,
      );

      map.addLayer(
        {
          id: 'result-fill',
          type: 'fill',
          source: 'mytiles',
          'source-layer': 'constituencies',
          filter: resultFilter,
          paint: {
            'fill-opacity': 1.0,
            'fill-color': resultFill,
          },
        },
        firstLabelLayerId,
      );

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
            'line-opacity': 1.0,
          },
        },
        firstLabelLayerId,
      );

      // Keep basemap detail lines above constituency fills/outlines.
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

      // Global label styling for readability on highlighted areas.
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

      // Normalize basemap tone (sea/background) to a light neutral.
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
    });

    mapRef.current.addControl(
      new mapboxgl.NavigationControl({
        visualizePitch: true,
        showCompass: false,
        showZoom: true,
      }),
      'top-right',
    );

    // Add hover tooltip
    let hoveredConstituencyId: string | null = null;

    const updateTooltipPosition = () => {
      const position = tooltipPositionRef.current;
      if (position) {
        // Capture values before clearing the ref
        const { x, y } = position;
        tooltipPositionRef.current = null;
        setTooltip((prev) =>
          prev
            ? {
                ...prev,
                x,
                y,
              }
            : null,
        );
      }
      rafRef.current = null;
    };

    const handleMouseMove = (e: mapboxgl.MapMouseEvent) => {
      if (!map) return;

      const features = map.queryRenderedFeatures(e.point, {
        layers: ['default-fill', 'result-fill'],
      });

      if (features.length > 0) {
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

        if (constituencyCode && constituencyCode !== hoveredConstituencyId) {
          hoveredConstituencyId = constituencyCode;
          // Cancel any pending position update
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          tooltipPositionRef.current = null;
          // Update tooltip with new constituency
          setTooltip({
            show: true,
            x: e.point.x,
            y: e.point.y,
            name: constituencyName,
            code: constituencyCode,
            lat,
            long,
          });
        } else if (constituencyCode) {
          // Store position for batched update
          tooltipPositionRef.current = { x: e.point.x, y: e.point.y };
          // Schedule position update via requestAnimationFrame
          if (!rafRef.current) {
            rafRef.current = requestAnimationFrame(updateTooltipPosition);
          }
        }
      } else {
        if (hoveredConstituencyId !== null) {
          hoveredConstituencyId = null;
          // Cancel any pending position update
          if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
          }
          tooltipPositionRef.current = null;
          setTooltip(null);
        }
      }
    };

    const handleMouseLeave = () => {
      if (!map) return;
      hoveredConstituencyId = null;
      setTooltip(null);
    };

    const handleClick = (e: mapboxgl.MapMouseEvent) => {
      if (!map || !onConstituencyClick) return;

      const features = map.queryRenderedFeatures(e.point, {
        layers: ['default-fill', 'result-fill'],
      });

      if (features.length > 0) {
        const feature = features[0];
        const constituencyCode = feature.properties?.PCON24CD;
        if (constituencyCode) {
          onConstituencyClick(constituencyCode);
        }
      }
    };

    map.on('mousemove', handleMouseMove);
    map.on('mouseleave', handleMouseLeave);
    map.on('click', handleClick);

    const containerEl = mapContainerRef.current;
    const onContainerMouseLeave = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tooltipPositionRef.current = null;
      setTooltip(null);
    };
    containerEl?.addEventListener('mouseleave', onContainerMouseLeave);

    // Hide tooltip during map movement to prevent flickering
    const handleMapMoveStart = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tooltipPositionRef.current = null;
      setTooltip(null);
    };

    map.on('movestart', handleMapMoveStart);
    map.on('zoomstart', handleMapMoveStart);

    return () => {
      containerEl?.removeEventListener('mouseleave', onContainerMouseLeave);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.off('mousemove', handleMouseMove);
        mapRef.current.off('mouseleave', handleMouseLeave);
        mapRef.current.off('click', handleClick);
        mapRef.current.off('movestart', handleMapMoveStart);
        mapRef.current.off('zoomstart', handleMapMoveStart);
        mapRef.current.remove();
        mapRef.current = null;
      }
      window.removeEventListener('resize', sizeToViewport);
    };
  }, [height]); // Only re-initialize if height changes, filters are handled separately

  // Update layers when resultConstituencyCodes changes
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    // Wait for map to be loaded
    if (!map.isStyleLoaded()) {
      map.once('styledata', () => {
        updateMapFilters();
      });
      return;
    }

    // Reset fit bounds flag when result codes change
    const currentCodesKey = JSON.stringify([...memoizedResultCodes].sort());
    if (previousCodesRef.current !== currentCodesKey) {
      hasFittedBoundsRef.current = false;
      previousCodesRef.current = currentCodesKey;
    }

    updateMapFilters();

    function updateMapFilters() {
      if (map.getLayer('result-fill') && map.getLayer('default-fill')) {
        if (memoizedResultCodes.length > 0) {
          const resultFilter = [
            'in',
            ['get', 'PCON24CD'],
            ['literal', memoizedResultCodes],
          ];
          // Set result layer filter
          map.setFilter('result-fill', resultFilter);
          // Exclude result constituencies from default layer
          map.setFilter('default-fill', ['!', resultFilter]);

          // Mark that we should fit bounds when map becomes visible
          if (!hasFittedBoundsRef.current) {
            shouldFitBoundsRef.current = true;
          }
        } else {
          // Hide result layers
          map.setFilter('result-fill', ['literal', false]);
          // Show all in default layer
          map.setFilter('default-fill', undefined);
          hasFittedBoundsRef.current = false;
        }
      }
    }
  }, [memoizedResultCodes]);

  // Set up Intersection Observer to detect when map scrolls into view
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const performFitBoundsWhenVisible = () => {
      if (
        !mapRef.current ||
        !shouldFitBoundsRef.current ||
        hasFittedBoundsRef.current
      )
        return;
      if (memoizedResultCodes.length === 0) return;

      const map = mapRef.current;

      const tryFitBounds = () => {
        if (!map.loaded()) {
          map.once('load', tryFitBounds);
          return;
        }

        setTimeout(() => {
          try {
            const features = map.querySourceFeatures('mytiles', {
              sourceLayer: 'constituencies',
              filter: [
                'in',
                ['get', 'PCON24CD'],
                ['literal', memoizedResultCodes],
              ],
            });

            if (features.length > 0) {
              // Calculate and fit bounds
              let minLng = Infinity;
              let maxLng = -Infinity;
              let minLat = Infinity;
              let maxLat = -Infinity;

              features.forEach((feature: any) => {
                const lat = feature.properties?.LAT
                  ? parseFloat(feature.properties.LAT)
                  : null;
                const lng = feature.properties?.LONG
                  ? parseFloat(feature.properties.LONG)
                  : null;

                if (
                  lat !== null &&
                  lng !== null &&
                  !isNaN(lat) &&
                  !isNaN(lng)
                ) {
                  minLng = Math.min(minLng, lng);
                  maxLng = Math.max(maxLng, lng);
                  minLat = Math.min(minLat, lat);
                  maxLat = Math.max(maxLat, lat);
                }
              });

              if (
                minLng !== Infinity &&
                maxLng !== -Infinity &&
                minLat !== Infinity &&
                maxLat !== -Infinity
              ) {
                const lngRange = maxLng - minLng;
                const latRange = maxLat - minLat;

                const minPadding = 0.01;
                if (lngRange < minPadding) {
                  const centerLng = (minLng + maxLng) / 2;
                  minLng = centerLng - minPadding / 2;
                  maxLng = centerLng + minPadding / 2;
                }
                if (latRange < minPadding) {
                  const centerLat = (minLat + maxLat) / 2;
                  minLat = centerLat - minPadding / 2;
                  maxLat = centerLat + minPadding / 2;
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
              }
            }
          } catch (error) {
            logger.warn('Error fitting map bounds', error);
          }
        }, 100);
      };

      tryFitBounds();
    };

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          // When map becomes visible and we should fit bounds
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
        threshold: 0.7, // Trigger when at least 70% of the map is visible
      },
    );

    observer.observe(mapContainerRef.current);
    intersectionObserverRef.current = observer;

    // Also check immediately in case map is already visible (large screens)
    if (mapContainerRef.current) {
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
    }

    return () => {
      if (intersectionObserverRef.current) {
        intersectionObserverRef.current.disconnect();
        intersectionObserverRef.current = null;
      }
    };
  }, [memoizedResultCodes]);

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
