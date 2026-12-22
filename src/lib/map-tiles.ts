import type { TileLayerOptions } from "leaflet";

export type TileStyle = "road" | "terrain" | "satellite";

const OSM =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

const TILES: Record<TileStyle, [string, TileLayerOptions]> = {
  road: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: OSM }],
  terrain: [
    "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    {
      maxZoom: 19,
      maxNativeZoom: 17,
      attribution: `${OSM}, SRTM | &copy; <a href="https://opentopomap.org">OpenTopoMap</a> (CC-BY-SA)`,
    },
  ],
  satellite: [
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxZoom: 19, attribution: "Imagery &copy; Esri and its data providers" },
  ],
};

/** Address and options for `L.tileLayer(...)`. The attribution each provider asks for is part of it. */
export const mapTiles = (style: TileStyle = "road") => TILES[style];
