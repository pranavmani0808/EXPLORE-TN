/**
 * The city guides at /city/<slug>. Area texts come from the Wikipedia article in each area's `source`.
 * Places are not listed here: a place belongs to the nearest area whose circle (`km`) it is in.
 * `food` names our own places with well-known food. Tamil: ta/cities.ts.
 */
export interface CityArea {
  name: string;
  lat: number;
  lng: number;
  km: number;
  text: string;
  source: string;
}

export interface CityGuide {
  slug: string;
  name: string;
  district: string;
  lat: number;
  lng: number;
  /** Places this near the centre are in the city; further out they are day trips. */
  radiusKm: number;
  /** The place whose photo is at the top. */
  photoSlug: string;
  summary: string;
  food: string[];
  areas: CityArea[];
  sources: { label: string; url: string }[];
}

export const CITY_GUIDES: CityGuide[] = [
  {
    slug: "chennai",
    name: "Chennai",
    district: "chennai",
    lat: 13.0827,
    lng: 80.2707,
    radiusKm: 19,
    photoSlug: "marina-beach",
    summary:
      "The capital and largest city of Tamil Nadu, on the Bay of Bengal. Old temple quarters, a colonial fort, busy shopping streets and a long line of beaches.",
    food: [
      "rayar-s-mess-mylapore-tiffin-stalls",
      "south-indian-breakfast-experience",
      "south-indian-lunch-experience",
      "sowcarpet",
      "nungambakkam-shopping",
      "the-beach-terrace-ecr",
    ],
    areas: [
      {
        name: "Mylapore",
        lat: 13.0339,
        lng: 80.2687,
        km: 1.3,
        text: "One of the oldest parts of the city, known for the Kapaleeshwarar Temple, tree-lined avenues and the music season. San Thome Basilica stands at its seaward end.",
        source: "https://en.wikipedia.org/wiki/Mylapore",
      },
      {
        name: "Marina side and Triplicane",
        lat: 13.056,
        lng: 80.279,
        km: 1.6,
        text: "Triplicane is an old temple quarter with records from the Pallava period and the Parthasarathy Temple. In front of it the Marina runs for 6 km from near Fort St. George. Bathing and swimming at the Marina are not allowed.",
        source: "https://en.wikipedia.org/wiki/Triplicane",
      },
      {
        name: "George Town and the Fort",
        lat: 13.089,
        lng: 80.284,
        km: 1.6,
        text: "The city began to grow from here in the 1640s, next to Fort St. George. The fort now holds the state assembly and the secretariat.",
        source: "https://en.wikipedia.org/wiki/George_Town,_Chennai",
      },
      {
        name: "Egmore",
        lat: 13.0735,
        lng: 80.2605,
        km: 1.5,
        text: "A travel hub north of the Cooum river with one of the two main railway stations of the city. The Government Museum here is the second oldest in India.",
        source: "https://en.wikipedia.org/wiki/Egmore",
      },
      {
        name: "T. Nagar",
        lat: 13.0405,
        lng: 80.234,
        km: 1.4,
        text: "One of the busiest shopping districts in Asia. Ranganathan Street, Usman Road and Pondy Bazaar sell saris, clothes and jewellery, with Panagal Park in the middle.",
        source: "https://en.wikipedia.org/wiki/T._Nagar",
      },
      {
        name: "Nungambakkam",
        lat: 13.0605,
        lng: 80.2435,
        km: 1.4,
        text: "An old settlement named in Chola inscriptions, now an upscale area for shopping.",
        source: "https://en.wikipedia.org/wiki/Nungambakkam",
      },
      {
        name: "Besant Nagar and Adyar",
        lat: 13.0035,
        lng: 80.266,
        km: 1.7,
        text: "Elliot's Beach is the main draw of Besant Nagar, which is named after Annie Besant. Adyar lies beside it on the south bank of the Adyar River.",
        source: "https://en.wikipedia.org/wiki/Besant_Nagar",
      },
      {
        name: "Thiruvanmiyur and the ECR beaches",
        lat: 12.945,
        lng: 80.258,
        km: 6.2,
        text: "The Marundeeswarar Temple marks Thiruvanmiyur. South of it the East Coast Road follows the Bay of Bengal past a string of quiet beaches.",
        source: "https://en.wikipedia.org/wiki/East_Coast_Road",
      },
      {
        name: "Guindy and St. Thomas Mount",
        lat: 13.005,
        lng: 80.212,
        km: 2.8,
        text: "Guindy is best known for Guindy National Park, a national park inside the city.",
        source: "https://en.wikipedia.org/wiki/Guindy",
      },
      {
        name: "Vadapalani",
        lat: 13.0505,
        lng: 80.2125,
        km: 1.6,
        text: "Known for its film studios and for the Vadapalani Andavar and Vengeeswarar temples.",
        source: "https://en.wikipedia.org/wiki/Vadapalani",
      },
      {
        name: "Anna Nagar",
        lat: 13.088,
        lng: 80.207,
        km: 2.4,
        text: "A planned residential area in the north-west of the city, named after the former chief minister C. N. Annadurai.",
        source: "https://en.wikipedia.org/wiki/Anna_Nagar",
      },
      {
        name: "Royapuram and the harbour",
        lat: 13.117,
        lng: 80.297,
        km: 2.2,
        text: "Home of the Kasimedu fishing harbour and of the oldest railway station building in South India.",
        source: "https://en.wikipedia.org/wiki/Royapuram",
      },
    ],
    sources: [
      {
        label: "Wikipedia: Chennai",
        url: "https://en.wikipedia.org/wiki/Chennai",
      },
      {
        label: "Wikipedia: Marina Beach",
        url: "https://en.wikipedia.org/wiki/Marina_Beach",
      },
    ],
  },
  {
    slug: "madurai",
    name: "Madurai",
    district: "madurai",
    lat: 9.9252,
    lng: 78.1198,
    radiusKm: 16,
    photoSlug: "meenakshi-amman-temple",
    summary:
      "The cultural capital of Tamil Nadu, on the Vaigai River, with a recorded history of more than 2,500 years. People call it Thoonga Nagaram, the city that never sleeps.",
    food: ["famous-jigarthanda", "konar-mess", "madurai-bun-parotta-stall"],
    areas: [
      {
        name: "Around the Meenakshi Temple",
        lat: 9.9185,
        lng: 78.119,
        km: 1.5,
        text: "The old city has grown around the Meenakshi Temple. Its bazaars, food stalls and the Nayakkar palace are close enough to walk between.",
        source: "https://en.wikipedia.org/wiki/Madurai",
      },
      {
        name: "North of the Vaigai",
        lat: 9.934,
        lng: 78.133,
        km: 2.2,
        text: "Across the river are the Gandhi Memorial Museum, Tamukkam and the Goripalayam mosque.",
        source: "https://en.wikipedia.org/wiki/Madurai",
      },
      {
        name: "Vandiyur Teppakulam",
        lat: 9.913,
        lng: 78.15,
        km: 2.6,
        text: "About 3 km from the Meenakshi Temple is the large Mariamman temple tank, fed from the Vaigai by underground channels, with a pavilion in the middle.",
        source: "https://en.wikipedia.org/wiki/Vandiyur_Mariamman_Temple",
      },
      {
        name: "Thiruparankundram",
        lat: 9.8795,
        lng: 78.072,
        km: 2.6,
        text: "About 7 km from the centre, a 319 m high rock with the Murugan temple at its foot. A dargah and Jain remains are on the same hill.",
        source: "https://en.wikipedia.org/wiki/Thiruparankundram",
      },
      {
        name: "Yanaimalai and Othakadai",
        lat: 9.966,
        lng: 78.193,
        km: 3.6,
        text: "The long rock of Yanaimalai stands north-east of the city, with old temples near its foot.",
        source: "https://en.wikipedia.org/wiki/Yanaimalai",
      },
    ],
    sources: [
      {
        label: "Wikipedia: Madurai",
        url: "https://en.wikipedia.org/wiki/Madurai",
      },
      {
        label: "Wikipedia: Meenakshi Temple",
        url: "https://en.wikipedia.org/wiki/Meenakshi_Temple",
      },
    ],
  },
  {
    slug: "coimbatore",
    name: "Coimbatore",
    district: "coimbatore",
    lat: 11.0168,
    lng: 76.9558,
    radiusKm: 16,
    photoSlug: "marudhamalai-murugan-temple",
    summary:
      "The second largest city of Tamil Nadu, on the Noyyal River with the Western Ghats around it. It has long been the gate to the Palakkad Gap and is the base for Ooty and Valparai.",
    food: [],
    areas: [
      {
        name: "Town Hall and Ukkadam",
        lat: 10.992,
        lng: 76.961,
        km: 1.9,
        text: "The core of the city and its largest market area, named after the Victoria Town Hall. Oppanakara Street and Raja Street run through it, and Ukkadam has the fish and jackfruit markets.",
        source: "https://en.wikipedia.org/wiki/Townhall,_Coimbatore",
      },
      {
        name: "Gandhipuram and Race Course",
        lat: 11.012,
        lng: 76.968,
        km: 2.6,
        text: "Gandhipuram grew around the central bus terminus built in 1974. The VOC Park and the car museum are a short ride away.",
        source: "https://en.wikipedia.org/wiki/Gandhipuram,_Coimbatore",
      },
      {
        name: "Marudhamalai",
        lat: 11.0458,
        lng: 76.8521,
        km: 3.5,
        text: "A hill suburb along the Western Ghats with the Murugan temple on top.",
        source: "https://en.wikipedia.org/wiki/Marudhamalai",
      },
      {
        name: "Singanallur",
        lat: 10.985,
        lng: 77.02,
        km: 2.8,
        text: "A large residential area on the bank of the Noyyal in the east of the city, with a lake.",
        source: "https://en.wikipedia.org/wiki/Singanallur",
      },
    ],
    sources: [
      {
        label: "Wikipedia: Coimbatore",
        url: "https://en.wikipedia.org/wiki/Coimbatore",
      },
    ],
  },
  {
    slug: "tiruchirappalli",
    name: "Tiruchirappalli",
    district: "tiruchirappalli",
    lat: 10.8155,
    lng: 78.6965,
    radiusKm: 16,
    photoSlug: "srirangam-ranganathaswamy-temple",
    summary:
      "The city known as Trichy lies almost at the centre of Tamil Nadu, where the Kaveri splits around Srirangam island. Temples and the Rock Fort fill its skyline.",
    food: [],
    areas: [
      {
        name: "Rock Fort",
        lat: 10.8275,
        lng: 78.6955,
        km: 1.1,
        text: "An 83 m high rock beside the Kaveri with a fort and two temples, Ucchi Pillayar at the top and Thayumanaswami below. The Madurai Nayaks held it, and it mattered in the Carnatic Wars.",
        source: "https://en.wikipedia.org/wiki/Tiruchirappalli_Rock_Fort",
      },
      {
        name: "Srirangam and Thiruvanaikaval",
        lat: 10.859,
        lng: 78.698,
        km: 2.2,
        text: "A river island between the Kaveri and the Kollidam. The Ranganathaswamy Temple here is the largest temple complex in India, and the Jambukeswarar Temple is close by.",
        source: "https://en.wikipedia.org/wiki/Srirangam",
      },
      {
        name: "Cantonment",
        lat: 10.802,
        lng: 78.687,
        km: 2.0,
        text: "Began as an army cantonment in the 18th century. Most hotels, the main tourist office and the railway junction are here.",
        source: "https://en.wikipedia.org/wiki/Tiruchirappalli_Cantonment",
      },
      {
        name: "Uraiyur",
        lat: 10.829,
        lng: 78.668,
        km: 2.0,
        text: "The capital of the early Cholas and the ancient name of the city, now a busy part of it.",
        source: "https://en.wikipedia.org/wiki/Uraiyur",
      },
      {
        name: "Samayapuram side",
        lat: 10.9185,
        lng: 78.7389,
        km: 4.0,
        text: "Twelve kilometres north on the Chennai highway, known for the Mariamman Temple.",
        source: "https://en.wikipedia.org/wiki/Samayapuram",
      },
    ],
    sources: [
      {
        label: "Wikipedia: Tiruchirappalli",
        url: "https://en.wikipedia.org/wiki/Tiruchirappalli",
      },
    ],
  },
  {
    slug: "salem",
    name: "Salem",
    district: "salem",
    lat: 11.6643,
    lng: 78.146,
    radiusKm: 18,
    photoSlug: "yercaud",
    summary:
      "The fifth largest city of Tamil Nadu, on the Thirumanimutharu River with the Eastern Ghats around it. Most travellers stop here on the way up to Yercaud.",
    food: [],
    areas: [
      {
        name: "City centre",
        lat: 11.66,
        lng: 78.148,
        km: 2.6,
        text: "The region was part of the Chera country in the Sangam period, and Roman coins found here show old trade. The city churches and the museum are in this part.",
        source: "https://en.wikipedia.org/wiki/Salem,_Tamil_Nadu",
      },
    ],
    sources: [
      {
        label: "Wikipedia: Salem, Tamil Nadu",
        url: "https://en.wikipedia.org/wiki/Salem,_Tamil_Nadu",
      },
    ],
  },
];

const ALIAS: Record<string, string> = {
  trichy: "tiruchirappalli",
  kovai: "coimbatore",
  madras: "chennai",
};

export function findCity(slug: string): CityGuide | undefined {
  const s = slug.toLowerCase().trim();
  return CITY_GUIDES.find((c) => c.slug === (ALIAS[s] ?? s));
}

/** The city guide a district page links to. */
export const cityOfDistrict = (district: string) =>
  CITY_GUIDES.find((c) => c.district === district)?.slug;
