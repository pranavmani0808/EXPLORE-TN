import type L from "leaflet";
import { escapeHtml } from "@/lib/html-escape";
import { pinIcon, pinIconUrl, pinSize, type PinGroup, type PinPlace } from "@/lib/map-pins";

type GeoPinPlace = PinPlace & { latitude: number; longitude: number };

/** Draws 3D place icons and redraws them as the map moves. Returns a function that removes them. */
export function drawPlacePins<T extends GeoPinPlace>(
  leaflet: typeof L,
  map: L.Map,
  options: {
    groupsAt: (zoom: number, at: (s: T) => { x: number; y: number }) => PinGroup<T>[];
    label: (spot: T, hidden: number) => string;
    onPick: (spot: T) => void;
  },
) {
  const layer = leaflet.layerGroup().addTo(map);
  let zoom = -1;
  let groups: PinGroup<T>[] = [];
  const draw = () => {
    if (map.getZoom() !== zoom) {
      zoom = map.getZoom();
      groups = options.groupsAt(zoom, (s) => map.project([s.latitude, s.longitude], zoom));
    }
    layer.clearLayers();
    const size = pinSize(zoom);
    const view = map.getBounds().pad(0.2);
    for (const { place: s, hidden } of groups) {
      if (!view.contains([s.latitude, s.longitude])) continue;
      const more = hidden.length
        ? `<span class="map-pin-more" aria-hidden="true">+${hidden.length}</span>`
        : "";
      const label = options.label(s, hidden.length);
      const marker = leaflet
        .marker([s.latitude, s.longitude], {
          icon: leaflet.divIcon({
            className: "map-pin",
            iconSize: [size, size],
            iconAnchor: [size / 2, size * 0.92],
            html: `<img src="${pinIconUrl(pinIcon(s))}" alt="" width="${size}" height="${size}" draggable="false" />${more}`,
          }),
          riseOnHover: true,
        })
        .bindTooltip(escapeHtml(label), { direction: "top", offset: [0, -size * 0.85] })
        .on("click", () => {
          if (hidden.length) map.flyTo([s.latitude, s.longitude], Math.min(zoom + 2, 18));
          else options.onPick(s);
        })
        .addTo(layer);
      marker.getElement()?.setAttribute("aria-label", label);
    }
  };
  draw();
  map.on("moveend", draw);
  return () => {
    map.off("moveend", draw);
    layer.remove();
  };
}
