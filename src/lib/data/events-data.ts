import { ExploreTNEvent, FestivalCalendarMonth } from "../types/events";
import { taText } from "../ta-dict";

// Yearly public festivals only. Temple festivals follow the Tamil calendar, so they have no date here:
// a blank startDate shows as "Dates vary each year". Staff events come from the cloud registry (syncEventsFromCloud).
const todayInIndia = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

/** Christmas is the one date here that never moves, so the next one is always known. */
function christmasDates() {
  const today = todayInIndia();
  const year = Number(today.slice(0, 4)) + (today > `${today.slice(0, 4)}-12-25` ? 1 : 0);
  return { startDate: `${year}-12-24`, endDate: `${year}-12-25` };
}

// Festivals whose next dates are published. They leave the page on their own once they are over.
const DATED_FESTIVALS: ExploreTNEvent[] = [
  {
    id: "fest-indian-dance-festival-mamallapuram-2026",
    slug: "indian-dance-festival-mamallapuram",
    title: "Indian Dance Festival, Mamallapuram",
    shortDescription: "Free classical and folk dance every evening beside the Shore Temple.",
    fullDescription: "The Tamil Nadu Tourism Department runs this festival at the Shore Temple in Mamallapuram. Five half-hour performances are listed each evening, from Bharatanatyam and Kathak to Therukoothu and Karakattam. Entry is free and there is no booking. The later programme is announced day by day, so check tndancefestival.com before you travel.",
    category: "festivals",
    categoryLabel: "Festival",
    categoryIcon: "🪔",
    accessType: "FREE",
    status: "APPROVED",
    startDate: "2026-12-18",
    endDate: "2027-01-17",
    timeText: "5:30 pm to 8:30 pm",
    locationName: "Shore Temple, Mamallapuram",
    district: "Chengalpattu",
    districtSlug: "chengalpattu",
    destinationPlaceSlug: "mahabalipuram",
    latitude: 12.6166,
    longitude: 80.1994,
    address: "Shore Temple, Mamallapuram",
    isFree: true,
    priceDisplay: "Free entry",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg/1280px-Shore_Temple_-Mamallapuram_-Tamil_Nadu_-N-TN-C55.jpg",
    isExploreTnVerified: false,
    source: { label: "India Art Review", url: "https://indiaartreview.com/stories/indian-dance-festival-2026-27-mamallapuram/", checked: "22 Dec 2026" },
    tags: ["Festival"],
  },
  {
    id: "fest-srirangam-vaikunta-ekadasi-2026",
    slug: "srirangam-vaikunta-ekadasi",
    title: "Vaikunta Ekadasi festival, Srirangam",
    shortDescription: "The Ra Pathu days that follow the opening of the Paramapada Vasal.",
    fullDescription: "The temple's yearly Vaikunta Ekadasi festival began on 9 December. The Paramapada Vasal opened on 20 December, and the Ra Pathu days run until Nammalwar Moksham on 30 December. During Ra Pathu, Namperumal is brought to the Thousand-Pillar Mandapam for darshan. Check the temple's own announcements for darshan arrangements.",
    category: "festivals",
    categoryLabel: "Festival",
    categoryIcon: "🪔",
    accessType: "FREE",
    status: "APPROVED",
    startDate: "2026-12-09",
    endDate: "2026-12-30",
    timeText: "See the temple's schedule",
    locationName: "Sri Ranganathaswamy Temple, Srirangam",
    district: "Tiruchirappalli",
    districtSlug: "tiruchirappalli",
    destinationPlaceSlug: "srirangam-ranganathaswamy-temple",
    latitude: 10.8625,
    longitude: 78.6897,
    address: "Sri Ranganathaswamy Temple, Srirangam",
    isFree: true,
    priceDisplay: "Public festival",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/Ranganathaswamy_temple_tiruchirappalli.jpg/1280px-Ranganathaswamy_temple_tiruchirappalli.jpg",
    isExploreTnVerified: false,
    source: { label: "Live Chennai", url: "https://www.livechennai.com/detailnews.asp?newsid=85415", checked: "22 Dec 2026" },
    tags: ["Festival"],
  },
  {
    id: "fest-pongal-2027",
    slug: "pongal",
    title: "Pongal",
    shortDescription: "The harvest festival, with three public holidays in a row.",
    fullDescription: "Pongal is on 15 January 2027, followed by Thiruvalluvar Day on 16 January and Uzhavar Thirunal on 17 January. All three are public holidays in Tamil Nadu, so book buses, trains and rooms early.",
    category: "festivals",
    categoryLabel: "Festival",
    categoryIcon: "🪔",
    accessType: "FREE",
    status: "APPROVED",
    startDate: "2027-01-15",
    endDate: "2027-01-17",
    timeText: "All day",
    locationName: "Across Tamil Nadu",
    district: "",
    latitude: 0,
    longitude: 0,
    address: "Across Tamil Nadu",
    isFree: true,
    priceDisplay: "Public festival",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/5d/Kolam_Pongal_1stMain_Uthandi_Jan23_A7C_04891.jpg/1280px-Kolam_Pongal_1stMain_Uthandi_Jan23_A7C_04891.jpg",
    isExploreTnVerified: false,
    source: { label: "Goodreturns: Tamil Nadu public holidays 2027", url: "https://www.goodreturns.in/news/tamil-nadu-holidays-2027-government-announces-24-public-holidays-check-full-list-and-long-weekends-1543037.html", checked: "22 Dec 2026" },
    tags: ["Festival"],
  },
  {
    id: "fest-palani-thaipusam-2027",
    slug: "palani-thaipusam",
    title: "Thaipusam, Palani",
    shortDescription: "The Murugan festival that brings walking pilgrims to Palani hill.",
    fullDescription: "Thaipusam is on 22 January 2027 and is a public holiday in Tamil Nadu. Expect large crowds at Palani and on the roads to it. Check with the temple for darshan and car festival times.",
    category: "festivals",
    categoryLabel: "Festival",
    categoryIcon: "🪔",
    accessType: "FREE",
    status: "APPROVED",
    startDate: "2027-01-22",
    timeText: "See the temple's schedule",
    locationName: "Palani Murugan Temple",
    district: "Dindigul",
    districtSlug: "dindigul",
    destinationPlaceSlug: "palani-murugan-temple",
    latitude: 10.4384,
    longitude: 77.5204,
    address: "Palani Murugan Temple",
    isFree: true,
    priceDisplay: "Public festival",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/b/b4/Palani_Murugan_Hill_Temple.jpg/1280px-Palani_Murugan_Hill_Temple.jpg",
    isExploreTnVerified: false,
    source: { label: "Goodreturns: Tamil Nadu public holidays 2027", url: "https://www.goodreturns.in/news/tamil-nadu-holidays-2027-government-announces-24-public-holidays-check-full-list-and-long-weekends-1543037.html", checked: "22 Dec 2026" },
    tags: ["Festival"],
  },
];

