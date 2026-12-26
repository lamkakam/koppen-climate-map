import { MapView } from '@deck.gl/core';
import type { MapViewState } from '@deck.gl/core';
import DeckGL from '@deck.gl/react';
import { useMemo, useState } from 'react';

import { koppenClassIds } from '../data/koppenClasses';
import { KOPPEN_MIN_ZOOM, createKoppenTileLayer } from '../layers/KoppenTileLayer';
import { createOpenStreetMapTileLayer } from '../layers/OpenStreetMapTileLayer';
import { LayerControls } from './LayerControls';

const maxInteractionZoom = 12;

const initialViewState = {
  longitude: 0,
  latitude: 20,
  zoom: 1.4,
  minZoom: KOPPEN_MIN_ZOOM,
  maxZoom: maxInteractionZoom,
  pitch: 0,
  bearing: 0,
};

const mapView = new MapView({ repeat: true });

function clampViewState(viewState: MapViewState): MapViewState {
  return {
    ...viewState,
    minZoom: KOPPEN_MIN_ZOOM,
    maxZoom: maxInteractionZoom,
    zoom: Math.min(maxInteractionZoom, Math.max(KOPPEN_MIN_ZOOM, viewState.zoom)),
  };
}

export function ClimateMapDashboard() {
  const [viewState, setViewState] = useState<MapViewState>(initialViewState);
  const [visibleClassIds, setVisibleClassIds] = useState<ReadonlySet<number>>(
    () => new Set(koppenClassIds),
  );
  const [osmOpacity, setOsmOpacity] = useState(1);
  const [koppenOpacity, setKoppenOpacity] = useState(0.75);
  const [isWebGLUnavailable, setIsWebGLUnavailable] = useState(false);

  const visibleClassIdList = useMemo(() => [...visibleClassIds], [visibleClassIds]);
  const layers = useMemo(
    () => [
      createOpenStreetMapTileLayer({ opacity: osmOpacity }),
      createKoppenTileLayer({ visibleClassIds: visibleClassIdList, opacity: koppenOpacity }),
    ],
    [koppenOpacity, osmOpacity, visibleClassIdList],
  );

  return (
    <section
      aria-label="Köppen climate raster map"
      className="relative h-screen min-h-[32rem] overflow-hidden bg-[#d8e2dc]"
    >
      <DeckGL
        controller
        layers={layers}
        viewState={viewState}
        views={mapView}
        onDeviceInitialized={(device) => {
          void device.lost.then(() => {
            setIsWebGLUnavailable(true);
          });
        }}
        onError={(error) => {
          console.error(error);

          // deck.gl has no error type for this, only the message.
          if (error.message.includes('Failed to create WebGL context')) {
            setIsWebGLUnavailable(true);
          }
        }}
        onViewStateChange={({ viewState: nextViewState }) => {
          setViewState(clampViewState(nextViewState));
        }}
      />

      {isWebGLUnavailable ? (
        <div
          className="absolute inset-x-4 top-4 z-10 rounded-lg border border-canopy-100 bg-white p-4 text-sm leading-6 text-canopy-900 shadow-panel lg:left-[25rem] lg:right-auto lg:max-w-md"
          role="alert"
        >
          <p className="font-semibold">WebGL is unavailable</p>
          <p className="mt-1">
            The map needs WebGL, which your browser could not start or has stopped. Try restarting
            your browser, and check that graphics acceleration is turned on in its settings.
          </p>
        </div>
      ) : undefined}

      <div className="pointer-events-none absolute inset-x-0 bottom-10 z-10 lg:bottom-auto lg:left-4 lg:right-auto lg:top-4">
        <LayerControls
          visibleClassIds={visibleClassIds}
          osmOpacity={osmOpacity}
          koppenOpacity={koppenOpacity}
          onOsmOpacityChange={setOsmOpacity}
          onKoppenOpacityChange={setKoppenOpacity}
          onHideAll={() => {
            setVisibleClassIds(new Set());
          }}
          onShowAll={() => {
            setVisibleClassIds(new Set(koppenClassIds));
          }}
          onToggleClass={(classId) => {
            setVisibleClassIds((currentVisibleClassIds) => {
              const nextVisibleClassIds = new Set(currentVisibleClassIds);

              if (nextVisibleClassIds.has(classId)) {
                nextVisibleClassIds.delete(classId);
              } else {
                nextVisibleClassIds.add(classId);
              }

              return nextVisibleClassIds;
            });
          }}
        />
      </div>

      <a
        className="pointer-events-auto absolute bottom-3 right-3 z-10 hidden rounded bg-white/95 px-2 py-1 text-xs font-medium text-canopy-900 shadow-panel underline decoration-canopy-900/40 underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-canopy-700 lg:block"
        href="https://www.openstreetmap.org/copyright"
      >
        © OpenStreetMap Contributors
      </a>
    </section>
  );
}
