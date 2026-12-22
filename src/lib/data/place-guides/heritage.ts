import type { GuideSource, HeritageGuide } from "./types";

const CHECKED = "2026-12-22";
const wiki = (title: string): GuideSource => ({
  label: `Wikipedia: ${title.replace(/_/g, " ")}`,
  url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
});
const UNCONFIRMED =
  "We could not confirm the opening hours. Go in daylight and ask locally before a long trip.";
const ASI_UNCONFIRMED =
  "The Archaeological Survey of India runs this as a ticketed monument. We could not confirm today's hours or fee, so check at the gate.";

export const HERITAGE_GUIDES: HeritageGuide[] = [
  {
    kind: "heritage",
    slug: "mahabalipuram",
    aliases: ["mamallapuram", "shore-temple", "mahabalipuram-shore-temple"],
    name: "Mahabalipuram Monuments",
    where: "Mamallapuram, Chengalpattu district",
    lat: 12.6269,
    lng: 80.1927,
    photo: "Mahabalipuram_street_views_2K22TNKAN_(36)",
    summary:
      "A seaside town of 7th and 8th century Pallava rock carvings, cave temples and stone chariots, about 60 km south of Chennai. It is a UNESCO World Heritage Site.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "7th–8th century" },
      { label: "Built by", value: "Pallava kings" },
      { label: "Monuments", value: "40" },
      { label: "Status", value: "UNESCO World Heritage Site" },
    ],
    history: [
      'The town was a port before the monuments were made. Its old name, Mamallapuram, comes from Mamalla, the "great wrestler", a title of the Pallava king Narasimhavarman I.',
      "The stone chariots (rathas) were carved between about 630 and 668. The temples built from cut stone followed between about 695 and 722.",
      "European sailors called the place the Seven Pagodas, after the temple towers they saw from the sea.",
    ],
    built: [
      "There are several kinds of work side by side: chariots each carved from one rock, cave temples cut into the hill, huge open-air reliefs, and temples built up from blocks.",
    ],
    famous: [
      {
        title: "Arjuna's Penance",
        text: "Also called the Descent of the Ganges. It is one of the largest open-air rock reliefs in the world.",
      },
      {
        title: "The rathas",
        text: "Temples in the shape of processional chariots, each cut from a single rock.",
      },
      { title: "The Shore Temple", text: "The stone temple that stands by the Bay of Bengal." },
      {
        title: "The cave temples",
        text: "Halls cut into the rock, with scenes from the Mahabharata and other stories.",
      },
    ],
    timings: [{ label: "Every day", value: "6:00 am – 6:00 pm" }],
    tickets:
      "Children under 15 enter free. Other visitors are reported to pay ₹40 (Indian) or ₹600 (foreign). Confirm at the counter.",
    tips: [
      "Start at opening time. There is little shade between the monuments.",
      "The monuments are spread around the town, so allow at least half a day.",
    ],
    sources: [
      {
        label: "Archaeological Survey of India: Mahabalipuram",
        url: "https://asi.nic.in/pages/WorldHeritageMahabalipuram",
      },
      {
        label: "Mahabalipuram.org: tickets and timings",
        url: "https://mahabalipuram.org/plan-your-visit/tickets-timings",
      },
      wiki("Group_of_Monuments_at_Mahabalipuram"),
    ],
  },
  {
    kind: "heritage",
    slug: "gingee-fort-complex",
    aliases: ["gingee-fort", "senji-fort"],
    name: "Gingee Fort",
    where: "Gingee (Senji), Villupuram district",
    lat: 12.2505,
    lng: 79.4184,
    photo: "Gingee_Fort_Hill_view_from_road",
    summary:
      "A huge fort spread over three rocky hills, about 160 km from Chennai. Shivaji is said to have called it the most impregnable fortress in India.",
    checked: CHECKED,
    facts: [
      { label: "First fort", value: "9th century, Cholas" },
      { label: "Enlarged by", value: "Kadavas, Vijayanagara and the Gingee Nayaks" },
      { label: "Size", value: "3 hills, about 13 km of walls" },
      { label: "Status", value: "UNESCO World Heritage, 2025" },
    ],
    history: [
      "A small Chola fort stood here in the 9th century. Kadava chiefs strengthened it in the 12th century and the Vijayanagara Empire in the 14th. The Gingee Nayaks later ruled from here as governors.",
      "The Bijapur Sultanate took the fort in 1649. Shivaji captured it in 1677 and had its mud walls replaced with granite. The Mughals took it in 1698.",
      "The Carnatic Nawabs and the French held it next, and it passed to the British in 1761. Ballads still tell the story of Raja Tej Singh (Thesingu Raasan), who died fighting the Nawab of Arcot.",
    ],
    built: [
      "Walls link three hills and enclose about 11 sq km. The main citadel is about 800 ft up, and a moat 80 ft wide and a deep natural gap protected it.",
    ],
    famous: [
      {
        title: "The hill citadels",
        text: "The climb to the top gives wide views over the plains.",
      },
      {
        title: "Kalyana Mahal",
        text: "The seven-storey marriage hall. Water reached it through clay pipes from a reservoir 500 m away.",
      },
      {
        title: "World Heritage",
        text: "In 2025 UNESCO listed it as part of the Maratha Military Landscapes of India.",
      },
    ],
    timings: [
      { label: "Every day", value: "About 9:00 am – 5:00 pm" },
      { label: "Last entry for the climb", value: "About 3:00 pm" },
    ],
    timingsNote:
      "These hours come from a visitor guide, not the ASI. Arrive in the morning to be safe.",
    tips: [
      "Carry at least 2 litres of water each. The climb is steep and hot.",
      "Wear shoes with grip and start early.",
    ],
    sources: [
      {
        label: "The Hindu: A guide to Gingee Fort",
        url: "https://thehindu.com/society/history-and-culture/a-guide-to-gingee-fort-now-a-unesco-world-heritage-site/article69842269.ece",
      },
      { label: "Gingee.com: plan your visit", url: "https://gingee.com/?p=visit" },
      wiki("Gingee_Fort"),
    ],
  },
  {
    kind: "heritage",
    slug: "vellore-fort-complex",
    aliases: ["vellore-fort"],
    name: "Vellore Fort",
    where: "Vellore",
    lat: 12.9209,
    lng: 79.1285,
    photo: "Vellorefort",
    summary:
      "A 16th-century granite fort with a wide moat in the middle of Vellore. A temple, a church and a mosque all stand inside it.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "1566" },
      { label: "Built by", value: "Chinna Bommi Reddy and Timma Reddy, under Vijayanagara" },
      { label: "Known for", value: "The Vellore Mutiny of 1806" },
      { label: "Looked after by", value: "Archaeological Survey of India" },
    ],
    history: [
      "The fort was built in the 16th century and served for a time as the capital of the Aravidu kings of Vijayanagara.",
      "It passed to the Bijapur Sultans, then to the Marathas in 1678 after a siege of fourteen months, to the Carnatic Nawabs and finally to the British.",
      "The British held Tipu Sultan's family here, and also Sri Vikrama Rajasinha, the last king in Sri Lanka. In 1806 Indian soldiers rose against British rule here in the Vellore Mutiny.",
    ],
    built: [
      "Strong stone ramparts are surrounded by a wide moat. Inside are the Jalakanteswarar Temple, St. John's Church and a mosque.",
    ],
    famous: [
      { title: "Jalakanteswarar Temple", text: "Known for its very fine stone carving." },
      {
        title: "The mutiny of 1806",
        text: "The first large military rebellion against British rule in India.",
      },
      {
        title: "The moat and walls",
        text: "Grand ramparts and a deep, wide moat surround the whole fort.",
      },
    ],
    timings: [],
    timingsNote: UNCONFIRMED,
    tips: [
      "Walk along the moat first, then go in to the temple.",
      "The temple keeps its own hours, so go in the morning or evening.",
    ],
    sources: [wiki("Vellore_Fort")],
  },
  {
    kind: "heritage",
    slug: "thanjavur-maratha-palace",
    aliases: ["thanjavur-palace", "saraswathi-mahal-library"],
    name: "Thanjavur Maratha Palace",
    where: "Thanjavur",
    lat: 10.7917,
    lng: 79.1367,
    photo: "Thanjavur_Maratha_Palace-WUS02790",
    summary:
      "The palace of the Nayak and Maratha rulers of Thanjavur. It holds a splendid set of Chola bronzes and the Saraswathi Mahal Library.",
    checked: CHECKED,
    facts: [
      { label: "First built", value: "16th century, Thanjavur Nayaks" },
      { label: "Maratha rule", value: "1674–1855" },
      { label: "Local name", value: "Aranmanai" },
      { label: "Inside", value: "Museum, library and temple" },
    ],
    history: [
      "The Nayaks built the palace, and the Bhonsle family of the Marathas lived here from 1674.",
      "The British took most of the kingdom in 1799. The last king, Shivaji II, died in 1855, and after court cases the family kept the palace.",
    ],
    built: [
      "The complex includes the Sadar Mahal Palace, the queen's courtyard, the Durbar Hall and a small bell tower.",
    ],
    famous: [
      { title: "Chola bronzes", text: "The Royal Palace Museum has a splendid collection." },
      {
        title: "Saraswathi Mahal Library",
        text: "The historic library stands within the palace grounds.",
      },
      { title: "Durbar Hall", text: "The hall where the kings held court." },
    ],
    timings: [],
    timingsNote: UNCONFIRMED,
    tips: [
      "Pair it with the Big Temple, which is in the same town. The temple closes at noon and the palace is mostly indoors.",
      "The museum, library and tower can have separate tickets, so ask at the first counter.",
    ],
    sources: [wiki("Thanjavur_Maratha_Palace")],
  },
  {
    kind: "heritage",
    slug: "padmanabhapuram-palace",
    name: "Padmanabhapuram Palace",
    where: "Padmanabhapuram, Kanniyakumari district",
    lat: 8.2508,
    lng: 77.3267,
    photo: "Padmanabhapuram_main_entrance",
    summary:
      "The wooden palace of the kings of Travancore, inside an old granite fort. It is in Tamil Nadu but is run by the Government of Kerala.",
    checked: CHECKED,
    facts: [
      { label: "First built", value: "Around 1601, Iravi Varma" },
      { label: "Rebuilt", value: "Around 1750, Marthanda Varma" },
      { label: "Capital of Travancore", value: "Until 1795" },
      { label: "Museum since", value: "1935" },
    ],
    history: [
      "King Iravi Varma Kulasekhara Perumal built the palace around 1601. Marthanda Varma, the founder of modern Travancore, rebuilt it around 1750.",
      "He dedicated his kingdom to the deity Sree Padmanabha, which gave the town its name. The capital moved to Thiruvananthapuram in 1795.",
      "The palace became a museum in 1935. It stayed with Kerala when the district joined Tamil Nadu.",
    ],
    built: [
      "The palace is one of the best examples of traditional Kerala architecture. It stands inside a granite fortress about 4 km around, at the foot of the Veli Hills.",
    ],
    famous: [
      {
        title: "The king's bed",
        text: "Made from 64 kinds of herbal and medicinal wood, and said to be a gift from Dutch merchants.",
      },
      {
        title: "The murals",
        text: "18th-century paintings of scenes from the Puranas cover the top-floor prayer room.",
      },
      {
        title: "Thekke Kottaram",
        text: "The southern palace is now a museum of old household objects.",
      },
    ],
    timings: [
      { label: "Morning", value: "9:00 am – 12:30 pm" },
      { label: "Afternoon", value: "2:00 pm – 4:30 pm" },
      { label: "Closed", value: "Mondays" },
    ],
    tickets: "Adults ₹50, children ₹10, foreign visitors ₹500.",
    tips: [
      "Do not come on a Monday.",
      "It is 39 km from Kanniyakumari and 20 km from Nagercoil, so Suchindram fits in the same day.",
    ],
    sources: [
      { label: "Padmanabhapuram Palace website", url: "https://padmanabhapurampalace.org" },
      wiki("Padmanabhapuram_Palace"),
    ],
  },
  {
    kind: "heritage",
    slug: "thirumalai-nayakkar-mahal",
    aliases: ["thirumalai-nayakkar-palace", "thirumalai-nayak-palace"],
    name: "Thirumalai Nayakkar Mahal",
    where: "Madurai",
    lat: 9.9149,
    lng: 78.1244,
    photo: "Madurai_Nayak_Palace_Collage",
    summary:
      "The 17th-century palace of King Thirumalai Nayak, with giant white pillars and arches. It is about 2 km from the Meenakshi temple.",
    checked: CHECKED,
    facts: [
      { label: "Completed", value: "1636" },
      { label: "Built by", value: "Thirumalai Nayak (ruled 1623–59)" },
      { label: "What remains", value: "About a quarter of the original" },
      { label: "Status", value: "Protected national monument" },
    ],
    history: [
      "Thirumalai Nayak built the palace as the centre of his capital, Madurai. The original complex was four times larger than what stands today.",
      "Later it was used as a store, a barracks and a factory, and many parts were pulled down. Lord Napier, the Governor of Madras, partly restored it between 1866 and 1872.",
      "It was the district court until 1970.",
    ],
    built: [
      "The pillars and arches are brick, covered with a smooth, glossy plaster made from shell lime and egg white. The pillars and arches rise to about 20 m (66 ft).",
      "Local legend says an Italian architect designed it. Some historians doubt this.",
    ],
    famous: [
      {
        title: "Svarga Vilasam",
        text: "The great open courtyard, whose name means heavenly pavilion.",
      },
      {
        title: "The sound and light show",
        text: "An evening show tells the story of Silappathikaram in Tamil and English.",
      },
      { title: "The dance hall", text: "The second large hall that visitors can enter." },
    ],
    timings: [
      { label: "Every day", value: "9:00 am – 5:00 pm" },
      { label: "Sound and light show", value: "About 6:45 pm (English) and 8:00 pm (Tamil)" },
    ],
    timingsNote:
      "These hours are from travel guides. There can be a short break around 1 pm, and shows can change, so check at the palace.",
    tips: ["Visit it while the Meenakshi temple is closed for its midday break."],
    sources: [
      {
        label: "TasteYatra: Thirumalai Nayakkar Mahal",
        url: "https://tasteyatra.com/india/madurai/thirumalai-nayakkar-mahal",
      },
      wiki("Thirumalai_Nayakkar_Mahal"),
    ],
  },
  {
    kind: "heritage",
    slug: "tirumayam-fort",
    aliases: ["thirumayam-fort"],
    name: "Thirumayam Fort",
    where: "Thirumayam, Pudukkottai district",
    lat: 10.2458,
    lng: 78.7503,
    photo: "Tirumayam_Hill_Fort",
    summary:
      "A 17th-century ring fort on a rocky hill between Pudukkottai and Karaikudi, with two old rock-cut temples on its slope.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "1687" },
      { label: "Built by", value: "Vijaya Raghunatha Sethupathi of Ramnad" },
      { label: "Size", value: "40 acres" },
      { label: "Local name", value: "Oomayan Kottai" },
    ],
    history: [
      "The Raja of Ramnad built the fort in 1687 and later gave it to his brother-in-law, Raghunatha Raya Tondaiman.",
      "It was a stronghold in the Polygar Wars. Oomathurai, the brother of Kattabomman, was captured here.",
      "The Archaeological Survey of India carried out a major renovation in 2012.",
    ],
    built: [
      "The fort first had seven rings of walls, and four survive. They were made from small stones and brick. There are three entrances, and a cannon stands on the top of the rock.",
    ],
    famous: [
      {
        title: "Two rock-cut temples",
        text: "The Sathyamurthi Perumal temple (Vishnu) and the Sathyagirisvarar temple (Shiva) are side by side on the southern slope.",
      },
      {
        title: "The hidden cell",
        text: "Halfway up, a small Shiva shrine is cut into the side of a boulder.",
      },
      { title: "The view from the bastion", text: "A British cannon still sits at the top." },
    ],
    timings: [],
    timingsNote: ASI_UNCONFIRMED,
    tips: [
      "It is close to the road between Pudukkottai and Karaikudi, so it suits a Chettinad trip.",
      "The rock is hot by noon. Climb in the morning.",
    ],
    sources: [wiki("Thirumayam_Fort")],
  },
  {
    kind: "heritage",
    slug: "dindigul-fort",
    aliases: ["dindigul-rock-fort"],
    name: "Dindigul Fort",
    where: "Dindigul",
    lat: 10.3608,
    lng: 77.9612,
    photo: "24Dindigul",
    summary:
      "A 17th-century hill fort on a bare rock above Dindigul town. The Nayaks, Hyder Ali, Tipu Sultan and the British all held it.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "1605" },
      { label: "Built by", value: "Muthu Krishnappa Nayak of Madurai" },
      { label: "Later rulers", value: "Mysore, then the British" },
      { label: "On the hilltop", value: "An old, unused temple and cannons" },
    ],
    history: [
      "The Madurai Nayaks built the fort in 1605 to guard the northern road to their kingdom.",
      "Mysore took it in 1742. Hyder Ali was sent here in 1755 and used it as a base, and Tipu Sultan held it after him.",
      "The British took it in the wars with Mysore in the 1790s and kept soldiers here until 1859.",
    ],
    built: [
      "The fort sits on one large rock. The British strengthened it with cannons and built guard rooms at the corners.",
    ],
    famous: [
      {
        title: "Hyder Ali and Tipu Sultan",
        text: "The fort was one of their important bases in the south.",
      },
      {
        title: "The hilltop",
        text: "There are old cannons, an unused temple and a view over the town.",
      },
      {
        title: "Begambur",
        text: "The tomb of Hyder Ali's wife Ameer-un-Nisha Begam is in the town below.",
      },
    ],
    timings: [],
    timingsNote: UNCONFIRMED,
    tips: [
      "There is almost no shade on the rock. Go early and carry water.",
      "It makes a good stop on the way to Kodaikanal.",
    ],
    sources: [wiki("Dindigul_Fort")],
  },
  {
    kind: "heritage",
    slug: "danish-fort",
    aliases: ["tharangambadi", "fort-dansborg", "tranquebar"],
    name: "Fort Dansborg and Tharangambadi",
    where: "Tharangambadi (Tranquebar), Mayiladuthurai district",
    lat: 11.0246,
    lng: 79.8555,
    photo: "Fort_Dansborg",
    summary:
      "A Danish fort on the beach, built in 1620, in a small town that was once a Danish colony. The fort is now a museum.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "1620" },
      { label: "Built by", value: "Ove Gjedde, Danish admiral" },
      { label: "Sold to the British", value: "1845" },
      { label: "Today", value: "Museum" },
    ],
    history: [
      "In 1620 the Danish admiral Ove Gjedde signed a treaty with King Raghunatha Nayak of Thanjavur for land and trade. The fort became the base of the Danish colony.",
      "The town exported cotton textiles. Trade fell in the 18th century, and the Danes sold the fort and town to the British in 1845.",
      "The fort was restored in 2001 with help from the Danish royal family, and again in 2011.",
    ],
    built: [
      "Local workers built it in brick in a Danish style, with large halls and high ceilings. The side that faces the sea is about 60 m long.",
      "Soldiers and stores were on the lower level. The governor and the priests lived above.",
    ],
    famous: [
      {
        title: "A piece of Denmark in Tamil Nadu",
        text: "It is described as the second-largest Danish fort, after Kronborg.",
      },
      { title: "The museum", text: "It shows objects from the fort and the Danish colony." },
      {
        title: "The old port town",
        text: "Tharangambadi was a fishing village that the Danes made into a fortified trading port.",
      },
    ],
    timings: [],
    timingsNote: UNCONFIRMED,
    tips: ["Combine it with the Thirukkadaiyur temple and Poompuhar on the same coast."],
    sources: [wiki("Fort_Dansborg")],
  },
  {
    kind: "heritage",
    slug: "sittanavasal",
    aliases: ["cave-exploring-sittanavasal", "sittanavasal-cave", "sittanavasal-caves"],
    name: "Sittanavasal Cave",
    where: "Sittanavasal, Pudukkottai district",
    lat: 10.4578,
    lng: 78.7255,
    photo: "A_aesthetic_entrance_in_Sittanavasal",
    summary:
      "A Jain cave temple with paintings from around the 7th century, and stone beds where monks once lived on the hill.",
    checked: CHECKED,
    facts: [
      { label: "Paintings", value: "7th century" },
      { label: "Faith", value: "Jain" },
      { label: "Other name", value: "Arivar Koil" },
      { label: "Hill", value: "About 70 m high" },
    ],
    history: [
      "Jainism flourished in this area from about the 1st century BCE to the 10th century CE, and the hill was a place of pilgrimage until the 9th century.",
      "The cave temple was first dated to the Pallava king Mahendravarman I. An inscription says that a Pandya king later renovated it.",
      "The paintings became widely known after a study by Jouveau-Dubreuil and Gopinatha Rao in 1920.",
    ],
    built: [
      "The temple is cut into the western side of the hill. Its ceiling and pillars were plastered with lime and painted in mineral colours: black, green, yellow, orange, blue and white.",
    ],
    famous: [
      {
        title: "The lotus pond painting",
        text: "The ceiling shows a pond with lotus flowers, fish, geese, buffaloes, elephants and people picking flowers.",
      },
      {
        title: "The stone beds",
        text: "The Ezhadippattam cave has smooth beds cut in the rock for Jain monks.",
      },
      {
        title: "Compared with Ajanta",
        text: "The style of the paintings is often compared with the Ajanta caves.",
      },
    ],
    timings: [],
    timingsNote: ASI_UNCONFIRMED,
    tips: [
      "Do not touch the paintings. Many are already badly damaged.",
      "The steps up are in the open, so go in the morning.",
    ],
    sources: [wiki("Sittanavasal_Cave")],
  },
  {
    kind: "heritage",
    slug: "gangaikonda-cholapuram",
    aliases: ["gangaikonda-cholapuram-temple", "gangaikondacholapuram"],
    name: "Gangaikonda Cholapuram",
    where: "Near Jayankondam, Ariyalur district",
    lat: 11.2061,
    lng: 79.4489,
    photo: "Gangai_konda_cholapuram_temple_entrance_view",
    summary:
      "The lost capital of the Chola emperor Rajendra I. Its great temple still stands and is a UNESCO World Heritage Site.",
    checked: CHECKED,
    facts: [
      { label: "Capital from", value: "About 1025, for around 250 years" },
      { label: "Temple completed", value: "1035" },
      { label: "Built by", value: "Rajendra Chola I" },
      { label: "Status", value: "UNESCO World Heritage Site" },
    ],
    history: [
      'Rajendra I founded the city to mark his victories in the north. The name means "the city of the Chola who took the Ganges".',
      "He asked the defeated kingdoms to send pots of Ganges water, which were poured into the temple's well.",
      "The city was destroyed in the late 13th and 14th centuries. Nobody is certain why the great temple was spared.",
    ],
    built: [
      "Rajendra modelled the temple on the one his father Rajaraja I built at Thanjavur. It is second only to that temple in scale. The city around it had two rings of brick walls.",
    ],
    famous: [
      {
        title: "The second Brihadisvara Temple",
        text: "It has its own style of sculpture and is quieter than Thanjavur.",
      },
      {
        title: "The lost city",
        text: "Mounds and brick remains of the palace area lie across several kilometres.",
      },
    ],
    timings: [],
    timingsNote:
      "We could not confirm the hours. Most temples in the area close from noon to 4 pm, so arrive in the morning.",
    tips: [
      "It is off the main tourist route. Carry water and snacks.",
      "See it together with Darasuram and Thanjavur to compare all three Chola temples.",
    ],
    sources: [
      wiki("Gangaikonda_Cholapuram"),
      { label: "UNESCO: Great Living Chola Temples", url: "https://whc.unesco.org/en/list/250" },
    ],
  },
  {
    kind: "heritage",
    slug: "alamparai-fort",
    aliases: ["alampara-fort"],
    name: "Alamparai Fort",
    where: "Kadappakkam, on the East Coast Road",
    lat: 12.2661,
    lng: 80.0103,
    photo: "Alamparai_Fort",
    summary:
      "The ruins of a Mughal-era sea fort beside a backwater, about 100 km from Chennai and 50 km from Puducherry.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "Late 17th or early 18th century (sources differ)" },
      { label: "Size", value: "15 acres" },
      { label: "Given to the French", value: "1750" },
      { label: "Demolished", value: "1760, by the British" },
    ],
    history: [
      "The fort was a busy port of the Nawabs of Arcot. Zari cloth, salt and ghee were shipped from its 100 m dock, and coins were made here.",
      "It was given to the French in 1750. The British captured and demolished it in 1760. The 2004 tsunami damaged it further.",
    ],
    built: [
      "The walls are brick and limestone, with brick steps to the top. A tomb stands at the centre.",
    ],
    famous: [
      {
        title: "Ruins by the water",
        text: "The watchtower gives a good view of the backwater and the sea.",
      },
      { title: "Boat rides", text: "Local fishermen take visitors out around the fort." },
      { title: "Film location", text: "Parts of the Tamil film Pithamagan (2003) were shot here." },
    ],
    timings: [],
    timingsNote: UNCONFIRMED,
    tips: [
      "Agree on the boat price before you get in, and ask for a life jacket.",
      "The walls are broken in places. Keep children close.",
    ],
    sources: [wiki("Alamparai_Fort")],
  },
  {
    kind: "heritage",
    slug: "sankagiri-fort",
    aliases: ["sankari-fort"],
    name: "Sankagiri Fort",
    where: "Sankagiri, Salem district",
    lat: 11.4828,
    lng: 77.8683,
    photo: "Sangagiri_hill_3",
    summary:
      "A hill fort with 14 walls between Salem and Erode. Only one side of the hill can be climbed, which made it very hard to attack.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "15th century, Vijayanagara" },
      { label: "Walls", value: "14" },
      { label: "Height", value: "About 707 m" },
      { label: "Looked after by", value: "Archaeological Survey of India" },
    ],
    history: [
      "The fort dates from the Vijayanagara Empire in the 15th century. The British built the last of its walls.",
      "It was an important base for Tipu Sultan and then for the East India Company, which stored taxes from the Kongu region here.",
    ],
    built: [
      "Fourteen walls climb the hill one above another. Inside are a granary, stores for oil and gunpowder, two mosques, two Varadharaja Perumal temples and old British offices.",
    ],
    famous: [
      {
        title: "Fourteen walls",
        text: "You pass through one line of defence after another as you climb.",
      },
      { title: "Tipu Sultan's base", text: "The steep sides made it a strong military post." },
    ],
    timings: [],
    timingsNote: UNCONFIRMED,
    tips: [
      "This is a real climb. Start early, go with others and carry water.",
      "It is 38 km from Salem and 22 km from Erode.",
    ],
    sources: [wiki("Sankagiri_Fort")],
  },
  {
    kind: "heritage",
    slug: "poompuhar",
    aliases: ["poompuhar-beach", "kaveripoompattinam"],
    name: "Poompuhar",
    where: "Mayiladuthurai district",
    lat: 11.1444,
    lng: 79.8544,
    summary:
      "The ancient port of the early Cholas, where the Kaveri meets the sea. Much of the old city is now under water.",
    checked: CHECKED,
    facts: [
      { label: "Old name", value: "Kaveripoompattinam, or Puhar" },
      { label: "Role", value: "Port and early Chola capital" },
      { label: "Finds", value: "Offshore pottery from the 4th century BCE" },
      { label: "In literature", value: "Silappathikaram and Manimekalai" },
    ],
    history: [
      "Two thousand years ago ships from as far as the Roman world traded here. Tamil poems describe horses, pepper, gems and gold in its markets.",
      "Erosion and floods washed away much of the town. Marine archaeologists have found sunken wharves and pier walls off the coast.",
    ],
    built: [
      "Little of the ancient city can be seen on land. What is known comes from Sangam poems and underwater surveys.",
    ],
    famous: [
      {
        title: "The city of Silappathikaram",
        text: "The Tamil epic describes Puhar as a rich city with a busy harbour.",
      },
      {
        title: "The sunken port",
        text: "Remains of wharves and walls lie under the sea. The Underwater Archaeological Site Museum shows finds from there.",
      },
      {
        title: "Silappathikara Art Gallery",
        text: "Scenes from the epic are carved in stone on its walls.",
      },
    ],
    timings: [],
    timingsNote:
      "The beach is open. We could not confirm the hours of the museum and the art gallery.",
    tips: [
      "The sea is rough at the river mouth, so do not swim there.",
      "Combine it with Tharangambadi and Thirukkadaiyur.",
    ],
    sources: [wiki("Puhar,_Mayiladuthurai")],
  },
];