// Public festivals only. Staff events come from the cloud registry (syncEventsFromCloud).
export const EXPLORE_TN_EVENTS: ExploreTNEvent[] = [
  ...DATED_FESTIVALS,
  {
    id: "evt-madurai-chithirai",
    slug: "madurai-chithirai-festival",
    title: "Madurai Chithirai Festival (சித்திரை திருவிழா)",
    shortDescription: "The world-famous festival, about two weeks in Chithirai (April–May), uniting the Meenakshi Sundareswarar Thirukalyanam and Lord Kallazhagar's grand Vaigai river entry.",
    fullDescription: "The Chithirai Festival of Madurai is Tamil Nadu's grandest cultural and spiritual spectacle, drawing over a million pilgrims and international travelers. Held over about two weeks in Chithirai (April–May), it commemorates two historic traditions: the divine coronation & wedding of Goddess Meenakshi in the heart of the ancient temple city, and Lord Kallazhagar riding a golden stallion into the sacred Vaigai river. The city transforms into an electric sea of vibrant silk umbrellas, traditional tharai-thappattai drumbeats, free community buttermilk pandals, and ancient Sangam festivities.",
    category: "festivals",
    categoryLabel: "Tamil Nadu Festival",
    categoryIcon: "🪔",
    accessType: "FREE",
    status: "APPROVED",
    startDate: "",
    timeText: "",
    isAllDay: true,
    locationName: "Arulmigu Meenakshi Amman Temple & Vaigai River Bed",
    district: "Madurai",
    districtSlug: "madurai",
    destinationPlaceSlug: "meenakshi-amman-temple",
    latitude: 9.9195,
    longitude: 78.1193,
    address: "Meenakshi Amman Temple, Masi Streets & Goripalayam Vaigai Bridge, Madurai 625001",
    isFree: true,
    priceDisplay: "Free",
    coverImage: "https://thumb.wikimedia.org/wikipedia/commons/thumb/1/13/Chithirai_Car_Festival_%40_Madurai.jpg/1280px-Chithirai_Car_Festival_%40_Madurai.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail",
    isExploreTnVerified: false,
    festival: {
      festivalName: "Madurai Chithirai Peruvizha",
      typicalMonth: "April – May (Tamil month of Chithirai)",
      typicalSeason: "Summer / Vaikasi",
      annualRecurring: true,
      dateStatus: "APPROXIMATE_MONTH",
      history: "Celebrated for centuries, the festival achieved its present iconic unification under King Thirumalai Nayak in the 17th century, harmonizing the Shaivite and Vaishnavite celebrations to unite all Tamil communities.",
      culturalSignificance: "Symbolizes civic harmony, maternal divinity, ancient Tamil temple architecture, and living Sangam cultural memory.",
      religiousContext: "Celestial wedding of Goddess Meenakshi with Lord Sundareswarar, followed by Lord Kallazhagar's procession to the Vaigai river.",
      majorActivities: [
        "KodiYetram (Temple Flag Hoisting ceremony on Day 1)",
        "Pattabhishekam (Coronation of Goddess Meenakshi as Queen of Madurai)",
        "Thirukalyanam (Grand Celestial Divine Wedding inside the Temple)",
        "Ther Thiruvizha (Mammoth 80-foot Wooden Chariot Procession around Masi Streets)",
        "Alagar Aatril Iranguthal (Grand dawn entry into river Vaigai at Goripalayam)"
      ],
      importantDatesDescription: "Processions span 12 primary days; the Thirukalyanam and River Entry are the most spectacular peak dates.",
      processionsAndRituals: [
        "Lord Kallazhagar riding on a jewel-encrusted Golden Horse (Thanga Kuthirai)",
        "Devotees spraying scented holy water using traditional leather bags (Thol Bag)",
        "Traditional folk arts: Karagattam, Thappattam, and Oyilattam along procession paths"
      ],
      bestPlacesToExperience: [
        "North Masi Street for the Chariot Car (Ther) Festival",
        "Albert Victor / Goripalayam Bridge for the sunrise Vaigai River Entry",
        "Alagar Kovil foothills for the departure ceremony"
      ],
      travelTips: [
        "Book accommodations in Madurai at least 4-6 weeks in advance as hotels fill up completely.",
        "Wear breathable cotton clothes and comfortable footwear; expect dense festive crowds.",
        "Stay hydrated at the free community neer-moru (spiced buttermilk) pandals set up along all streets.",
        "Combine your visit with evening street food trails at Simmakkal & West Masi Street."
      ]
    },
    tags: ["Temple Festival", "Cultural Heritage", "Madurai", "Vaigai", "Chithirai", "Free Event"],
    featured: true
  },

  {
    id: "evt-christmas-south-tn",
    slug: "christmas-south-tamil-nadu",
    title: "Christmas in South Tamil Nadu (Nagercoil & Kanyakumari)",
    shortDescription: "Destination seasonal travel experience: fairy-lit cathedral streets, midnight carols, plum cakes, and coastal festive cheer.",
    fullDescription: "Southern Tamil Nadu — encompassing Nagercoil, Kanyakumari, Marthandam, and Colachel — lights up for Christmas. Centuries-old gothic churches glow with elaborate lighting installations, towering illuminated stars hang from every doorway, street bazaars brim with traditional plum cakes, and sea-breeze carol walks welcome travelers.",
    category: "seasonal",
    categoryLabel: "Seasonal Celebrations",
    categoryIcon: "🎄",
    accessType: "FREE",
    status: "APPROVED",
    ...christmasDates(),
    timeText: "",
    isAllDay: true,
    locationName: "Nagercoil, Kanyakumari, Marthandam & Colachel",
    district: "Kanniyakumari",
    districtSlug: "kanniyakumari",
    latitude: 8.1833,
    longitude: 77.4119,
    address: "St. Xavier's Cathedral (Kottar) & coastal towns across Kanniyakumari District",
    isFree: true,
    priceDisplay: "Free",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/thumb/5/56/Christmas_Light_Decoration_at_CSI_Home_Church%2C_Nagercoil.jpg/1280px-Christmas_Light_Decoration_at_CSI_Home_Church%2C_Nagercoil.jpg",
    isExploreTnVerified: false,
    seasonal: {
      seasonLabel: "December",
      regionCovered: "Nagercoil, Kanyakumari, Marthandam, Colachel, Kottar",
      festiveStreetsAndChurches: [
        "St. Xavier's Cathedral, Kottar (historic 1600s cathedral with midnight carols)",
        "Our Lady of Ransom Church, Kanyakumari (illuminated seaside gothic spire)",
        "Assisi Cathedral, Nagercoil town center light displays",
        "Marthandam Star Bazaar & illuminated avenues"
      ],
      localFoodHighlights: [
        "Authentic wood-fired southern plum cakes and grape wine",
        "Banana chips & spicy Nanjil-style seafood delicacies",
        "Fresh filter coffee and evening festive snacks along Vadasery"
      ],
      culturalPrograms: [
        "Choral musical nights featuring classical Tamil & English hymns",
        "Community nativity crib exhibitions in every residential precinct",
        "Year-end seaside candle processions along coastal Colachel"
      ],
      travelRecommendations: [
        "Base yourself in Nagercoil or Kanyakumari town for easy evening access to illuminated churches.",
        "Visit during early evening (6:00 PM - 9:30 PM) when all light installations are switched on.",
        "Take a scenic day drive to Padmanabhapuram Palace, Mathur Aqueduct, and sunset at Kanyakumari Cape."
      ]
    },
    tags: ["Christmas", "Seasonal Experience", "Kanyakumari", "Nagercoil", "Heritage Churches", "Winter Travel"],
    featured: true
  },

  {
    id: "evt-karthigai-deepam",
    slug: "thiruvannamalai-karthigai-deepam",
    title: "Thiruvannamalai Maha Karthigai Deepam",
    shortDescription: "The monumental beacon festival where a colossal sacred flame is lit atop the 2,668-foot holy Annamalai hill.",
    fullDescription: "One of the most awe-inspiring spiritual spectacles of South India, Karthigai Deepam represents the Cosmic Fire element (Agni Sthalam). On the full moon evening, a giant copper cauldron filled with tons of pure ghee and camphor is ignited atop Mount Arunachala. The immense holy flame is visible for over 30 kilometers across the plains, while millions of pilgrims undertake the sacred 14-kilometer barefoot Girivalam walk around the mountain.",
    category: "festivals",
    categoryLabel: "Tamil Nadu Festival",
    categoryIcon: "🪔",
    accessType: "FREE",
    status: "APPROVED",
    startDate: "",
    timeText: "",
    isAllDay: true,
    locationName: "Arulmigu Arunachaleswarar Temple & Mount Arunachala",
    district: "Tiruvannamalai",
    districtSlug: "tiruvannamalai",
    destinationPlaceSlug: "arunachaleswarar-temple",
    latitude: 12.2319,
    longitude: 79.0677,
    address: "Arunachaleswarar Temple & Girivalam Path, Tiruvannamalai 606601",
    isFree: true,
    priceDisplay: "Free",
    coverImage: "https://upload.wikimedia.org/wikipedia/commons/b/b5/Thiruvannamalai_Maha_Karthigai_Deepam_%285200919082%29.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail_unscaled",
    isExploreTnVerified: false,
    festival: {
      festivalName: "Maha Karthigai Deepam Festival",
      typicalMonth: "November – December (Tamil month of Karthigai)",
      typicalSeason: "Early Winter / Karthigai",
      annualRecurring: true,
      dateStatus: "APPROXIMATE_MONTH",
      history: "Celebrated for more than 2,000 years, documented in ancient Sangam literature like Ahananuru and the works of Saiva saints (Thevaram).",
      culturalSignificance: "Celebration of light conquering darkness, ego surrender, and the primordial cosmic pillar of fire.",
      religiousContext: "Lord Shiva manifesting as Arunachala, the fiery mountain of wisdom.",
      majorActivities: [
        "Bharani Deepam dawn lighting inside the sanctum sanctorum",
        "Maha Deepam evening flame lighting atop the 2,668ft mountain peak",
        "14-kilometer barefoot circumambulation (Girivalam) around Arunachala hill",
        "Temple chariot processions carrying the Panchamurthis through the temple car streets"
      ],
      bestPlacesToExperience: [
        "Temple East Raja Gopuram courtyard for the simultaneous Deepam sighting",
        "Girivalam path (near Surya Lingam or Kubera Lingam) for clear mountain views",
        "Quiet hill overlooks during the evening dusk"
      ],
      travelTips: [
        "Arrive two days prior or use public transport, as district traffic is regulated 10km away on the main Deepam day.",
        "Ensure comfortable slip-on footwear if walking the 14km Girivalam barefoot.",
        "Respect temple photography guidelines and queue procedures."
      ]
    },
    tags: ["Karthigai Deepam", "Tiruvannamalai", "Girivalam", "Festival", "Temple Heritage"],
    featured: true
  },
];

