"use client";

import { useEffect, useRef } from "react";
import mapboxgl from "mapbox-gl";
import "mapbox-gl/dist/mapbox-gl.css";

export default function MapPage() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const popupRef = useRef<mapboxgl.Popup | null>(null);
  const LONDON_CONSTITUENCIES = [
    "E14001221", "E14001225", "E14001290", "E14001276", "E14001208", "E14001209", "E14001207",
    "E14001188", "E14001527", "E14001186", "E14001175", "E14001205", "E14001333", "E14001559",
    "E14001085", "E14001332", "E14001421", "E14001331", "E14001257", "E14001223", "E14001229",
    "E14001089", "E14001167", "E14001563", "E14001334", "E14001300", "E14001301", "E14001073",
    "E14001576", "E14001213", "E14001525", "E14001430", "E14001086", "E14001271", "E14001236",
    "E14001556", "E14001264", "E14001124", "E14001310", "E14001414", "E14001083", "E14001435",
    "E14001122", "E14001123", "E14001503", "E14001238", "E14001279", "E14001169", "E14001293",
    "E14001553", "E14001259", "E14001434", "E14001081", "E14001550", "E14001153", "E14001534",
    "E14001187", "E14001305", "E14001306", "E14001260", "E14001270", "E14001160", "E14001417",
    "E14001137", "E14001189", "E14001292", "E14001448", "E14001371", "E14001312", "E14001586",
    "E14001445", "E14001558", "E14001454", "E14001172", "E14001265",
  ];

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
              "fill-opacity": [
                "case",
                [
                  "in",
                  [
                    "coalesce",
                    ["get", "code"],
                    ["get", "gss_code"],
                    ["get", "PCON24CD"],
                    ["get", "pcon24cd"],
                    ["get", "GSS_CODE"],
                    ["id"],
                  ],
                  ["literal", LONDON_CONSTITUENCIES],
                ],
                0.6,
                0.1,
              ],
              "fill-color": [
                "case",
                [
                  "in",
                  [
                    "coalesce",
                    ["get", "code"],
                    ["get", "gss_code"],
                    ["get", "PCON24CD"],
                    ["get", "pcon24cd"],
                    ["get", "GSS_CODE"],
                    ["id"],
                  ],
                  ["literal", LONDON_CONSTITUENCIES],
                ],
                "rgba(36, 168, 144, 1)",
                "#c9c9c9",
              ],
            },
          },
          {
            id: "my-outline",
            type: "line",
            source: "mytiles",
            "source-layer": "constituencies",
            paint: {
              "line-color": [
                "case",
                [
                  "in",
                  [
                    "coalesce",
                    ["get", "code"],
                    ["get", "gss_code"],
                    ["get", "PCON24CD"],
                    ["get", "pcon24cd"],
                    ["get", "GSS_CODE"],
                    ["id"],
                  ],
                  ["literal", LONDON_CONSTITUENCIES],
                ],
                "#1e3a8a",
                "#bdbdbd",
              ],
              "line-width": 0.8,
              "line-opacity": [
                "case",
                [
                  "in",
                  [
                    "coalesce",
                    ["get", "code"],
                    ["get", "gss_code"],
                    ["get", "PCON24CD"],
                    ["get", "pcon24cd"],
                    ["get", "GSS_CODE"],
                    ["id"],
                  ],
                  ["literal", LONDON_CONSTITUENCIES],
                ],
                0.9,
                0.4,
              ],
            },
          },
        ],
      },
      center: [0.1276, 51.5072],
      zoom: 9,
    });

    // Basic controls
    mapRef.current.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), "top-right");

    // Interactivity: hover tooltip and click handling
    mapRef.current.on("load", () => {
      if (!mapRef.current) return;

      // Prepare popup instance
      popupRef.current = new mapboxgl.Popup({ closeButton: false, closeOnClick: false });

      const escapeHtml = (value: unknown) =>
        String(value)
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/\"/g, "&quot;")
          .replace(/'/g, "&#039;");

      // Pointer cursor when hovering the fill layer
      mapRef.current.on("mouseenter", "my-fill", () => {
        if (!mapRef.current) return;
        mapRef.current.getCanvas().style.cursor = "pointer";
      });

      mapRef.current.on("mousemove", "my-fill", (e) => {
        if (!mapRef.current) return;
        const feature = e.features && e.features[0];
        if (!feature) return;
        const name =
          (feature.properties &&
            (feature.properties.name ||
              feature.properties.Name ||
              feature.properties.constituency ||
              feature.properties.NAMELSAD)) ||
          "Area";

        const props = (feature.properties || {}) as Record<string, unknown>;
        const entries = Object.entries(props)
          .filter(([k]) => k !== "geometry")
          .slice(0, 8);

        const detailsHtml = `
          <div style="font-size:12px; line-height:1.35; max-width:260px;">
            <div style="font-weight:600; margin-bottom:4px;">${escapeHtml(name)}</div>
            <div>
              ${entries
                .map(
                  ([k, v]) => `
                    <div style=\"display:flex; gap:6px;\">
                      <div style=\"min-width:108px; color:#555;\">${escapeHtml(k)}</div>
                      <div style=\"flex:1; color:#111;\">${escapeHtml(v)}</div>
                    </div>`
                )
                .join("")}
            </div>
          </div>`;

        popupRef.current!.setLngLat(e.lngLat).setHTML(detailsHtml).addTo(mapRef.current);
      });

      mapRef.current.on("mouseleave", "my-fill", () => {
        if (!mapRef.current) return;
        mapRef.current.getCanvas().style.cursor = "";
        if (popupRef.current) {
          popupRef.current.remove();
        }
      });

      mapRef.current.on("click", "my-fill", (e) => {
        if (!mapRef.current) return;
        const feature = e.features && e.features[0];
        const name = feature?.properties?.name || "Area";
        // Surface selection in console and gently zoom in
        // eslint-disable-next-line no-console
        console.log("Clicked constituency:", name, feature?.properties || {});
        const currentZoom = mapRef.current.getZoom();
        const targetZoom = Math.max(currentZoom, 7.5);
        mapRef.current.easeTo({ center: e.lngLat, zoom: targetZoom, duration: 600 });
      });
    });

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
