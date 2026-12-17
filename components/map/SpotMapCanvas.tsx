'use client';

import { useEffect, useRef, useState } from 'react';
import type { Map as MlMap, Marker as MlMarker } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { MAP_STYLE_URL } from '@/lib/momentMap';
import { applyMapPalette } from '@/lib/mapPalette';

export interface SpotPin {
  id: string;
  lat: number;
  lng: number;
  label: string;
  /** Table code(s) shown on the pin when the spot hosts a live table. */
  codes: string[];
}

/**
 * The Spot Map basemap with squared Dark Cyan pins (globals.css .map-pin). A spot hosting a live table shows its code.
 * maplibre-gl is imported inside the effect so nothing touches `window` on the server; load this with next/dynamic.
 */
export default function SpotMapCanvas({
  pins,
  selectedId,
  onSelect,
  center,
  zoom = 13,
}: {
  pins: SpotPin[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  center: readonly [number, number];
  zoom?: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const libRef = useRef<typeof import('maplibre-gl') | null>(null);
  const markers = useRef<MlMarker[]>([]);
  const [ready, setReady] = useState(false);
  const [styled, setStyled] = useState(false);
  const pick = useRef(onSelect);
  useEffect(() => {
    pick.current = onSelect;
  });

  useEffect(() => {
    let cancelled = false;
    let observer: ResizeObserver | null = null;
    (async () => {
      const mod = await import('maplibre-gl');
      if (cancelled || !box.current) return;
      const lib = ((mod as unknown as { default?: typeof mod }).default ?? mod) as typeof import('maplibre-gl');
      libRef.current = lib;
      lib.setWorkerUrl('/maplibre-gl-worker.mjs');
      const map = new lib.Map({
        container: box.current,
        style: MAP_STYLE_URL,
        center: [center[1], center[0]],
        zoom,
        attributionControl: { compact: true },
        dragRotate: false,
        pitchWithRotate: false,
        maxPitch: 0,
        renderWorldCopies: false,
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new lib.NavigationControl({ showCompass: false }), 'top-right');
      map.on('style.load', () => {
        applyMapPalette(map);
        if (!cancelled) setStyled(true);
      });
      // If the basemap cannot load (offline, blocked tile host), still show the pins on the plain mist surface.
      map.once('error', () => {
        if (!cancelled) setStyled(true);
      });
      mapRef.current = map;
      setReady(true);
      observer = new ResizeObserver(() => map.resize());
      observer.observe(box.current);
    })().catch((err) => console.error('[spot map] could not start:', err));
    return () => {
      cancelled = true;
      observer?.disconnect();
      markers.current.forEach((m) => m.remove());
      markers.current = [];
      mapRef.current?.remove();
      mapRef.current = null;
      setReady(false);
      setStyled(false);
    };
    // Created once; later center changes are handled below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const lib = libRef.current;
    if (!ready || !map || !lib) return;
    markers.current.forEach((m) => m.remove());
    markers.current = pins.map((pin) => {
      const root = document.createElement('div');
      root.className = 'map-pin-wrap';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'map-pin';
      btn.dataset.kind = pin.codes.length ? 'table' : 'spot';
      btn.dataset.selected = pin.id === selectedId ? 'true' : 'false';
      btn.setAttribute('aria-label', pin.codes.length ? `${pin.label}, table ${pin.codes.join(', ')}` : pin.label);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        pick.current(pin.id);
      });
      root.appendChild(btn);
      if (pin.codes.length) {
        const tag = document.createElement('span');
        tag.className = 'map-pin-code';
        tag.textContent = pin.codes.length > 1 ? `${pin.codes[0]} +${pin.codes.length - 1}` : pin.codes[0];
        root.appendChild(tag);
      }
      return new lib.Marker({ element: root, anchor: 'center' }).setLngLat([pin.lng, pin.lat]).addTo(map);
    });
  }, [ready, pins, selectedId]);

  const lastCenter = useRef(`${center[0]},${center[1]},${zoom}`);
  useEffect(() => {
    const key = `${center[0]},${center[1]},${zoom}`;
    if (key === lastCenter.current) return;
    lastCenter.current = key;
    mapRef.current?.easeTo({ center: [center[1], center[0]], zoom, duration: 400 });
  }, [center, zoom]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-mist">
      <div ref={box} className={`h-full w-full transition-opacity duration-300 motion-reduce:transition-none ${styled ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  );
}