export const FESTIVAL_CALENDAR_MONTHS: FestivalCalendarMonth[] = [
  {
    monthIndex: 1,
    monthName: "January",
    tamilMonth: "Thai (தை)",
    seasonName: "Harvest Season & Winter Cool",
    description: "The season of thanksgiving to nature and sun. Streets glow with intricate rice-flour Kolams and bubbling sweet Pongal pots.",
    featuredFestivals: ["Pongal Harvest Festival", "Alanganallur Jallikattu", "Thiruvaiyaru Thyagaraja Aradhana", "Mamallapuram Dance Festival"]
  },
  {
    monthIndex: 2,
    monthName: "February",
    tamilMonth: "Maasi (மாசி)",
    seasonName: "Pleasant Temple Festival Season",
    description: "Holy river dips and village temple processions under mild pleasant weather across Kaveri delta and southern districts.",
    featuredFestivals: ["Maasi Magam Coastal Dips", "Papanasam Temple Teppam", "Kumbakonam Mahamaham Tank Rituals"]
  },
  {
    monthIndex: 3,
    monthName: "March",
    tamilMonth: "Panguni (பங்குனி)",
    seasonName: "Spring & Celestial Weddings",
    description: "The full moon of Panguni marks divine temple celestial weddings across all major Shiva and Murugan abodes.",
    featuredFestivals: ["Panguni Uthiram Celebrations", "Mylapore Kapaleeshwarar Arupathumoovar", "Thiruchendur Temple Fest"]
  },
  {
    monthIndex: 4,
    monthName: "April",
    tamilMonth: "Chithirai (சித்திரை)",
    seasonName: "Tamil New Year & Grand Feasts",
    description: "The onset of the Tamil New Year (Puthandu). Mango pachadi and the grandest city celebrations in Madurai.",
    featuredFestivals: ["Tamil New Year (Puthandu)", "Madurai Chithirai Peruvizha", "Chariot Car Fest of Tiruvarur"]
  },
  {
    monthIndex: 5,
    monthName: "May",
    tamilMonth: "Vaikasi (வைகாசி)",
    seasonName: "Hill Station Escapes & Summer Fairs",
    description: "When the plains heat up, hill stations come alive with flower shows, fruit festivals, and Murugan Visakam celebrations.",
    featuredFestivals: ["Ooty Botanical Flower Show", "Kodaikanal Summer Festival & Boat Pageant", "Vaikasi Visakam in Tiruchendur"]
  },
  {
    monthIndex: 6,
    monthName: "June",
    tamilMonth: "Aani (ஆனி)",
    seasonName: "Monsoon Arrival & Temple Chariots",
    description: "Chidambaram Nataraja Temple witnesses cosmic dance abhishekam while the Southwest monsoon refreshes the Ghats.",
    featuredFestivals: ["Aani Thirumanjanam in Chidambaram", "Srivilliputhur Andal Chariot Car Festival"]
  },
  {
    monthIndex: 7,
    monthName: "July",
    tamilMonth: "Aadi (ஆடி)",
    seasonName: "Aadi Monsoon Rivers & Goddess Worship",
    description: "Aadi honors water, monsoons, and Mother Nature. River banks brim with offerings and Amman temples distribute sacred Kool.",
    featuredFestivals: ["Aadi Perukku along Kaveri River", "Aadi Pooram Festivities", "Courtallam Monsoon Waterfalls Fete"]
  },
  {
    monthIndex: 8,
    monthName: "August",
    tamilMonth: "Aavani (ஆவணி)",
    seasonName: "Early Harvest & Krishna Jayanthi",
    description: "Cultural dances, Avani Moolam celebrations in Madurai, and traditional pottery making in rural hamlets.",
    featuredFestivals: ["Aavani Moolam Festival in Madurai", "Gokulashtami Village Feasts", "Velankanni Feast Flag Hoisting"]
  },
  {
    monthIndex: 9,
    monthName: "September",
    tamilMonth: "Purattasi (புரட்டாசி)",
    seasonName: "Autumn & Sacred Saturdays",
    description: "Devotees observe vegetarian fasting honoring Lord Vishnu, while coastal Velankanni celebrates its grand annual feast.",
    featuredFestivals: ["Velankanni Basilica Annual Feast", "Purattasi Saturdays in Srirangam", "Vinayagar Chaturthi Celebrations"]
  },
  {
    monthIndex: 10,
    monthName: "October",
    tamilMonth: "Aippasi (ஐப்பசி)",
    seasonName: "Navarathri & Golu Displays",
    description: "Homes showcase 9-tier doll arrangements (Golu). Classical music concerts echo across temple mandapams.",
    featuredFestivals: ["Navarathri & Saraswathi Pooja Golu", "Kulasekharapatnam Dussehra Carnival", "Thanjavur Annabhishekam"]
  },
  {
    monthIndex: 11,
    monthName: "November",
    tamilMonth: "Karthigai (கார்த்திகை)",
    seasonName: "Festival of Lights & Deepam",
    description: "Every Tamil doorstep glows with clay oil lamps. Mount Arunachala lights the celestial Maha Deepam flame.",
    featuredFestivals: ["Deepavali Celebrations", "Thiruvannamalai Maha Karthigai Deepam", "Karthigai Vilakkidu in Chettinad"]
  },
  {
    monthIndex: 12,
    monthName: "December",
    tamilMonth: "Margazhi (மார்கழி)",
    seasonName: "Music Season & Christmas Lights",
    description: "World-renowned Madras Music Season fills sabhas with Carnatic music, while southern coastal towns celebrate Christmas in grand style.",
    featuredFestivals: ["Madras Margazhi Music & Dance Festival", "Vaikunta Ekadasi in Srirangam", "Christmas in Nagercoil & Kanyakumari"]
  }
];

