import type { GuideSource, HillGuide } from "./types";

const CHECKED = "2026-12-22";
const wiki = (title: string): GuideSource => ({
  label: `Wikipedia: ${title.replace(/_/g, " ")}`,
  url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
});
const rain = (slug: string): GuideSource => ({
  label: "Climate-Data.org: average rainfall",
  url: `https://en.climate-data.org/asia/india/tamil-nadu/${slug}/`,
});
const EPASS = "https://www.tnepass.tn.gov.in/home";
const TREKS: GuideSource = {
  label: "Trek Tamil Nadu (Forest Department)",
  url: "https://trektamilnadu.com/",
};
const WOMEN: GuideSource[] = [
  { label: "Women Helpline 181, Tamil Nadu", url: "https://whl.tnsw.in" },
  {
    label: "TN Police: All Women Police Stations",
    url: "https://eservices.tnpolice.gov.in/CCTNSNICSDC/WomensHelpline",
  },
  {
    label: "Kaaval Uthavi SOS app",
    url: "https://play.google.com/store/apps/details?id=com.amtexsystems.kaavaluthavi",
  },
];
const PINK: GuideSource = {
  label: "The Hindu: Pink Patrol in the Nilgiris",
  url: "https://www.thehindu.com/news/cities/Coimbatore/pink-patrol-launched-in-the-nilgiris-to-assist-women-and-children-in-public-spaces/article70130636.ece",
};
const NILGIRI_EPASS: GuideSource = {
  label: "Discover Nilgiris: e-pass guide",
  url: "https://discovernilgiris.com/nilgiris-e-pass/",
};
const COONOOR_ROAD: GuideSource = {
  label: "Discover Nilgiris: Coonoor ghat road reopens",
  url: "https://discovernilgiris.com/news/coonoor-ghat-road-reopens/",
};
const NILGIRI_SHOPS: GuideSource[] = [
  {
    label: "IndiaGo: Ooty and Coonoor souvenirs",
    url: "https://indiago.app/en/ooty-coonoor/souvenirs",
  },
  {
    label: "IndiaGo: Ooty and Coonoor markets",
    url: "https://indiago.app/en/ooty-coonoor/markets",
  },
];

const COMMON_CONTACTS = [
  { label: "Emergency", phone: "112" },
  { label: "Women Helpline (24 hours)", phone: "181" },
  { label: "Police", phone: "100" },
  { label: "Ambulance", phone: "108" },
  { label: "Tourist helpline", phone: "1363" },
];
const SOS_APP =
  "Install the Tamil Nadu Police app Kaaval Uthavi before you travel. It has an SOS button that shares your location with the police.";
const NO_SCORE = "No official safety score is published for this town, so we do not show one.";
const AIR =
  "These are live model estimates for the town, not readings from a roadside sensor. Air near busy junctions and ghat roads can be worse at peak hours.";
const NILGIRI_EPASS_NOTICE = {
  title: "E-pass needed",
  text: "Every vehicle not registered in the Nilgiris (TN-43), bikes included, needs a free e-pass. In April to June only 6,000 vehicles a day are let in on weekdays and 8,000 on weekends.",
  url: EPASS,
};
const COONOOR_NOTICE = {
  title: "Coonoor ghat road: limited opening",
  text: "Reopened on 3 December 2026 for light vehicles going up only, 7 am to 5 pm. Use the Kotagiri road to go down. It closes in heavy rain.",
  url: COONOOR_ROAD.url,
};
const PLASTIC_NOTICE = {
  title: "Plastic ban",
  text: "Plastic carry bags are banned in the Nilgiris. Bring a cloth bag and a refillable bottle.",
};
const PINK_PATROL =
  "The Nilgiris police run a Pink Patrol of women officers in Udhagamandalam, Coonoor, Kotagiri and Gudalur, 8–11 am and 3–7 pm.";

