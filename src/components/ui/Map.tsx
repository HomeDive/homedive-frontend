"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";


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
  className = "",
  onConstituencyClick,
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const tooltipPositionRef = useRef<{ x: number; y: number } | null>(null);
  const rafRef = useRef<number | null>(null);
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
        const headerEl = document.querySelector(".nav") as HTMLElement | null;
        const footerEl = document.querySelector(".footer") as HTMLElement | null;
        const headerH = headerEl?.offsetHeight ?? 100;
        const footerH = footerEl?.offsetHeight ?? 0;
        mapContainerRef.current.style.height = `calc(100vh - ${headerH}px - ${footerH}px)`;
      }
    };
    sizeToViewport();
    window.addEventListener("resize", sizeToViewport);

    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
    if (!mapboxgl.accessToken) {
      window.removeEventListener("resize", sizeToViewport);
      return;
    }

    const tileServerUrl = process.env.NEXT_PUBLIC_TILESERVER_URL;
    const tileUrl = `${tileServerUrl}/data/constituencies/{z}/{x}/{y}.pbf`;

    const defaultFill = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-200")
      .trim();
    
    const resultFill = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-500")
      .trim();
    
    const outlineColour = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-100")
      .trim();
    
    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          mytiles: {
            type: "vector",
            tiles: [tileUrl],
            minzoom: 0,
            maxzoom: 14,
          },
        },
        layers: [
          {
            id: "background",
            type: "background",
            paint: {
              "background-color": "#f9f9f9",
            },
          },
          // Default constituencies fill (exclude result constituencies)
          {
            id: "default-fill",
            type: "fill",
            source: "mytiles",
            "source-layer": "constituencies",
            filter: memoizedResultCodes.length > 0
              ? ["!", ["in", ["get", "PCON24CD"], ["literal", memoizedResultCodes]]]
              : undefined,
            paint: {
              "fill-opacity": 1,
              "fill-color": defaultFill,
            },
          },
          // Result constituencies fill (brand-200)
          {
            id: "result-fill",
            type: "fill",
            source: "mytiles",
            "source-layer": "constituencies",
            filter: memoizedResultCodes.length > 0
              ? ["in", ["get", "PCON24CD"], ["literal", memoizedResultCodes]]
              : ["literal", false],
            paint: {
              "fill-opacity": 1,
              "fill-color": resultFill,
            },
          },
          // Outlines for all constituencies
          {
            id: "default-outline",
            type: "line",
            source: "mytiles",
            "source-layer": "constituencies",
            layout: {
              "line-join": "round",
              "line-cap": "round",
            },
            paint: {
              "line-color": outlineColour,
              "line-width": 0.5,
              "line-opacity": 1.0,
            },
          },
        ],
      },
      center: [-3, 55.5],
      zoom: 5.1,
    });

    mapRef.current.addControl(new mapboxgl.NavigationControl({ 
      visualizePitch: true,
      showCompass: false,
      showZoom: true 
    }), "top-right");

    // Add hover tooltip
    const map = mapRef.current;
    let hoveredConstituencyId: string | null = null;

    const updateTooltipPosition = () => {
      const position = tooltipPositionRef.current;
      if (position) {
        // Capture values before clearing the ref
        const { x, y } = position;
        tooltipPositionRef.current = null;
        setTooltip((prev) => prev ? {
          ...prev,
          x,
          y,
        } : null);
      }
      rafRef.current = null;
    };

    const handleMouseMove = (e: mapboxgl.MapMouseEvent) => {
      if (!map) return;

      const features = map.queryRenderedFeatures(e.point, {
        layers: ["default-fill", "result-fill"],
      });

      if (features.length > 0) {
        const feature = features[0];
        const constituencyCode = feature.properties?.PCON24CD;
        const constituencyName = feature.properties?.PCON24NM || 
                                feature.properties?.PCON24CD ||
                                "Unknown";
        const lat = feature.properties?.LAT ? parseFloat(feature.properties.LAT) : undefined;
        const long = feature.properties?.LONG ? parseFloat(feature.properties.LONG) : undefined;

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
        layers: ["default-fill", "result-fill"],
      });

      if (features.length > 0) {
        const feature = features[0];
        const constituencyCode = feature.properties?.PCON24CD;
        if (constituencyCode) {
          onConstituencyClick(constituencyCode);
        }
      }
    };

    map.on("mousemove", handleMouseMove);
    map.on("mouseleave", handleMouseLeave);
    map.on("click", handleClick);
    
    // Hide tooltip during map movement to prevent flickering
    const handleMapMoveStart = () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tooltipPositionRef.current = null;
      setTooltip(null);
    };
    
    map.on("movestart", handleMapMoveStart);
    map.on("zoomstart", handleMapMoveStart);

    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (mapRef.current) {
        mapRef.current.off("mousemove", handleMouseMove);
        mapRef.current.off("mouseleave", handleMouseLeave);
        mapRef.current.off("click", handleClick);
        mapRef.current.off("movestart", handleMapMoveStart);
        mapRef.current.off("zoomstart", handleMapMoveStart);
        mapRef.current.remove();
        mapRef.current = null;
      }
      window.removeEventListener("resize", sizeToViewport);
    };
  }, [height]); // Only re-initialize if height changes, filters are handled separately

  // Update layers when resultConstituencyCodes changes
  useEffect(() => {
    if (!mapRef.current) return;

    const map = mapRef.current;

    // Wait for map to be loaded
    if (!map.isStyleLoaded()) {
      map.once("styledata", () => {
        updateMapFilters();
      });
      return;
    }

    updateMapFilters();

    function updateMapFilters() {
      if (map.getLayer("result-fill") && map.getLayer("default-fill")) {
        if (memoizedResultCodes.length > 0) {
          const resultFilter = [
            "in",
            ["get", "PCON24CD"],
            ["literal", memoizedResultCodes],
          ];
          // Set result layer filter
          map.setFilter("result-fill", resultFilter);
          // Exclude result constituencies from default layer
          map.setFilter("default-fill", ["!", resultFilter]);
        } else {
          // Hide result layers
          map.setFilter("result-fill", ["literal", false]);
          // Show all in default layer
          map.setFilter("default-fill", undefined);
        }
      }
    }
  }, [memoizedResultCodes]);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={mapContainerRef} className={className} style={{ width: "100%", height: "100%" }} />
      {tooltip && (
        <div
          style={{
            position: "absolute",
            left: `${tooltip.x + 5}px`,
            top: `${tooltip.y - 5}px`,
            transform: "translateY(-100%)",
            backgroundColor: "var(--neutral-0)",
            border: "1px solid var(--neutral-100)",
            borderRadius: "8px",
            padding: "12px 16px",
            pointerEvents: "none",
            zIndex: 1000,
            boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
            minWidth: "220px",
          }}
        >
          <div className="label-medium neutral-950" style={{ marginBottom: "8px" }}>
            {tooltip.name}
          </div>
          <div className="body-small neutral-600" style={{ marginBottom: "6px" }}>
            Code: {tooltip.code}
          </div>
          {tooltip.lat !== undefined && tooltip.long !== undefined && (
            <div className="body-small neutral-600" style={{ marginBottom: "4px" }}>
              Lat: {tooltip.lat.toFixed(4)}, Lon: {tooltip.long.toFixed(4)}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
