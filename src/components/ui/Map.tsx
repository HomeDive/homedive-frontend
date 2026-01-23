"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";


interface MapProps {
  selectedConstituencyCode?: string;
  resultConstituencyCodes?: string[];
  height?: string;
  className?: string;
}

export default function Map({
  selectedConstituencyCode,
  resultConstituencyCodes = [],
  height,
  className = "",
}: MapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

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

    const brand500Color = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-500")
      .trim();
    
    const brand200Color = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-200")
      .trim();
    
    const brandOutlineColor = getComputedStyle(document.documentElement)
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
            filter: resultConstituencyCodes.length > 0
              ? ["!", ["in", ["get", "PCON24CD"], ["literal", resultConstituencyCodes]]]
              : undefined,
            paint: {
              "fill-opacity": 1,
              "fill-color": brand500Color,
            },
          },
          // Result constituencies fill (brand-200)
          {
            id: "result-fill",
            type: "fill",
            source: "mytiles",
            "source-layer": "constituencies",
            filter: resultConstituencyCodes.length > 0
              ? ["in", ["get", "PCON24CD"], ["literal", resultConstituencyCodes]]
              : ["literal", false],
            paint: {
              "fill-opacity": 1,
              "fill-color": brand200Color,
            },
          },
          // Default outlines (exclude result constituencies)
          {
            id: "default-outline",
            type: "line",
            source: "mytiles",
            "source-layer": "constituencies",
            filter: resultConstituencyCodes.length > 0
              ? ["!", ["in", ["get", "PCON24CD"], ["literal", resultConstituencyCodes]]]
              : undefined,
            paint: {
              "line-color": brandOutlineColor,
              "line-width": 0.2,
              "line-opacity": 1.0,
            },
          },
          // Result outlines
          {
            id: "result-outline",
            type: "line",
            source: "mytiles",
            "source-layer": "constituencies",
            filter: resultConstituencyCodes.length > 0
              ? ["in", ["get", "PCON24CD"], ["literal", resultConstituencyCodes]]
              : ["literal", false],
            paint: {
              "line-color": brandOutlineColor,
              "line-width": 0.2,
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

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      window.removeEventListener("resize", sizeToViewport);
    };
  }, [height, resultConstituencyCodes]);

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
        if (resultConstituencyCodes.length > 0) {
          const resultFilter = [
            "in",
            ["get", "PCON24CD"],
            ["literal", resultConstituencyCodes],
          ];
          // Set result layer filter
          map.setFilter("result-fill", resultFilter);
          map.setFilter("result-outline", resultFilter);
          // Exclude result constituencies from default layer
          map.setFilter("default-fill", ["!", resultFilter]);
          map.setFilter("default-outline", ["!", resultFilter]);
        } else {
          // Hide result layers
          map.setFilter("result-fill", ["literal", false]);
          map.setFilter("result-outline", ["literal", false]);
          // Show all in default layer
          map.setFilter("default-fill", undefined);
          map.setFilter("default-outline", undefined);
        }
      }
    }
  }, [resultConstituencyCodes]);

  return <div ref={mapContainerRef} className={className} style={{ width: "100%", height: "100%" }} />;
}
