import type { HillGuide } from "./types";

/** Roads up, where to stay and weather for the hill guides. Collected 25 December 2026 from `sources`. */
export const HILL_EXTRAS: Record<
  string,
  Pick<HillGuide, "ghats" | "stay" | "climate" | "climateHeightM" | "sources">
> = {
  ooty: {
    ghats: [
      {
        road: "Coonoor ghat, from Mettupalayam",
        text: "The main road up, through Kallar, Burliar and Coonoor. In the main season traffic goes up this way and comes down by Kotagiri.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 14,
      },
      {
        road: "Kotagiri ghat, from Mettupalayam",
        text: "The oldest known route into the Nilgiris, 33 km from Mettupalayam to Kotagiri. Longer, but with fewer bends and fewer landslips.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 4,
      },
      {
        road: "Gudalur ghat, from Mysuru",
        text: "The main road from Karnataka and Kerala, through Bandipur, Mudumalai and Gudalur.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
      },
      {
        road: "Kalhatti (Sigur) ghat, from Masinagudi",
        text: "A steep short cut from Mudumalai. It is closed overnight.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 36,
      },
      {
        road: "Manjur ghat, from Karamadai",
        text: "A narrow back road, used when the Coonoor and Kotagiri roads are both closed.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 47,
      },
    ],
    stay: [
      {
        title: "Charing Cross and the town centre",
        text: "The busiest part, within a walk of the gardens, the lake and the market. Mostly mid-range and budget hotels.",
      },
      {
        title: "Around Ooty Lake",
        text: "Quieter than the centre, with mid-range hotels and cottages.",
      },
      {
        title: "Fern Hill and Lovedale",
        text: "Wooded slopes 3 to 5 km from the centre, with larger resorts and old bungalows.",
      },
      {
        title: "Pykara and Avalanche roads",
        text: "Estate stays and homestays 15 to 25 km out. You need your own vehicle.",
      },
    ],
    sources: [
      {
        label: "Wikipedia: Nilgiri Ghat Roads",
        url: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
      },
      {
        label: "OotyMade: where to stay in Ooty",
        url: "https://ootymade.com/pages/best-ooty-resorts-hotels-cottages-at-best-price",
      },
    ],
  },
  "kodaikanal-town": {
    ghats: [
      {
        road: "From Batlagundu",
        text: "State Highway 156, 52 km long, opened to traffic in 1916.",
        source: "https://en.wikipedia.org/wiki/Kodaikanal",
      },
      {
        road: "From Palani",
        text: "The other main road, 65 km.",
        source: "https://en.wikipedia.org/wiki/Kodaikanal",
      },
    ],
    stay: [
      {
        title: "Around the lake",
        text: "Close to everything and busy. Lake Road has resorts and hotels on a quieter side.",
      },
      {
        title: "Vattakanal",
        text: "Homestays, cottages and small forest stays above the valley, away from the town.",
      },
    ],
    sources: [
      {
        label: "Hotels.com: Vattakanal",
        url: "https://uk.hotels.com/nh11418675/hotels-in-vattakanal-kodaikanal-india",
      },
    ],
  },
  yercaud: {
    ghats: [
      {
        road: "From Salem",
        text: "The usual road up. Salem Junction is 34.5 km from Yercaud. Our source gives about 21 bends.",
        source: "https://www.mangocabs.in/travel/yercaud",
        bends: 21,
      },
    ],
    stay: [
      {
        title: "Around the lake",
        text: "Resorts, cottages and villas close to Anna Park. The state tourism hotel, TTDC's Hotel Tamil Nadu, is also near the lake.",
      },
      {
        title: "Main road and bus stand",
        text: "Budget hotels.",
      },
      {
        title: "Coffee estates and the slopes",
        text: "Estate homestays, and tent stays on the Kiliyur Falls side. You need your own vehicle.",
      },
    ],
    sources: [
      {
        label: "Outlook Traveller: Yercaud",
        url: "https://site.outlookindia.com/traveller/destinations/tamil-nadu-quick-guide-yercaud/",
      },
      {
        label: "Holidify: where to stay in Yercaud",
        url: "https://www.holidify.com/places/yercaud/hotels-where-to-stay.html",
      },
    ],
  },
  yelagiri: {
    ghats: [
      {
        road: "From NH 48, near Vaniyambadi",
        text: "A mountain road that branches off the Chennai to Bengaluru highway.",
        source: "https://en.wikipedia.org/wiki/Yelagiri",
        bends: 14,
      },
    ],
    stay: [
      {
        title: "Around Punganoor Lake",
        text: "The main area, with resorts and lakeside cottages.",
      },
      {
        title: "Athanavur",
        text: "Budget hotels near the bus stand.",
      },
      {
        title: "Outside the village",
        text: "Camp sites and homestays. You need your own vehicle.",
      },
    ],
    sources: [
      {
        label: "Outlook Traveller: Yelagiri",
        url: "https://www.outlookindia.com/traveller/ot-getaway-guides/yelagiri-hills-bucolic-delights",
      },
      {
        label: "Holidify: where to stay in Yelagiri",
        url: "https://www.holidify.com/places/yelagiri/hotels-where-to-stay.html",
      },
    ],
  },
  valparai: {
    ghats: [
      {
        road: "From Pollachi, through Aliyar",
        text: "State Highway 78, 64 km. The drive takes about 2 hours.",
        source: "https://en.wikipedia.org/wiki/Valparai",
        bends: 40,
      },
    ],
    stay: [
      {
        title: "Valparai town",
        text: "Homestays from budget up, close to the shops and the bus stand.",
      },
      {
        title: "Tea and coffee estates",
        text: "Estate homestays towards Rottikadai and Sholayar Dam.",
      },
    ],
    sources: [
      {
        label: "Trip101: homestays in Valparai",
        url: "https://www.trip101.com/article/homestays-in-valparai",
      },
    ],
  },
  "kolli-hills": {
    ghats: [
      {
        road: "From Namakkal",
        text: "The road to Semmedu, the main village. Drive slowly and keep to the light hours.",
        source: "https://tamilnadutourism.tn.gov.in/blogs/explore-the-surreal-kolli-hills",
        bends: 70,
      },
    ],
    stay: [
      {
        title: "Semmedu",
        text: "The main village has only a few places to stay, with shops and tea stalls. Book ahead.",
      },
      {
        title: "Towns below the hills",
        text: "Namakkal, Rasipuram and Salem have more hotels and make a day trip possible.",
      },
    ],
    climate: [
      [23, 14, 36],
      [26, 15, 6],
      [28, 17, 23],
      [30, 19, 38],
      [29, 20, 115],
      [27, 19, 118],
      [26, 18, 110],
      [26, 18, 150],
      [26, 18, 151],
      [25, 18, 181],
      [23, 17, 160],
      [22, 15, 96],
    ],
    climateHeightM: 1166,
    sources: [
      {
        label: "Tamil Nadu Tourism: Kolli Hills",
        url: "https://tamilnadutourism.tn.gov.in/blogs/explore-the-surreal-kolli-hills",
      },
      {
        label: "Expedia: places to stay near Kolli Hills",
        url: "https://www.expedia.com/Kolli-Hills.dx553248635964996681.Where-To-Stay",
      },
      {
        label: "Open-Meteo: weather history 2016 to 2025",
        url: "https://open-meteo.com/en/docs/historical-weather-api",
      },
    ],
  },
  coonoor: {
    ghats: [
      {
        road: "Coonoor ghat, from Mettupalayam",
        text: "The main road up, through Kallar, Burliar and Coonoor. In the main season traffic goes up this way and comes down by Kotagiri.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 14,
      },
      {
        road: "Kotagiri ghat, from Mettupalayam",
        text: "The oldest known route into the Nilgiris, 33 km from Mettupalayam to Kotagiri. Longer, but with fewer bends and fewer landslips.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 4,
      },
    ],
    stay: [
      {
        title: "Upper Coonoor",
        text: "Cool and quiet, 1 to 3 km uphill from the centre, with views and tea estates. Guest houses to old colonial hotels.",
      },
      {
        title: "Lower Coonoor",
        text: "Near the station and the market. Busy and noisy.",
      },
      {
        title: "Tea estates outside the town",
        text: "Homestays and heritage bungalows.",
      },
    ],
    climate: [
      [19, 11, 87],
      [21, 11, 45],
      [23, 13, 71],
      [24, 15, 80],
      [23, 16, 241],
      [21, 15, 233],
      [21, 15, 220],
      [21, 14, 211],
      [21, 14, 195],
      [20, 14, 306],
      [19, 13, 184],
      [19, 12, 136],
    ],
    climateHeightM: 1830,
    sources: [
      {
        label: "Wikipedia: Nilgiri Ghat Roads",
        url: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
      },
      {
        label: "Lonely Planet: Coonoor",
        url: "https://www.lonelyplanet.com/india/tamil-nadu/coonoor",
      },
      {
        label: "Open-Meteo: weather history 2016 to 2025",
        url: "https://open-meteo.com/en/docs/historical-weather-api",
      },
    ],
  },
  kotagiri: {
    ghats: [
      {
        road: "Kotagiri ghat, from Mettupalayam",
        text: "The oldest known route into the Nilgiris, 33 km from Mettupalayam to Kotagiri. Longer, but with fewer bends and fewer landslips.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 4,
      },
      {
        road: "Coonoor ghat, from Mettupalayam",
        text: "The main road up, through Kallar, Burliar and Coonoor. In the main season traffic goes up this way and comes down by Kotagiri.",
        source: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
        bends: 14,
      },
    ],
    stay: [
      {
        title: "Town and estates",
        text: "Quieter than Ooty. Homestays and villas among tea gardens, some with views of the plains.",
      },
    ],
    climate: [
      [19, 10, 89],
      [21, 11, 39],
      [22, 13, 81],
      [24, 15, 93],
      [23, 15, 238],
      [21, 14, 201],
      [21, 14, 195],
      [21, 14, 191],
      [21, 13, 171],
      [20, 13, 263],
      [19, 13, 187],
      [19, 11, 145],
    ],
    climateHeightM: 1912,
    sources: [
      {
        label: "Wikipedia: Nilgiri Ghat Roads",
        url: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
      },
      {
        label: "Beautiful Homes: stays in the Nilgiris",
        url: "https://www.beautifulhomes.asianpaints.com/magazine/lifestyle/travel/7-cosy-stays-in-the-nilgiris.html",
      },
      {
        label: "Open-Meteo: weather history 2016 to 2025",
        url: "https://open-meteo.com/en/docs/historical-weather-api",
      },
    ],
  },
};
