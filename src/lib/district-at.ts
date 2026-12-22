type Rings = [number, number][][];

/** The district a point is in, from the boundary rings ([lat, lng]), or undefined outside Tamil Nadu. */
export function districtAt(lat: number, lng: number, outlines: Record<string, Rings>) {
  return Object.keys(outlines).find((slug) => {
    let inside = false;
    for (const ring of outlines[slug]!)
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        const [aLat, aLng] = ring[i]!;
        const [bLat, bLng] = ring[j]!;
        if (
          aLat > lat !== bLat > lat &&
          lng < ((bLng - aLng) * (lat - aLat)) / (bLat - aLat) + aLng
        )
          inside = !inside;
      }
    return inside;
  });
}
