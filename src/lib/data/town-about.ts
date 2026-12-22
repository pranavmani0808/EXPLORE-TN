/**
 * What /places?q=<town> says about the towns on the Explore page. Collected 23 December 2026 from the
 * Wikipedia article in `source`. A town with a hill station guide takes its history from the guide.
 * climate: January to December, [average day high in C, average night low in C, rain in mm],
 * 2016 to 2025, Open-Meteo historical weather at the town, climateHeightM above the sea. Only for
 * hill towns: elsewhere the district's own figures are close enough.
 */
export interface TownAbout {
  lat: number;
  lng: number;
  /** Slug of the hill station guide. */
  guide?: string;
  history?: string[];
  geography: string;
  source: string;
  climate?: number[][];
  climateHeightM?: number;
}

const wiki = (title: string) => `https://en.wikipedia.org/wiki/${title}`;

/** Keyed by the name on the Explore page, in lower case. */
export const TOWN_ABOUT: Record<string, TownAbout> = {
  ooty: {
    lat: 11.4102,
    lng: 76.695,
    guide: "ooty",
    geography:
      "Ooty is 2,240 m up in the Nilgiri hills of the Western Ghats. Doddabetta, the highest peak of the Nilgiris at 2,623 m, is close by.",
    source: wiki("Ooty"),
    climate: [
      [18, 9, 51],
      [20, 9, 20],
      [21, 11, 52],
      [22, 12, 72],
      [21, 14, 231],
      [19, 13, 197],
      [18, 13, 253],
      [18, 12, 252],
      [19, 12, 170],
      [18, 12, 272],
      [18, 11, 161],
      [18, 10, 99],
    ],
    climateHeightM: 2235,
  },
  kodaikanal: {
    lat: 10.2381,
    lng: 77.4892,
    guide: "kodaikanal-town",
    geography:
      "Kodaikanal is about 2,225 m up in the Palani Hills, a branch of the Western Ghats, in Dindigul district.",
    source: wiki("Kodaikanal"),
    climate: [
      [17, 9, 111],
      [19, 10, 43],
      [21, 11, 84],
      [22, 13, 133],
      [21, 13, 250],
      [19, 13, 188],
      [19, 13, 180],
      [19, 12, 222],
      [19, 12, 188],
      [18, 12, 304],
      [17, 11, 291],
      [17, 10, 206],
    ],
    climateHeightM: 2085,
  },
  valparai: {
    lat: 10.327,
    lng: 76.9554,
    guide: "valparai",
    geography:
      "Valparai is about 1,060 m up in the Anaimalai Hills of the Western Ghats, in Coimbatore district near the Kerala border.",
    source: wiki("Valparai"),
    climate: [
      [25, 15, 44],
      [27, 15, 12],
      [28, 17, 64],
      [28, 18, 110],
      [25, 19, 288],
      [23, 19, 363],
      [22, 18, 513],
      [23, 18, 497],
      [23, 18, 281],
      [24, 17, 348],
      [24, 17, 187],
      [24, 16, 105],
    ],
    climateHeightM: 1097,
  },
  yercaud: {
    lat: 11.7753,
    lng: 78.2093,
    guide: "yercaud",
    geography:
      "Yercaud is about 1,515 m up in the Shevaroy Hills, part of the Eastern Ghats, in Salem district.",
    source: wiki("Yercaud"),
    climate: [
      [22, 12, 24],
      [25, 13, 4],
      [28, 16, 21],
      [29, 17, 35],
      [27, 18, 139],
      [25, 17, 123],
      [24, 17, 118],
      [24, 17, 159],
      [24, 16, 173],
      [23, 16, 184],
      [22, 15, 143],
      [21, 13, 100],
    ],
    climateHeightM: 1412,
  },
  yelagiri: {
    lat: 12.5786,
    lng: 78.6397,
    guide: "yelagiri",
    geography: "Yelagiri is a hill station in the Eastern Ghats, in Tirupathur district.",
    source: wiki("Yelagiri"),
    climate: [
      [25, 14, 20],
      [28, 14, 3],
      [31, 17, 16],
      [33, 19, 25],
      [31, 21, 95],
      [29, 21, 112],
      [28, 20, 116],
      [28, 20, 115],
      [28, 19, 146],
      [27, 18, 169],
      [25, 17, 165],
      [24, 15, 79],
    ],
    climateHeightM: 955,
  },
  madurai: {
    lat: 9.9195,
    lng: 78.1193,
    history: [
      "Madurai is one of the oldest cities in South Asia. Its recorded history goes back to the 3rd century BC, and the third Tamil Sangam of the Pandya kings is said to have met here.",
      "The East India Company took the city in 1801. In 1921 Gandhi first took up the loincloth here, after seeing farm workers wear it.",
    ],
    geography:
      "The city is about 134 m above the sea on the flat, fertile plain of the Vaigai river, which cuts it into two halves. The Sirumalai and Nagamalai hills are to the north and west.",
    source: wiki("Madurai"),
  },
  kanyakumari: {
    lat: 8.0883,
    lng: 77.5385,
    history: [
      "The town is named after the goddess Kanya Kumari, whose temple stands here. Under the British it was called Cape Comorin.",
    ],
    geography:
      "This is the southern tip of mainland India, about 30 m above the sea, with water on three sides. The Western Ghats end near here.",
    source: wiki("Kanyakumari"),
  },
  mahabalipuram: {
    lat: 12.6208,
    lng: 80.1945,
    history: [
      "Mahabalipuram, or Mamallapuram, was one of the two big ports of the Pallava kingdom. It is named after King Narasimhavarman I, who was also called Mamalla.",
      "The rock-cut chariots, caves, the Descent of the Ganges and the Shore Temple are from the 7th and 8th centuries. They are a UNESCO World Heritage Site.",
    ],
    geography: "A coastal town on the Bay of Bengal, south of Chennai in Chengalpattu district.",
    source: wiki("Mahabalipuram"),
  },
  thanjavur: {
    lat: 10.787,
    lng: 79.1378,
    history: [
      "The Chola king Vijayalaya took Thanjavur from the Mutharaiyar chiefs in about 850. The emperor Rajaraja I later built the Big Temple, now a UNESCO World Heritage monument.",
      "Tanjore painting comes from here.",
    ],
    geography:
      "Thanjavur is in the Kaveri delta, about 59 m above the sea. The area is known as the rice bowl of Tamil Nadu.",
    source: wiki("Thanjavur"),
  },
  rameswaram: {
    lat: 9.2881,
    lng: 79.3174,
    history: [
      "The name means Lord of Rama. In the Ramayana, Rama prayed to Shiva here after the war with Ravana. Poets sang of the temple in the 7th and 8th centuries.",
      "The kings of Jaffna, who called themselves guardians of Rameswaram, gave generously to the temple.",
    ],
    geography:
      "The town is on Pamban Island, about 10 m above the sea and mostly sand. The Pamban channel separates it from the mainland, and Mannar Island in Sri Lanka is about 40 km away.",
    source: wiki("Rameswaram"),
  },
  chennai: {
    lat: 13.0827,
    lng: 80.2707,
    history: [
      "People have lived around here since the Stone Age. The Pallavas, Cholas, Pandyas and Vijayanagara ruled the area in turn, and the Portuguese arrived in 1522.",
      "The city corporation dates from 1688 and is the second oldest in the world, after London's.",
    ],
    geography:
      "Chennai is the capital of Tamil Nadu, on the Coromandel Coast of the Bay of Bengal.",
    source: wiki("Chennai"),
  },
  tiruvannamalai: {
    lat: 12.2317,
    lng: 79.0673,
    history: [
      "The town grew around the Annamalaiyar Temple. The poets Appar and Sambandar wrote about it in the 7th century, and Chola inscriptions there date from the 9th.",
      "The Hoysala kings used the town as a capital from 1328.",
    ],
    geography:
      "The town is about 200 m above the sea, east of the Eastern Ghats. Annamalai hill rises to about 814 m beside it.",
    source: wiki("Tiruvannamalai"),
  },
  kanchipuram: {
    lat: 12.8387,
    lng: 79.7016,
    history: [
      "Kanchipuram was the capital of the Pallavas, who gave it ramparts, wide moats, planned roads and many of its temples.",
      "It is called the City of a Thousand Temples and is known for silk saris.",
    ],
    geography:
      "The city is on flat land by the Vegavathi river, a branch of the Palar, about 83 m above the sea and 72 km from Chennai.",
    source: wiki("Kanchipuram"),
  },
  chidambaram: {
    lat: 11.3992,
    lng: 79.6935,
    history: [
      "The town, also called Thillai, grew around the Nataraja Temple. Three poet-saints praised the temple in the 7th century.",
      "The Pallavas, Cholas, Pandyas, Vijayanagara, the Thanjavur Nayaks, the Marathas and the British ruled here in turn.",
    ],
    geography: "Chidambaram is on a flat plain near the Bay of Bengal, in Cuddalore district.",
    source: wiki("Chidambaram"),
  },
  courtallam: {
    lat: 8.9341,
    lng: 77.2778,
    geography:
      "Courtallam, or Kutralam, is about 160 m above the sea at the foot of the Western Ghats. The falls are on the Chittar river.",
    source: wiki("Courtallam"),
  },
  hogenakkal: {
    lat: 12.1158,
    lng: 77.7765,
    history: [
      "Sangam poems mention the falls as Thalaineer Aruvi. The chief Adiyaman Neduman Anji ruled the land around them.",
    ],
    geography:
      "The falls are on the Kaveri, on the border of Tamil Nadu and Karnataka, 46 km from Dharmapuri.",
    source: wiki("Hogenakkal_Falls"),
  },
  velankanni: {
    lat: 10.6812,
    lng: 79.8485,
    history: [
      "The Basilica of Our Lady of Good Health is one of the most visited Catholic shrines in India. The town was among the worst hit by the 2004 tsunami.",
    ],
    geography:
      "Velankanni is on the Bay of Bengal, 12 km south of Nagapattinam. The Vellaiyar, a small branch of the Kaveri, meets the sea here.",
    source: wiki("Velankanni"),
  },
  karaikudi: {
    lat: 10.0735,
    lng: 78.7732,
    history: [
      "The town was set up in the early 19th century and grew into a trading centre in the 20th. The Koppudaiya Nayagi Amman temple is its oldest known building.",
      "Bharathiyar came here in 1919 and Gandhi in 1927.",
    ],
    geography:
      "Karaikudi is on flat, red laterite land in the Chettinad region, in Sivaganga district.",
    source: wiki("Karaikudi"),
  },
  vellore: {
    lat: 12.9165,
    lng: 79.1325,
    history: [
      "Vellore Fort was built around 1566 by chieftains of the Vijayanagara Empire. Bijapur, the Marathas and the Nawab of the Carnatic held it before the British took it in 1760.",
      "The fort held out against Hyder Ali's siege from 1780 to 1782.",
    ],
    geography:
      "The city is on the Palar river, with the Javadi Hills of the Eastern Ghats around it.",
    source: wiki("Vellore"),
  },
  gingee: {
    lat: 12.2529,
    lng: 79.4175,
    history: [
      "An inscription from the time of Vikrama Chola, in the 12th century, already mentions the fort. The Hoysalas, Vijayanagara and the Gingee Nayaks held it later.",
      "Shivaji took it in 1677 and the Mughals in 1698. It passed to the French in 1750 and to the British in 1762.",
    ],
    geography:
      "Gingee, or Senji, lies between three hills, about 92 m above the sea in Viluppuram district.",
    source: wiki("Gingee"),
  },
  tirunelveli: {
    lat: 8.7278,
    lng: 77.6881,
    history: [
      "Tirunelveli is more than two thousand years old. The Pandyas held it, then the Cholas from the 11th century, and it was a second capital of the later Pandyas.",
      "The name joins the Tamil words for sacred, paddy and hedge.",
    ],
    geography: "The city is on the west bank of the Thamirabarani river.",
    source: wiki("Tirunelveli"),
  },
  thoothukudi: {
    lat: 8.8053,
    lng: 78.1452,
    history: [
      "Korkai, near here, was a port for pearls and sea trade more than 2,000 years ago, and Thoothukudi is still called the Pearl City.",
      "The Portuguese took the port in 1548 and the Dutch in 1658, and it passed to the British in 1825. English speakers knew it as Tuticorin.",
    ],
    geography: "A port city on the Gulf of Mannar, about 125 km north of Kanyakumari.",
    source: wiki("Thoothukudi"),
  },
  srivilliputhur: {
    lat: 9.5098,
    lng: 77.6321,
    history: [
      "The town grew around the temple of Andal, the only woman among the twelve Alvar saints. Her Thiruppavai is still sung every Margazhi.",
      "The temple tower is the symbol of the Government of Tamil Nadu. Tirumala Nayak restored the temples here in the 17th century.",
    ],
    geography:
      "The town is at the foot of the Western Ghats, about 137 m above the sea and 77 km south-west of Madurai.",
    source: wiki("Srivilliputhur"),
  },
  mayiladuthurai: {
    lat: 11.1025,
    lng: 79.6582,
    history: [
      "The name comes from a story in which Parvati took the form of a peacock, mayil in Tamil. The 7th century saint Sambandar wrote about the town.",
      "Its oldest temples are from the time of the Cholas. It became the head town of its own district on 28 December 2020.",
    ],
    geography:
      "The Kaveri runs through the town, which is only about 16 m above the sea and 24 km from the coast.",
    source: wiki("Mayiladuthurai"),
  },
};