export const HILL_GUIDES: HillGuide[] = [
  {
    kind: "hill",
    slug: "ooty",
    aliases: ["udhagamandalam", "ooty-town", "ootacamund"],
    name: "Ooty",
    where: "Udhagamandalam, The Nilgiris",
    lat: 11.4102,
    lng: 76.695,
    photo: "Ooty_Lake_in_Tamil_Nadu_04",
    summary:
      "The best known hill station in Tamil Nadu, at 2,240 m in the Nilgiris. Come for the lake, the gardens, the mountain train and the cold mornings.",
    checked: CHECKED,
    facts: [
      { label: "Height", value: "2,240 m" },
      { label: "Summer", value: "About 10–25 °C" },
      { label: "Winter", value: "About 0–21 °C" },
      { label: "Highest point nearby", value: "Doddabetta, 2,623 m" },
    ],
    history: [
      "The Nilgiris are the home of the Toda, Kota and other hill peoples. The British collector John Sullivan came up in 1819 and started the town. A sanatorium followed in 1827.",
      "Ooty became the summer capital of the Madras Presidency and a municipality in 1866.",
    ],
    bestTime: {
      summary:
        "December to May has the least rain. April and May are pleasant but the most crowded. For quiet and clear views choose January to March.",
      months: [1, 2, 3, 4, 5, 12],
      seasons: [
        {
          title: "December to February: cold and clear",
          text: "Days near 20 °C and nights that can touch 0 °C. Frost forms at dawn.",
        },
        {
          title: "March to May: mild, peak season",
          text: "Highs of about 23 °C. Summer festival crowds and vehicle limits.",
        },
        {
          title: "June to September: monsoon",
          text: "Waterfalls are full, with mist and frequent rain.",
        },
        {
          title: "October and November: second season",
          text: "Green hills, but some of the heaviest rain and holiday traffic.",
        },
      ],
      rainMm: [24, 27, 49, 92, 171, 209, 206, 186, 146, 207, 139, 58],
    },
    notices: [
      NILGIRI_EPASS_NOTICE,
      COONOOR_NOTICE,
      {
        title: "Kalhatti ghat (from Masinagudi)",
        text: "Visitors can now use this steep road with an e-pass: 200 vehicles on weekdays and 500 on weekends, going up only, 10 am to 4 pm.",
        url: "https://www.newindianexpress.com/states/tamil-nadu/2026/Dec/01/e-pass-system-introduced-on-masinagudi-kalhatti-ghat-road",
      },
      PLASTIC_NOTICE,
    ],
    traffic: [
      "Heaviest in April and May, on long weekends and in the October holidays. In October 2026 the Gudalur road was badly jammed in the holiday season.",
      "Reach the checkpost early in the day and avoid Saturday morning and Sunday evening.",
      "In town, park once and use an auto or a local bus. Commercial Road and Charring Cross are the main shopping streets, so expect slow traffic there.",
    ],
    safety: {
      local: [
        PINK_PATROL,
        "The district has about 3,210 public CCTV cameras. Police say property crime fell from 71 cases to 59 in 2025.",
        "After dark, keep to the main market and lit roads. Viewpoints and forest roads empty quickly after sunset.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: [
        { label: "All Women Police Station, Ooty", phone: "0423-2223820" },
        ...COMMON_CONTACTS,
        { label: "Tourist office, Ooty", phone: "0423-2443977" },
      ],
    },
    air: AIR,
    gettingThere: [
      {
        label: "By mountain train",
        value: "Mettupalayam 7:10 am, Ooty 11:55 am. Returns at 2:00 pm. Book early on IRCTC.",
      },
      { label: "By road", value: "From Coimbatore through Mettupalayam and Kotagiri or Coonoor" },
      { label: "Nearest airport", value: "Coimbatore" },
      { label: "Checkposts", value: "Kallar, Kunjapanai, Masinagudi, Mel Gudalur, Geddai" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Pykara Falls",
          text: "Two drops of 55 m and 61 m on the Pykara river, 19 km from town. Fullest after the monsoon.",
          timings: "About 8:30 am – 5:00 pm, confirm locally",
          photo: "The_Pykara_Waterfalls",
        },
        {
          name: "Kalhatti Falls",
          text: "A waterfall on the steep Kalhatti road towards Masinagudi. Check the road rules above before you go.",
        },
      ],
      trekking: [
        {
          name: "Cairn Hill",
          text: "Easy, 3 km, about 2 hours through old forest near town.",
          fee: "₹649",
        },
        {
          name: "Parsons Valley to Mukurthi hut",
          text: "Tough, 20 km in high shola and grassland.",
          fee: "₹1,599",
        },
        { name: "Avalanche to Kolaribetta", text: "Moderate, 11 km." },
        { name: "Avalanche to Devarbetta", text: "Tough, 13 km.", fee: "₹2,699" },
        {
          name: "Needle Rock",
          text: "Also called Soochimalai. A viewpoint near Gudalur that you reach on foot.",
          photo: "Needle_Rock_View_Point",
        },
      ],
      viewpoints: [
        {
          name: "Doddabetta Peak",
          text: "The highest point in the Nilgiris at 2,623 m, about 10 km from town. Go early, before the clouds come in.",
          photo: "Doddabetta-WUS06030",
        },
        {
          name: "Wenlock Downs (9th Mile)",
          text: "Open rolling grassland on the Gudalur road, seen in many films.",
          photo: "Wenlock_Downs-WUS06098",
        },
      ],
      lakes: [
        {
          name: "Ooty Lake",
          text: "The 65-acre lake made in 1824, with boating and stalls. The busiest spot in town.",
          photo: "Ooty_Lake_in_Tamil_Nadu_04",
        },
        {
          name: "Pykara Lake",
          text: "A quieter lake with a boat house, near the falls.",
          photo: "Boat_Pykara_Lake_Nilgiris_Aug25",
        },
        {
          name: "Avalanche Lake",
          text: "A lake in protected forest 28 km from Ooty. Entry is controlled by the Forest Department.",
          photo: "Avalanche_lake_ooty_1",
        },
        {
          name: "Emerald Lake",
          text: "A calm reservoir with tea slopes around it, good for birds.",
          photo: "Emerald_Lake_Nilgiris",
        },
      ],
      gardens: [
        {
          name: "Government Botanical Garden",
          text: "51 acres laid out in the 1840s, and the home of the summer flower show.",
          timings: "About 7:00 am – 6:30 pm",
          fee: "Listings disagree on the fee, confirm at the gate",
          photo: "Botanical_Gardens_-_Ootacamund_(Ooty)_-_India_03",
        },
        {
          name: "Government Rose Garden",
          text: "More than 20,000 rose plants of about 2,800 kinds on 10 acres. Best in April and May.",
          timings: "About 7:00 am – 6:30 pm",
          fee: "About ₹30 adult, ₹15 child",
          photo: "Government_Rose_Garden,_Ooty",
        },
      ],
      culture: [
        {
          name: "Nilgiri Mountain Railway",
          text: "The UNESCO-listed toy train climbs through tunnels and tea estates. Seats sell out, so book on IRCTC.",
          photo: "NMR_train_at_Ketti",
        },
        {
          name: "Tribal Museum",
          text: "Objects and photographs from the tribal peoples of Tamil Nadu and the Andaman and Nicobar Islands. About 10 km from town.",
        },
      ],
      wildlife: [
        {
          name: "Mudumalai Tiger Reserve",
          text: "Elephants, deer, gaur and sometimes a tiger, 31 km away. Use only the official safari vehicles.",
          photo: "Elephant_Female_and_Calf_Mudumalai",
        },
        {
          name: "Frost at dawn",
          text: "From mid-December to January the grass turns white between 6:00 and 7:30 am. Try the Botanical Garden or view Thalaikundha from the road.",
        },
      ],
      food: [
        {
          name: "Homemade chocolate",
          text: "An Ooty tradition. King Star has made it since 1942 and Moddy's since 1951.",
        },
        {
          name: "Ooty varkey",
          text: "A crisp layered biscuit with its own GI tag. Best with hot tea.",
        },
        {
          name: "Nilgiri tea",
          text: "Fresh, bright tea with a GI tag. Tea factories let you taste and buy.",
        },
      ],
      shopping: [
        {
          name: "Toda embroidery",
          text: "Red and black hand embroidery on white cloth, with a GI tag. Buy from Shalom or the Green Shop so that the makers are paid.",
        },
        {
          name: "Municipal Market",
          text: "Vegetables, spices, varkey and eucalyptus oil at local prices.",
        },
        { name: "Tibetan Market", text: "Woollens, caps and gloves if you did not pack enough." },
        {
          name: "Wild honey and oils",
          text: "Look for the Green Shop or Last Forest for forest honey and eucalyptus oil.",
        },
      ],
    },
    tips: [
      "Pack a warm jacket for every month. Nights are cold even in May.",
      "Two nights are the minimum. Keep one day for town and one for Pykara or Coonoor.",
      "Carry cash. Mobile signal is weak on forest roads.",
      "Save your e-pass on your phone before you lose signal.",
    ],
    sources: [
      wiki("Ooty"),
      {
        label: "Nilgiris district: places of interest",
        url: "https://nilgiris.nic.in/places-of-interest/",
      },
      NILGIRI_EPASS,
      COONOOR_ROAD,
      {
        label: "New Indian Express: Kalhatti ghat e-pass",
        url: "https://www.newindianexpress.com/states/tamil-nadu/2026/Dec/01/e-pass-system-introduced-on-masinagudi-kalhatti-ghat-road",
      },
      {
        label: "Onmanorama: Ooty traffic, October 2026",
        url: "https://www.onmanorama.com/news/kerala/2026/10/05/ooty-faces-severe-traffic-jams-amidst-tourist-surge.html",
      },
      {
        label: "Discover Nilgiris: frost in Ooty",
        url: "https://discovernilgiris.com/news/frost-in-ooty/",
      },
      {
        label: "FlightGPT: toy train booking guide",
        url: "https://flightgpt.in/blog/ooty-toy-train-booking-guide",
      },
      {
        label: "OotyMade: Rose Garden fee and timings",
        url: "https://ootymade.com/pages/ooty-rose-garden-entry-fee-timings-guide",
      },
      ...NILGIRI_SHOPS,
      TREKS,
      PINK,
      {
        label: "The Hindu: Nilgiris crime figures 2025",
        url: "https://www.thehindu.com/news/cities/Coimbatore/property-crimes-drop-by-17-in-nilgiris-in-2025-police/article70582380.ece",
      },
      ...WOMEN,
      rain("ooty-24046"),
    ],
  },
  {
    kind: "hill",
    slug: "kodaikanal",
    aliases: ["kodaikanal-town", "kodai"],
    name: "Kodaikanal",
    where: "Palani Hills, Dindigul district",
    lat: 10.2381,
    lng: 77.4892,
    photo: "Boating_in_Kodaikanal_Lake_with_Mist",
    summary:
      'The "Princess of Hill Stations", at 2,225 m in the Palani Hills. It is known for its star-shaped lake, misty cliffs, pine forest and the Kurinji flower.',
    checked: CHECKED,
    facts: [
      { label: "Height", value: "2,225 m" },
      { label: "Founded", value: "1845" },
      { label: "Lake", value: "Made in 1863, 5 km around" },
      { label: "Kurinji bloom", value: "Once every 12 years" },
    ],
    history: [
      "The Palani Hills appear in Tamil Sangam poems as the land of the Kurinji flower. The hill station began in 1845 as an escape from heat and disease in the plains.",
      "The lake was made in 1863 and Coaker's Walk was cut in 1872. The observatory opened in 1901, and the road up was finished in 1914.",
    ],
    bestTime: {
      summary:
        "January to March is the driest time, with clear views. April and May are the busiest months. October has the heaviest rain.",
      months: [1, 2, 3, 4, 5],
      seasons: [
        {
          title: "December to February: cold",
          text: "Cold nights, thin crowds after New Year and clear mornings.",
        },
        {
          title: "March to May: peak season",
          text: "Pleasant days. Expect one-way roads and queues.",
        },
        {
          title: "June to September: green and wet",
          text: "Regular rain and mist. Waterfalls are strong.",
        },
        {
          title: "October and November: heaviest rain",
          text: "October is the wettest month. Check the state of the ghat road before you leave.",
        },
      ],
      rainMm: [51, 53, 88, 192, 301, 256, 264, 296, 314, 374, 294, 147],
    },
    notices: [
      {
        title: "E-pass needed",
        text: "Vehicles from outside need an e-pass, and the number let in each day is capped in the busy season.",
        url: EPASS,
      },
      {
        title: "Long vehicles barred",
        text: "From 1 December 2026, vehicles over 12 m long are not allowed on six roads to Kodaikanal. Check this if you are coming by a big coach.",
        url: "https://deccanchronicle.com/amp/southern-states/tamil-nadu/vehicles-over-12-metres-barred-from-kodaikanal-2010056",
      },
      {
        title: "Plastic ban",
        text: "Plastic water bottles under 5 litres are banned. Bring your own bottle.",
      },
    ],
    traffic: [
      "Heaviest in April and May and on long weekends. Police make some roads one-way in summer.",
      "The lake area and the 12-Mile Road get blocked by late morning. Do the forest spots at 9 am and the lake in the evening.",
      "The ghat road from Batlagundu is about 60 km of bends. Drive it in daylight.",
    ],
    safety: {
      local: [
        "Kodaikanal has a tourism police unit and tourist patrol motorcycles, started in 2022.",
        "Coaker's Walk, the lake and the main bazaar have people around through the day. Avoid Vattakanal trails and forest roads alone or after dark.",
        "The local hospital does not handle complex surgery. Madurai is about 120 km away, so carry your medicines.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: [
        { label: "All Women Police Station, Kodaikanal", phone: "04542-241225" },
        ...COMMON_CONTACTS,
      ],
    },
    air: AIR,
    gettingThere: [
      { label: "From Batlagundu", value: "60 km" },
      { label: "From Palani", value: "65 km" },
      { label: "From Dindigul", value: "80 km" },
      { label: "From Madurai", value: "120 km, nearest airport" },
      { label: "Nearest railway station", value: "Kodaikanal Road" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Silver Cascade Falls",
          text: "Right beside the ghat road before you reach town, so it is an easy stop.",
          photo: "The_Silver_Cascade",
        },
        {
          name: "Bear Shola Falls",
          text: "A waterfall in the forest, about 3 km from town. The flow depends on the rain.",
          photo: "Kodaikanal_Bear_Shola_Falls",
        },
        {
          name: "Thalaiyar (Rat Tail) Falls",
          text: "A tall, thin waterfall that you see from the ghat road.",
          photo: "Rattail_falls",
        },
        {
          name: "Kumbakkarai Falls",
          text: "At the foot of the hills, 9 km from Periyakulam.",
          timings: "8:00 am – 4:00 pm",
          fee: "₹30",
        },
      ],
      trekking: [
        {
          name: "Kodaikanal to Vellagavi",
          text: "Moderate, 10 km, down to a village on the old path from the plains.",
        },
        {
          name: "Kumbakkarai to Kodaikanal through Vellagavi",
          text: "Tough, 14 km climb from the plains.",
        },
        { name: "Observatory to Gundar Zero Point", text: "Easy, 10 km, about 4 hours." },
        {
          name: "Dolphin's Nose, Vattakanal",
          text: "A walk down to a rock that sticks out over the valley. The edge has no railing, so keep back.",
          photo: "Dolphin_Nose,_Kodaikanal",
        },
      ],
      viewpoints: [
        {
          name: "Coaker's Walk",
          text: "A paved path along the edge of a cliff, made in 1872. Go early for views before the mist.",
          photo: "View_from_Coaker's_Walk",
        },
        {
          name: "Pillar Rocks",
          text: "Three rock pillars about 400 ft high. On the 12-Mile Road ticket.",
          timings: "9:00 am – 4:00 pm",
          fee: "₹30 for all 12-Mile Road spots",
          photo: "Pillar_Rocks,_Kodaikanal_Hills",
        },
        {
          name: "Guna Caves",
          text: "Deep gaps between rocks. The caves are closed, and you look from a safe distance.",
          timings: "9:00 am – 4:00 pm",
          photo: "Guna_cave",
        },
        {
          name: "Pine Forest",
          text: "Tall pines planted in 1906, a favourite place for photos.",
          timings: "9:00 am – 4:00 pm",
        },
        {
          name: "Moir Point",
          text: "The start of the Berijam road, with a wide view.",
          timings: "9:00 am – 4:00 pm",
        },
      ],
      lakes: [
        {
          name: "Kodaikanal Lake",
          text: "Row or pedal a boat, or cycle the 5 km road around it.",
          photo: "Kodaikanal_lake.jpg",
        },
        {
          name: "Berijam Lake",
          text: "A quiet forest lake. Only a limited number of local vehicles with a pass can enter, or take the forest van from Moir Point.",
          timings: "9:00 am – 4:00 pm",
          fee: "Forest van ₹250",
          photo: "Berijam_lake",
        },
        {
          name: "Mannavanur Lake",
          text: "Meadows, a lake and simple adventure rides, 35 km from town.",
          timings: "9:30 am – 5:30 pm",
          fee: "₹30, coracle ₹100",
          photo: "Mannavanur_Lake_in_2024",
        },
      ],
      gardens: [
        {
          name: "Bryant Park",
          text: "A flower garden next to the lake, and the home of the summer flower show in May.",
          photo: "Bryant_Park,_Kodaikanal_1",
        },
      ],
      culture: [
        {
          name: "Kurinji Andavar Temple",
          text: "A Murugan temple built in 1924 and named after the Kurinji flower.",
          photo: "Kurinji_Andavar_Temple_01",
        },
        {
          name: "Poombarai village",
          text: "A mountain village with an old Murugan temple.",
          photo: "Poombarai_village_(1)",
        },
        {
          name: "Solar Observatory museum",
          text: "One of the oldest solar observatories in India, started in 1901.",
          timings: "Daily 10–12 and 2–4 from April to mid-June; Fridays 10–12 in other months",
        },
      ],
      wildlife: [
        {
          name: "Kodaikanal Wildlife Sanctuary",
          text: "Shola forest and grassland around the town, protected since 2013. Elephants, gaur and flying squirrels live here.",
        },
      ],
      food: [
        {
          name: "Homemade chocolate",
          text: "Sold in shops all around the bazaar. Ask for a taste first.",
        },
        { name: "Hill cheese", text: "Local cheese is a Kodaikanal speciality." },
      ],
      shopping: [
        { name: "Kodaikanal hill garlic (Malai Poondu)", text: "Strong garlic with a GI tag." },
        { name: "Coffee and beeswax candles", text: "Locally made gifts sold in the town shops." },
      ],
    },
    tips: [
      "Book the 12-Mile Road ticket online by QR and be at the gate at 9 am.",
      "Carry a rain jacket and a warm layer in every month.",
      "Gaur are wild animals. Never go close for a photo.",
      "Fill fuel in the plains or in town before going to Mannavanur.",
    ],
    sources: [
      wiki("Kodaikanal"),
      {
        label: "Dindigul district: Kodaikanal",
        url: "https://dindigul.nic.in/tourist-place/kodaikanal/",
      },
      {
        label: "Forest Department: 12-Mile Road",
        url: "https://kodaikanalwildlifesanctuary.com/12-mile-road-ecotourism/",
      },
      {
        label: "Forest Department: Berijam",
        url: "https://kodaikanalwildlifesanctuary.com/berijam-ecotourism/",
      },
      {
        label: "Forest Department: Mannavanur Lake",
        url: "https://kodaikanalwildlifesanctuary.com/mannavanur-lake/",
      },
      {
        label: "Forest Department: Kumbakkarai Falls",
        url: "https://kodaikanalwildlifesanctuary.com/kumbakarai-falls/",
      },
      {
        label: "Deccan Chronicle: long vehicles barred",
        url: "https://deccanchronicle.com/amp/southern-states/tamil-nadu/vehicles-over-12-metres-barred-from-kodaikanal-2010056",
      },
      {
        label: "The Hindu: tourist patrol vehicles",
        url: "https://thehindu.com/news/cities/Madurai/kodaikanal-gets-exclusive-tourist-patrol-vehicles/article65732586.ece/amp",
      },
      { label: "Visit Kodaikanal: shopping", url: "https://visitkodaikanal.com/shopping.html" },
      TREKS,
      ...WOMEN,
      rain("kodaikanal-47742"),
    ],
  },
  {
    kind: "hill",
    slug: "yercaud",
    aliases: ["yercaud-town"],
    name: "Yercaud",
    where: "Servarayan Hills, Salem district",
    lat: 11.7753,
    lng: 78.2093,
    photo: "Yercaud_lake",
    summary:
      "A small, easy hill station at 1,515 m in the Eastern Ghats, close to Salem. It has a natural lake, coffee estates and viewpoints without Ooty's crowds.",
    checked: CHECKED,
    facts: [
      { label: "Height", value: "1,515 m" },
      { label: "Highest point", value: "Servarayan Temple, 1,628 m" },
      { label: "Grows", value: "Coffee, orange, pepper, jackfruit" },
      { label: "Hairpin bends", value: "About 21" },
    ],
    history: [
      "In the 1820s M. D. Cockburn, the collector of Salem, started coffee and citrus growing here. Thomas Munro, the Governor of Madras, helped make it known as a retreat.",
      "Stone-age tools have been found near an old shrine in these hills.",
    ],
    bestTime: {
      summary:
        "December to March is dry and cool. May has the summer festival. For the waterfall, come in October or November.",
      months: [1, 2, 3, 12],
      seasons: [
        {
          title: "December to March: dry and cool",
          text: "Clear views and light rain. The best months for viewpoints.",
        },
        {
          title: "April and May: warm days",
          text: "Cooler than Salem. The summer festival is in May.",
        },
        {
          title: "June to September: showers",
          text: "Green hills and coffee estates in the mist.",
        },
        {
          title: "October and November: wettest",
          text: "Kiliyur Falls is at its best, and the road is slippery.",
        },
      ],
      rainMm: [7, 8, 19, 59, 106, 94, 90, 111, 141, 185, 127, 50],
    },
    notices: [],
    traffic: [
      "Usually lighter than Ooty and Kodaikanal. Weekends and the May festival are the busy times, most of all around the lake.",
      "The ghat road from Salem has about 21 hairpin bends. Climb in low gear, and give way to vehicles coming up.",
    ],
    safety: {
      local: [
        "Stay near the lake and the main road after dark. The viewpoints are quiet then.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: COMMON_CONTACTS,
    },
    air: AIR,
    gettingThere: [
      { label: "Nearest railway station", value: "Salem Junction, 34.5 km" },
      { label: "By bus", value: "Government buses from Salem" },
      { label: "Nearest airport", value: "Salem, 38 km (few flights); Coimbatore, 170 km" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Kiliyur Falls",
          text: "3 km from the lake with a steep walk down. It can be dry in summer.",
          photo: "Kiliyur_waterfalls_near_Yercaud",
        },
      ],
      trekking: [{ name: "Gundur limestone cave trail", text: "Easy, 4 km." }],
      viewpoints: [
        {
          name: "Lady's Seat",
          text: "A view over the ghat road and Salem, 2 km from the lake. Good at sunset.",
        },
        {
          name: "Pagoda Point",
          text: "A quieter viewpoint with a Rama temple, 5 km from the lake.",
        },
      ],
      lakes: [
        {
          name: "Yercaud Lake",
          text: "A natural lake in the middle of town, with boats run by TTDC.",
          timings: "9:00 am – 6:00 pm",
          fee: "From about ₹300 a boat",
          photo: "Yercaud_lake",
        },
      ],
      gardens: [
        {
          name: "Anna Park",
          text: "Lawns, flower beds and a small Japanese garden by the lake. The flower show is here in May.",
        },
        {
          name: "Botanical Garden and Orchidarium",
          text: "Known for its orchids and the Bell Rock, which rings when you strike it.",
        },
        {
          name: "Rose garden and silk farm",
          text: "See roses and how silk is made, on the same hill road.",
        },
      ],
      culture: [
        {
          name: "Servarayan Temple",
          text: "A cave shrine on the highest point of the hills at 1,628 m.",
        },
        {
          name: "Bear's Cave",
          text: "A cave a few feet below the ground, with a deeper gorge. Locals say it leads to the Servarayan temple.",
        },
      ],
      shopping: [
        {
          name: "Coffee, pepper and cardamom",
          text: "All of them are grown on these hills. Buy from estate shops.",
        },
      ],
    },
    tips: [
      "One night is enough for the main places.",
      "Carry a light jacket for the evening.",
      "Check your brakes before you go down the ghat road.",
    ],
    sources: [
      wiki("Yercaud"),
      { label: "Salem district: Yercaud", url: "https://salem.nic.in/tourist-place/yercaud/" },
      { label: "MangoCabs: Yercaud guide", url: "https://www.mangocabs.in/travel/yercaud" },
      TREKS,
      ...WOMEN,
      rain("yercaud-24059"),
    ],
  },
  {
    kind: "hill",
    slug: "coonoor",
    aliases: ["coonoor-town"],
    name: "Coonoor",
    where: "The Nilgiris",
    lat: 11.345,
    lng: 76.795,
    photo: "Coonoor.JPG",
    summary:
      "A quieter tea town at 1,850 m, 19 km below Ooty. Good for tea estates, cliff viewpoints and the best part of the mountain railway.",
    checked: CHECKED,
    facts: [
      { label: "Height", value: "1,850 m" },
      { label: "From Ooty", value: "19 km" },
      { label: "Known for", value: "Tea estates and Sim's Park" },
      { label: "On the line", value: "Nilgiri Mountain Railway" },
    ],
    history: [
      "Coonoor grew up at the top of the ghat road that joins the Nilgiris to the plains. Early travellers rested in its Inspection Bungalow on the way to Ooty.",
      "In British times it was the second most important hill station of the Nilgiris after Ooty, with tea and coffee estates all around.",
    ],
    bestTime: {
      summary:
        "December to March is the driest time. May has the fruit show at Sim's Park. October is the wettest month.",
      months: [1, 2, 3, 12],
      seasons: [
        {
          title: "December to March: dry",
          text: "Clear views from Lamb's Rock and Dolphin's Nose.",
        },
        { title: "April and May: pleasant, busy", text: "Fruit show at Sim's Park in May." },
        { title: "June to September: rain and mist", text: "Tea slopes at their greenest." },
        {
          title: "October and November: heavy rain",
          text: "The ghat road was closed for weeks after rain in late 2026. Check before you travel.",
        },
      ],
      rainMm: [27, 31, 56, 103, 199, 241, 240, 231, 196, 258, 156, 60],
    },
    notices: [NILGIRI_EPASS_NOTICE, COONOOR_NOTICE, PLASTIC_NOTICE],
    traffic: [
      "Busiest at weekends and in April and May, when many visitors come over from Ooty.",
      "With the ghat road one-way for now, more traffic goes down through Kotagiri. Allow extra time.",
    ],
    safety: {
      local: [
        PINK_PATROL,
        "At Dolphin's Nose and Lamb's Rock, stay behind the railings and leave before dark.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: [
        { label: "All Women Police Station, Coonoor", phone: "0423-2221841" },
        ...COMMON_CONTACTS,
      ],
    },
    air: AIR,
    gettingThere: [
      { label: "By mountain train", value: "On the line between Mettupalayam and Ooty" },
      { label: "From Ooty", value: "19 km by road" },
      { label: "Nearest airport", value: "Coimbatore" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Katary Falls",
          text: "A waterfall near Coonoor, listed by the district among its main falls.",
          photo: "Kataryfall",
        },
        {
          name: "Catherine Falls",
          text: "A 76 m waterfall that you see across the valley from Dolphin's Nose.",
          photo: "St_Catherine_Falls",
        },
      ],
      trekking: [
        {
          name: "Lady Canning's Seat to Dolphin's Nose",
          text: "A walk through tea and forest that joins two viewpoints. Go with a local guide.",
        },
      ],
      viewpoints: [
        {
          name: "Dolphin's Nose",
          text: "A cliff-edge view of the valley and Catherine Falls, about 10 km from town.",
        },
        {
          name: "Lamb's Rock",
          text: "A view towards the Coimbatore plains, about 5.5 km from town.",
          photo: "Pic_from_Lamb's_Rock",
        },
      ],
      gardens: [
        {
          name: "Sim's Park",
          text: "A 30-acre garden from 1874 with over 1,000 kinds of plants, partly in the Japanese style.",
        },
      ],
      culture: [
        {
          name: "Nilgiri Mountain Railway",
          text: "The section below Coonoor has the steep rack rail, tunnels and bridges.",
          photo: "NMR_train_at_Ketti",
        },
      ],
      food: [
        {
          name: "Crown Bakery",
          text: "A bakery that opened in 1880. Try the varkey and biscuits.",
        },
        { name: "Highfield Tea Factory", text: "See how tea is made, then taste and buy." },
      ],
      shopping: [
        {
          name: "The Green Shop",
          text: "Fair-trade honey, millets, soap and crafts from the hill communities.",
        },
      ],
    },
    tips: [
      "Stay here and visit Ooty as a day trip if you want quiet nights.",
      "Do the viewpoints before 10 am, when the mist is thin.",
    ],
    sources: [
      wiki("Coonoor"),
      {
        label: "Nilgiris district: places of interest",
        url: "https://nilgiris.nic.in/places-of-interest/",
      },
      NILGIRI_EPASS,
      COONOOR_ROAD,
      ...NILGIRI_SHOPS,
      PINK,
      ...WOMEN,
      rain("coonoor-29017"),
    ],
  },
  {
    kind: "hill",
    slug: "kotagiri",
    aliases: ["kotagiri-town"],
    name: "Kotagiri",
    where: "The Nilgiris",
    lat: 11.4218,
    lng: 76.8617,
    photo: "Kotagiri_Town",
    summary:
      "The calmest of the three Nilgiri towns, at 1,950 m. Come for forest walks, waterfalls and the Kodanad view.",
    checked: CHECKED,
    facts: [
      { label: "Height", value: "1,950 m" },
      { label: "Name means", value: "Mountains of the Kotas" },
      { label: "Known for", value: "Longwood Shola and Kodanad" },
      { label: "Summer event", value: "Vegetable show, Nehru Park" },
    ],
    history: [
      "The Nilgiris are the traditional home of the Kota people, who gave the town its name.",
      "John Sullivan arrived at Dhimbatty village, north of Kotagiri, in 1819. His story is told at the Sullivan Memorial.",
    ],
    bestTime: {
      summary:
        "December to March is dry and good for walking. The vegetable show opens the Nilgiris summer festival.",
      months: [1, 2, 3, 12],
      seasons: [
        {
          title: "December to March: dry and cool",
          text: "The best months for Kodanad and the treks.",
        },
        { title: "April and May: mild", text: "Busier, but still calmer than Ooty." },
        { title: "June to November: rain", text: "Full waterfalls, mist and wet trails." },
      ],
    },
    notices: [
      NILGIRI_EPASS_NOTICE,
      {
        ...COONOOR_NOTICE,
        title: "Extra traffic on the Kotagiri road",
        text: "While the Coonoor ghat road is open only for going up, vehicles going down to Mettupalayam use the Kotagiri road.",
      },
      PLASTIC_NOTICE,
    ],
    traffic: [
      "The town is small and usually quieter than Ooty. The road down to Mettupalayam is busier than normal for now.",
      "Start early for Kodanad. The road is narrow.",
    ],
    safety: {
      local: [
        PINK_PATROL,
        "Kodanad and the waterfalls are quiet places. Visit them by day and not alone.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: COMMON_CONTACTS,
    },
    air: AIR,
    gettingThere: [
      { label: "By road", value: "From Mettupalayam, Ooty or Coonoor" },
      { label: "Nearest railway station", value: "Mettupalayam or Coonoor" },
      { label: "Nearest airport", value: "Coimbatore" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Catherine Falls",
          text: "A 76 m (250 ft) waterfall below Kotagiri.",
          photo: "St_Catherine_Falls",
        },
        { name: "Elk Falls", text: "A waterfall near the town, also called Uyilatti Falls." },
      ],
      trekking: [
        {
          name: "Longwood Shola",
          text: "Easy, 3 km through a protected shola forest on the edge of town.",
          fee: "₹699",
        },
        { name: "Karikaiyur to Rangaswamy Peak", text: "Moderate, 8 km." },
        {
          name: "Karikaiyur rock paintings",
          text: "6 km to a site with old rock art.",
          fee: "₹1,099",
        },
      ],
      viewpoints: [
        {
          name: "Kodanad View Point",
          text: "The best known viewpoint near Kotagiri.",
          photo: "Kodanad",
        },
        {
          name: "Rangaswamy Peak and Pillar",
          text: "A peak and a tall rock pillar that you can see from Kodanad.",
          photo: "Rangasamy_Peak_seen_from_Kodanad",
        },
      ],
      gardens: [
        { name: "Nehru Park", text: "The town park, and the place for the yearly vegetable show." },
      ],
      culture: [
        { name: "John Sullivan Memorial", text: "A memorial to the man who founded Ooty." },
      ],
      shopping: [
        {
          name: "Forest honey and tea",
          text: "Last Forest and the Green Shop sell honey, tea and crafts from the hills.",
        },
      ],
    },
    tips: [
      "Book the forest treks online before you travel. You can't enter without an official guide.",
      "Carry leech socks in the wet months.",
    ],
    sources: [
      wiki("Kotagiri"),
      {
        label: "Nilgiris district: places of interest",
        url: "https://nilgiris.nic.in/places-of-interest/",
      },
      NILGIRI_EPASS,
      COONOOR_ROAD,
      ...NILGIRI_SHOPS,
      TREKS,
      PINK,
      ...WOMEN,
      rain("kotagiri-25537"),
    ],
  },
  {
    kind: "hill",
    slug: "valparai",
    aliases: ["valparai-town"],
    name: "Valparai",
    where: "Anaimalai Hills, Coimbatore district",
    lat: 10.327,
    lng: 76.9554,
    photo: "Tea_Estates_in_Valparai",
    summary:
      "Tea estates, rainforest and wild elephants at about 1,060 m, reached by 40 hairpin bends from Aliyar. It lies inside the Anamalai Tiger Reserve area.",
    checked: CHECKED,
    facts: [
      { label: "Height", value: "About 1,060 m" },
      { label: "Hairpin bends", value: "40" },
      { label: "Known for", value: "Tea, rain and wildlife" },
      { label: "From Pollachi", value: "64 km" },
    ],
    history: [
      "Coffee was planted here in 1846. From 1890 large areas of forest were cleared for tea and coffee.",
      "Most people here still work on the estates, and large areas of forest are closed to visitors.",
    ],
    bestTime: {
      summary:
        "November to March is the easiest time. Valparai is one of the wettest places in Tamil Nadu, and July is the peak of the rain.",
      months: [1, 2, 3, 11, 12],
      seasons: [
        {
          title: "November to March: best",
          text: "Cooler and drier. Good for viewpoints and wildlife.",
        },
        { title: "April and May: warm, with showers", text: "Fewer people than Ooty." },
        {
          title: "June to September: very heavy rain",
          text: "Beautiful, but with a risk of landslides and leeches.",
        },
        { title: "October: still wet", text: "Green hills and full waterfalls." },
      ],
      rainMm: [30, 50, 150, 343, 382, 519, 615, 501, 350, 393, 243, 85],
    },
    notices: [
      {
        title: "E-pass needed",
        text: "Since 1 November 2025 visiting vehicles need an e-pass. It is checked at Aliyar and Malakkappara.",
        url: EPASS,
      },
      {
        title: "No night driving for visitors",
        text: "Tourist vehicles are stopped at the Aliyar checkpost at night, reported as about 6 pm to 6 or 7 am. Plan to be up before evening.",
      },
    ],
    traffic: [
      "The 40 hairpin bends are the main challenge, not the number of cars. Weekends are slower at the viewpoints.",
      "Go down in low gear and use engine braking. Never stop near elephants or gaur.",
    ],
    safety: {
      local: [
        "Elephants and leopards live around the estates. Do not walk outside after dark, even near your stay.",
        "Pick a stay in or near the town if you travel alone, and tell them when you will arrive.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: COMMON_CONTACTS,
    },
    air: AIR,
    gettingThere: [
      { label: "From Pollachi", value: "64 km, through Aliyar" },
      { label: "From Coimbatore", value: "About 100 km, nearest airport" },
      { label: "Kerala side", value: "Malakkappara, 27 km" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Monkey Falls",
          text: "At the foot of the ghat road, 38 km from Valparai. It closes when the water is strong.",
          photo: "IGWS&NPUpper_AliyarMonkey_falls",
        },
      ],
      trekking: [
        {
          name: "Manambolly trek",
          text: "Moderate, 16 km in the tiger reserve, with an official guide.",
        },
        {
          name: "Grass Hills",
          text: "High grassland that needs a Forest Department permit. Do not go without one.",
        },
      ],
      viewpoints: [
        {
          name: "Nallamudi Viewpoint",
          text: "Tea slopes on one side and a deep green valley on the other.",
          photo: "Nallamudi_Poonjolai_view_point",
        },
        { name: "Loam's View Point", text: "At the 9th hairpin bend, looking down on Aliyar dam." },
      ],
      lakes: [
        {
          name: "Sholayar Dam",
          text: "A large dam among forest and tea, on the road to Kerala.",
          photo: "Lower_sholayar_dam",
        },
      ],
      wildlife: [
        {
          name: "Anamalai Tiger Reserve",
          text: "Home to lion-tailed macaques, Nilgiri tahr, gaur, elephants and hornbills. Stay in your vehicle and keep quiet.",
        },
      ],
      shopping: [{ name: "Estate tea", text: "Fresh tea from the hills around the town." }],
    },
    tips: [
      "Take motion-sickness tablets before the bends.",
      "Fill fuel at Pollachi.",
      "Leave by early afternoon so you clear the checkpost in daylight.",
    ],
    sources: [
      wiki("Valparai"),
      {
        label: "The Hindu: e-pass for Valparai",
        url: "https://www.thehindu.com/news/cities/Coimbatore/e-pass-comes-into-effect-for-vehicles-entering-valparai/article70230102.ece",
      },
      {
        label: "Wondrr: Valparai trip guide",
        url: "https://wondrr.in/blog/valparai-trip-guide-the-40-hairpin-bends-aliyar-to-valparai--hrpkfh",
      },
      TREKS,
      ...WOMEN,
      rain("valparai-48811"),
    ],
  },
  {
    kind: "hill",
    slug: "kolli-hills",
    aliases: ["kolli-malai", "kollimalai"],
    name: "Kolli Hills",
    where: "Namakkal district",
    lat: 11.2485,
    lng: 78.3387,
    photo: "Kolli_hills_hair_pin_Bending",
    summary:
      "Seventy hairpin bends lead to this quiet hill range at about 1,200 m, known for Agaya Gangai falls, old temples and pepper farms.",
    checked: CHECKED,
    facts: [
      { label: "Height", value: "About 1,200 m" },
      { label: "Hairpin bends", value: "70" },
      { label: "Main village", value: "Semmedu" },
      { label: "From Namakkal", value: "45 km" },
    ],
    history: [
      "The hills are named in Silappathikaram, Purananuru and other old Tamil works. The chief Valvil Ori ruled here around 200 CE and is remembered as a great archer and a generous king.",
      "The hills are said to be guarded by the goddess Kollipavai, also called Ettukkai Amman.",
    ],
    bestTime: {
      summary:
        "October to February suits most visitors: cooler days and water in the falls. The Valvil Ori festival is in August. We found no official climate record for these hills.",
      months: [1, 2, 10, 11, 12],
      seasons: [
        {
          title: "August to November: green, with rain",
          text: "Agaya Gangai is strongest, but the steps are slippery and it can be closed.",
        },
        { title: "December to February: cool", text: "Clear roads and views." },
        {
          title: "March to June: warm",
          text: "Do the falls early in the day. The flow can be low.",
        },
      ],
    },
    notices: [
      {
        title: "Agaya Gangai can close",
        text: "The falls are shut in heavy rain or strong flow, and listed hours differ. Ask at Semmedu before you go down.",
      },
    ],
    traffic: [
      "There is little traffic, but the 70 bends are sharp and close together. Only drive it if you are used to hill roads.",
      "Go up and down in daylight, and sound the horn at each bend.",
    ],
    safety: {
      local: [
        "This is a remote area with few people around after dark. Reach your stay before sunset.",
        "Go down to Agaya Gangai in a group and start back early.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: COMMON_CONTACTS,
    },
    air: AIR,
    gettingThere: [
      { label: "From Namakkal", value: "45 km" },
      { label: "By bus", value: "Buses go up to the Arapaleeswarar Temple" },
      { label: "Nearest city", value: "Namakkal or Salem" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Agaya Gangai",
          text: "A 300 ft waterfall in a deep gorge, down 1,196 steps. The climb back is hard.",
          photo: "Tourists_at_Agaya_Gangai",
        },
      ],
      viewpoints: [
        {
          name: "Viewpoint and telescope house",
          text: "Two stops on the hill that the district lists for visitors.",
        },
      ],
      lakes: [
        {
          name: "Boat house",
          text: "Boating, listed by the district among the main places to visit.",
        },
      ],
      gardens: [{ name: "Herbal farm", text: "The hills are known for their medicinal herbs." }],
      culture: [
        {
          name: "Arapaleeswarar Temple",
          text: "An old Shiva temple near the falls, linked with Valvil Ori.",
        },
        { name: "Ettukkai Amman Temple", text: "The shrine of the guardian goddess of the hills." },
      ],
      food: [
        { name: "Attukal kizhangu soup", text: "A local soup made from a hill root." },
        { name: "Pineapple and jackfruit", text: "Sold fresh by the road in season." },
      ],
      shopping: [
        {
          name: "Pepper and honey",
          text: "Both come from the hill farms.",
          photo: "Kollimalai_milagu_Thottam",
        },
      ],
    },
    tips: [
      "If you have knee or heart trouble, skip the 1,196 steps.",
      "Carry cash, water and medicines. Shops are few.",
    ],
    sources: [
      wiki("Kolli_Hills"),
      {
        label: "Namakkal district: Kolli Hills",
        url: "https://namakkal.nic.in/tourist-place/kolli-hills/",
      },
      ...WOMEN,
    ],
  },
  {
    kind: "hill",
    slug: "yelagiri",
    aliases: ["yelagiri-hills", "swamimalai-hills", "yelagiri-lake-peak"],
    name: "Yelagiri",
    where: "Tirupathur district",
    lat: 12.5786,
    lng: 78.6397,
    photo: "Yelagiri_Hills",
    summary:
      "The easiest hill break from Chennai or Bengaluru. Fourteen villages, a lake and a hill trek, up 14 hairpin bends.",
    checked: CHECKED,
    facts: [
      { label: "Highest point", value: "1,410 m" },
      { label: "Hairpin bends", value: "14" },
      { label: "From Chennai", value: "220 km" },
      { label: "From Bengaluru", value: "160 km" },
    ],
    history: [
      "The hills are mentioned by the poet Ottakoothar in the 12th century. They were later ruled by Vijayanagara and Mysore, and then by the British.",
      "Malayali hill people settled and farmed here in the 19th century. The hills belonged to the Zamindars of Yelagiri until Independence.",
    ],
    bestTime: {
      summary:
        "November to February is the coolest time. Yelagiri is lower than Ooty, so summer afternoons are warm. The summer festival is in May.",
      months: [1, 2, 11, 12],
      seasons: [
        { title: "November to February: cool", text: "Best for the trek and the lake." },
        {
          title: "March to May: warm days",
          text: "Pleasant mornings and evenings. Festival in May.",
        },
        {
          title: "June to October: showers",
          text: "Green hills. The waterfall has water after good rain.",
        },
      ],
    },
    notices: [],
    traffic: [
      "Busiest on weekends, when people drive up from Chennai and Bengaluru. Weekdays are quiet.",
      "The road from NH 48 has 14 hairpin bends and is short, so it suits new hill drivers in daylight.",
    ],
    safety: {
      local: [
        "The lake and park area is the busy part. Village roads have few lights, so go back before dark.",
        "Take a guide or a group for the Swamimalai trek.",
        SOS_APP,
        NO_SCORE,
      ],
      contacts: COMMON_CONTACTS,
    },
    air: AIR,
    gettingThere: [
      { label: "Nearest railway station", value: "Jolarpettai, 19 km" },
      { label: "From Chennai", value: "220 km by NH 48" },
      { label: "From Bengaluru", value: "160 km" },
    ],
    spots: {
      waterfalls: [
        {
          name: "Jalagamparai Falls",
          text: "A waterfall on the far side of the hills. Go after the monsoon, because it dries up.",
        },
      ],
      trekking: [
        {
          name: "Swamimalai trek",
          text: "Easy, 6 km, about 3 hours to the highest point of the hills.",
        },
        { name: "Jalagamparai trek", text: "Moderate, 8 km down through the forest to the falls." },
        {
          name: "Paragliding",
          text: "Adventure sports are promoted here. Check the operator's licence and the weather first.",
        },
      ],
      lakes: [
        {
          name: "Punganoor Lake",
          text: "The lake in the middle of the hills, with boats.",
          timings: "9:00 am – 6:00 pm",
          photo: "Yelagiri_Lake2",
        },
      ],
      gardens: [
        { name: "Nature Park", text: "A family park with a musical fountain." },
        { name: "Herbal farm", text: "Run by the Tamil Nadu government." },
      ],
      viewpoints: [
        { name: "Telescope observatory", text: "Listed among the places to see on the hills." },
      ],
    },
    tips: ["One night is enough.", "Book ahead for weekends."],
    sources: [
      wiki("Yelagiri"),
      {
        label: "Tirupathur district: Yelagiri",
        url: "https://tirupathur.nic.in/tourist-place/yelagiri/",
      },
      TREKS,
      ...WOMEN,
    ],
  },
];