import { supabase } from "../supabase-client";

// Global Realtime Bus for Events
const eventsChannel = typeof window !== "undefined"
  ? supabase.channel("exploretn_events_bus", { config: { broadcast: { self: false } } })
  : null;

if (eventsChannel) {
  eventsChannel
    .on("broadcast", { event: "event_sync" }, (payload) => {
      if (payload["payload"]) {
        const { customEvents, deletedIds } = payload["payload"];
        if (Array.isArray(customEvents)) {
          localStorage.setItem("etn_custom_events", JSON.stringify(customEvents));
        }
        if (Array.isArray(deletedIds)) {
          localStorage.setItem("etn_deleted_event_ids", JSON.stringify(deletedIds));
        }
        window.dispatchEvent(new CustomEvent("etn_events_updated"));
      }
    })
    .subscribe();
}

// Fetch latest events from Supabase Cloud
export async function syncEventsFromCloud(): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    const { data, error } = await supabase
      .from("place_suggestions")
      .select("description")
      .eq("category", "GLOBAL_EVENT_REGISTRY")
      .maybeSingle();

    if (!error && data?.description) {
      const parsed = JSON.parse(data.description);
      if (parsed.events && Array.isArray(parsed.events)) {
        localStorage.setItem("etn_custom_events", JSON.stringify(parsed.events));
      }
      if (parsed.deletedIds && Array.isArray(parsed.deletedIds)) {
        localStorage.setItem("etn_deleted_event_ids", JSON.stringify(parsed.deletedIds));
      }
      window.dispatchEvent(new CustomEvent("etn_events_updated"));
    }
  } catch (err) {
    console.warn("[Cloud Event Sync] Notice:", err);
  }
}

