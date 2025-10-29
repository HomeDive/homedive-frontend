"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

export default function MapPage() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);

  useEffect(() => {
    if (!mapContainerRef.current) return;

    // Dynamically size the map so the footer remains visible
    const sizeToViewport = () => {
      const headerEl = document.querySelector(".nav") as HTMLElement | null;
      const footerEl = document.querySelector(".footer") as HTMLElement | null;
      const headerH = headerEl?.offsetHeight ?? 100; // header is fixed at 100px in CSS
      const footerH = footerEl?.offsetHeight ?? 0;
      mapContainerRef.current!.style.height = `calc(100vh - ${headerH}px - ${footerH}px)`;
    };
    sizeToViewport();
    window.addEventListener("resize", sizeToViewport);

    // Set Mapbox token from env
    mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || "";
    if (!mapboxgl.accessToken) {
      console.error("Missing NEXT_PUBLIC_MAPBOX_TOKEN. Set it in .env.local.");
      window.removeEventListener("resize", sizeToViewport);
      return;
    }

    // Initialise Mapbox GL map using a custom vector tile source
    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: {
        version: 8,
        sources: {
          mytiles: {
            type: "vector",
            tiles: [
              "http://localhost:8080/data/constituencies/{z}/{x}/{y}.pbf",
            ],
            minzoom: 0,
            maxzoom: 14,
          },
        },
        layers: [
          {
            id: "background",
            type: "background",
            paint: {
              "background-color": "rgba(255, 255, 255, 1)",
            },
          },
          {
            id: "my-fill",
            type: "fill",
            source: "mytiles",
            "source-layer": "constituencies",
            paint: {
              "fill-opacity": 0.6,
              "fill-color": "rgba(36, 168, 144, 1)",
            },
          },
        ],
      },
      center: [-3.432277, 54.633221],
      zoom: 5,
    });

    // Basic controls
    mapRef.current.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");

    // Surface errors to console
    mapRef.current.on("error", (e) => {
      console.error("Map error:", e && (e.error || e));
    });

    // Cleanup
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      window.removeEventListener("resize", sizeToViewport);
    };
  }, []);

  return (
    <div className="page-wrapper">
      <section className="section" style={{ paddingTop: 0, paddingBottom: 0 }}>
        <div ref={mapContainerRef} id="map" style={{ width: "100%" }} />
      </section>
    </div>
  );
}
