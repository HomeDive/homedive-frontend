"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";


interface MapProps {
  selectedConstituencyCode?: string;
  height?: string;
  className?: string;
}

export default function Map({
  selectedConstituencyCode,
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

    const brandColor = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-500")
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
          {
            id: "my-fill",
            type: "fill",
            source: "mytiles",
            "source-layer": "constituencies",
            paint: {
              "fill-opacity": 1,
              "fill-color": brandColor,
            },
          },
          {
            id: "my-outline",
            type: "line",
            source: "mytiles",
            "source-layer": "constituencies",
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
  }, [height]);

  return <div ref={mapContainerRef} className={className} style={{ width: "100%", height: "100%" }} />;
}