if (typeof window !== "undefined") {
  syncEventsFromCloud();
}

export function getEventsList(): ExploreTNEvent[] {
  if (typeof window === "undefined") return EXPLORE_TN_EVENTS;
  try {
    const deletedRaw = localStorage.getItem("etn_deleted_event_ids");
    const deletedIds: string[] = deletedRaw ? JSON.parse(deletedRaw) : [];

    const customRaw = localStorage.getItem("etn_custom_events");
    const custom: ExploreTNEvent[] = customRaw ? JSON.parse(customRaw) : [];

    const combined = [...custom, ...EXPLORE_TN_EVENTS];
    return combined.filter((e) => !deletedIds.includes(e.id) && isListed(e));
  } catch {
    /* ignore localStorage parse error */
  }
  return EXPLORE_TN_EVENTS;
}

/** A yearly festival whose date for the next year nobody has confirmed. */
export const isYearly = (e: ExploreTNEvent) => !e.startDate;

export const hasEnded = (e: ExploreTNEvent) =>
  !isYearly(e) && new Date(endOf(e)).getTime() < Date.now();

/** A plain date lasts until midnight in India. */
const endOf = (e: ExploreTNEvent) => {
  const end = e.endDate || e.startDate;
  return end.includes("T") ? end : `${end}T23:59:59+05:30`;
};

