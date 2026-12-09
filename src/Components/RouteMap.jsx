import { useEffect, useMemo, useRef, useState } from "react";

let googleMapsPromise;

const loadGoogleMaps = (apiKey) => {
  if (window.google?.maps) return Promise.resolve(window.google.maps);
  if (googleMapsPromise) return googleMapsPromise;

  googleMapsPromise = new Promise((resolve, reject) => {
    const callbackName = "__evijayGoogleMapsReady";
    window[callbackName] = () => {
      delete window[callbackName];
      resolve(window.google.maps);
    };
    const script = document.createElement("script");
    script.id = "google-maps-api";
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&callback=${callbackName}`;
    script.async = true;
    script.onerror = () => {
      delete window[callbackName];
      googleMapsPromise = null;
      reject(new Error("Google Maps could not be loaded. Check the API key and Maps JavaScript API settings."));
    };
    document.head.appendChild(script);
  });
  return googleMapsPromise;
};

function RouteMap({ routePoints }) {
  const mapElement = useRef(null);
  const [mapError, setMapError] = useState("");
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const points = useMemo(
    () =>
      routePoints
        .map((point) => ({ lat: Number(point.latitude), lng: Number(point.longitude) }))
        .filter((point) => Number.isFinite(point.lat) && Number.isFinite(point.lng)),
    [routePoints]
  );

  useEffect(() => {
    if (!apiKey || !mapElement.current || points.length === 0) return undefined;
    let active = true;
    let map;
    let polyline;
    let markers = [];

    loadGoogleMaps(apiKey)
      .then((maps) => {
        if (!active || !mapElement.current) return;
        const bounds = new maps.LatLngBounds();
        points.forEach((point) => bounds.extend(point));
        map = new maps.Map(mapElement.current, {
          center: points[points.length - 1],
          zoom: 13,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
        polyline = new maps.Polyline({
          path: points,
          geodesic: true,
          strokeColor: "#3478df",
          strokeOpacity: 0.9,
          strokeWeight: 4,
          map,
        });
        markers = [
          new maps.Marker({ position: points[0], map, label: "S", title: "Route start" }),
          new maps.Marker({ position: points[points.length - 1], map, label: "E", title: "Latest location" }),
        ];
        if (points.length > 1) map.fitBounds(bounds);
      })
      .catch((error) => {
        if (active) setMapError(error.message);
      });

    return () => {
      active = false;
      polyline?.setMap(null);
      markers.forEach((marker) => marker.setMap(null));
    };
  }, [apiKey, points]);

  if (points.length === 0) {
    return <p>No GPS route points are available for this campaign.</p>;
  }

  if (apiKey) {
    return (
      <div>
        <div ref={mapElement} style={{ width: "100%", height: 320, borderRadius: 10 }} />
        {mapError && <p role="alert" style={{ color: "#b42318" }}>{mapError}</p>}
      </div>
    );
  }

  const longitudes = points.map((point) => point.lng);
  const latitudes = points.map((point) => point.lat);
  const minLat = Math.min(...latitudes);
  const maxLat = Math.max(...latitudes);
  const minLng = Math.min(...longitudes);
  const maxLng = Math.max(...longitudes);
  const previewPoints = points.map((point) => {
    const x = 20 + ((point.lng - minLng) / (maxLng - minLng || 1)) * 560;
    const y = 220 - ((point.lat - minLat) / (maxLat - minLat || 1)) * 180;
    return `${x},${y}`;
  }).join(" ");

  return (
    <div style={{ border: "1px solid #edf0f5", borderRadius: 10, padding: 8, background: "#f8fbff" }}>
      <svg viewBox="0 0 600 240" width="100%" height="240" role="img" aria-label="Campaign route preview">
        <rect width="600" height="240" fill="#f8fbff" />
        <path d="M20 220H580 M20 130H580 M20 40H580" stroke="#dde6f2" strokeWidth="1" />
        <polyline points={previewPoints} fill="none" stroke="#3478df" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p style={{ fontSize: 12, color: "#8793a5", margin: "6px 0" }}>
        Preview only. Set VITE_GOOGLE_MAPS_API_KEY to show the live map.
      </p>
    </div>
  );
}

export default RouteMap;