function formatWhen(iso: string, lang: "en" | "ta"): string {
  const timed = iso.includes("T");
  const d = new Date(timed ? iso : `${iso}T00:00:00+05:30`);
  if (Number.isNaN(d.getTime())) return "";
  const options = { timeZone: "Asia/Kolkata" } as const;
  const parts = new Intl.DateTimeFormat(lang === "ta" ? "ta-IN" : "en-IN", {
    ...options,
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const date = `${get("weekday")}, ${get("day")} ${get("month")} ${get("year")}`;
  if (!timed) return date;
  const time = d.toLocaleTimeString(lang === "ta" ? "ta-IN" : "en-IN", {
    ...options,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${date} · ${lang === "ta" ? time : time.toUpperCase()}`;
}

/** "Sat, 15 Nov 2026 · 5:30 AM", a range for longer events, or the usual months when the date moves every year. */
export function eventDateLabel(e: ExploreTNEvent, lang: "en" | "ta" = "en"): string {
  if (isYearly(e)) {
    const month = e.festival?.typicalMonth ?? e.seasonal?.seasonLabel;
    const varies = lang === "ta" ? "தேதி ஆண்டுதோறும் மாறும்" : "Dates vary each year";
    return month ? `${varies} · ${lang === "ta" ? (taText(month) ?? month) : month}` : varies;
  }
  const start = formatWhen(e.startDate, lang);
  return e.endDate && e.endDate !== e.startDate
    ? `${start} – ${formatWhen(e.endDate, lang)}`
    : start;
}

/**
 * TODO (owner's decision): ExploreTN is free and takes no bookings, so paid group trips are hidden. Set
 * VITE_SHOW_PAID_TRIPS=true to list them again, or remove them for good.
 */
const SHOW_PAID_TRIPS = import.meta.env?.["VITE_SHOW_PAID_TRIPS"] === "true";
const isListed = (e: ExploreTNEvent) =>
  SHOW_PAID_TRIPS || !(e.groupTrip || e.accessType === "GROUP_TRIP" || e.category === "trips");

const startTime = (e: ExploreTNEvent) => (isYearly(e) ? Infinity : new Date(e.startDate).getTime());

/** Soonest first. Festivals without a confirmed date come last. */
export const byStart = (a: ExploreTNEvent, b: ExploreTNEvent) =>
  startTime(a) === startTime(b) ? 0 : startTime(a) - startTime(b);

/** Events a visitor can still go to. */
export const getUpcomingEvents = () =>
  getEventsList()
    .filter((e) => !hasEnded(e))
    .sort(byStart);

/** Events that are over, most recent first. */
export const getPastEvents = () =>
  getEventsList()
    .filter(hasEnded)
    .sort((a, b) => byStart(b, a));

export const eventPlace = (e: ExploreTNEvent) =>
  e.district ? `${e.locationName}, ${e.district} District` : e.locationName;

export function getEventBySlug(slug: string): ExploreTNEvent | undefined {
  const all = getEventsList();
  return all.find((e) => e.slug === slug || e.id === slug);
}

/** Staff events live in the cloud, so a shared link has to look there when this browser hasn't synced yet. */
export async function findEvent(slug: string): Promise<ExploreTNEvent | undefined> {
  const local = getEventBySlug(slug);
  if (local) return local;
  try {
    const { data } = await supabase
      .from("place_suggestions")
      .select("description")
      .eq("category", "GLOBAL_EVENT_REGISTRY")
      .maybeSingle();
    const cloud: ExploreTNEvent[] = data?.description ? (JSON.parse(data.description).events ?? []) : [];
    return cloud.find((e) => (e.slug === slug || e.id === slug) && isListed(e));
  } catch {
    return undefined;
  }
}

export function getEventsForDistrict(districtNameOrSlug: string): ExploreTNEvent[] {
  const norm = districtNameOrSlug.toLowerCase().trim();
  const all = getUpcomingEvents();
  return all.filter((e) => 
    e.district.toLowerCase() === norm || 
    (e.districtSlug && e.districtSlug.toLowerCase() === norm)
  );
}

export function getEventsForPlaceSlug(placeSlug: string): ExploreTNEvent[] {
  const norm = placeSlug.toLowerCase().trim();
  const all = getUpcomingEvents();
  return all.filter((e) => 
    e.destinationPlaceSlug?.toLowerCase() === norm ||
    e.districtSlug?.toLowerCase() === norm
  );
}
