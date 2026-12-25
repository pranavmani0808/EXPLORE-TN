import type { GuideSource, HeritageGuide } from "./types";

const CHECKED = "2026-12-22";
const wiki = (title: string): GuideSource => ({
  label: `Wikipedia: ${title.replace(/_/g, " ")}`,
  url: `https://en.wikipedia.org/wiki/${encodeURIComponent(title)}`,
});
/** Collects the timings published by the Tamil Nadu HR&CE department and the temples. */
const TIMINGS: GuideSource = {
  label: "Temple Timings (from HR&CE and temple notices)",
  url: "https://temple-timings.com/states/tamil-nadu/",
};
const FESTIVAL_NOTE = "Hours change on festival days, so check with the temple before a long trip.";

export const TEMPLE_GUIDES: HeritageGuide[] = [
  {
    kind: "temple",
    slug: "meenakshi-amman-temple",
    name: "Meenakshi Amman Temple",
    where: "Madurai",
    lat: 9.9195,
    lng: 78.1193,
    photo: "Gopurams_of_the_Madurai_Meenakshi_Temple",
    summary:
      "The temple of Goddess Meenakshi and Lord Sundareswarar (Shiva) at the centre of Madurai. The old city grew around it, and its painted towers can be seen from far away.",
    checked: CHECKED,
    facts: [
      { label: "First mentioned", value: "Tamil texts of the 6th century" },
      { label: "Oldest stonework", value: "1190–1216, Pandya king Kulasekaran I" },
      { label: "Most of what you see", value: "16th–17th century, Madurai Nayaks" },
      { label: "Main deities", value: "Meenakshi (Parvati) and Sundareswarar (Shiva)" },
    ],
    history: [
      "Tamil texts mention a temple here from the 6th century. The oldest stonework that survives was built by the Pandya king Sadayavarman Kulasekaran I, who ruled from 1190 to 1216.",
      "The temple was badly damaged in the 14th century when armies of the Delhi Sultanate reached Madurai. After the Vijayanagara Empire took the city in 1378, the temple was repaired and reopened.",
      "The Madurai Nayaks then rebuilt and enlarged it through the 16th and 17th centuries. Thirumalai Nayak, who ruled from 1623 to 1659, added many of the halls and towers.",
    ],
    built: [
      "The temple is built in the Dravidian style: shrines at the centre, walled courtyards around them, and tall gateway towers (gopurams) on every side.",
      "The south tower is the tallest at about 170 ft (52 m) and carries more than 1,500 painted figures. The east tower is the oldest.",
      "The Thousand Pillar Hall actually has 985 carved pillars.",
    ],
    famous: [
      {
        title: "Meenakshi comes first",
        text: "The goddess is the main deity here, and visitors traditionally worship her before Sundareswarar.",
      },
      {
        title: "The painted towers",
        text: "Gods, animals and guardians cover the gateway towers from top to bottom.",
      },
      {
        title: "The Thousand Pillar Hall",
        text: "A hall of 985 carved pillars, now with a display of temple art.",
      },
      {
        title: "Chithirai festival",
        text: "The wedding of Meenakshi and Sundareswarar is one of the largest festivals in Tamil Nadu.",
      },
    ],
    timings: [
      { label: "Morning", value: "5:00 am – 12:30 pm" },
      { label: "Evening", value: "4:00 pm – 10:00 pm" },
      { label: "Pooja times", value: "5:30, 6:30 and 10:30 am; 4:30 and 7:30 pm" },
      { label: "Night ceremony (Palliyarai)", value: "9:30 – 10:00 pm" },
      { label: "Thousand Pillar Hall", value: "9:00 am – 6:00 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    tickets: "Entry is free. Special entry is ₹50 for one shrine or ₹100 for both.",
    festivals: [
      {
        title: "Chithirai festival",
        text: "April to May. The celestial wedding, and the city's biggest crowds.",
      },
      { title: "Float festival (Teppam)", text: "January to February." },
    ],
    tips: [
      "Phones, cameras and bags are not allowed inside. Leave them in your room or at the counters outside.",
      "Vehicles stop about 1 km from the temple, so plan a short walk.",
      "Come at opening time or after 7 pm for a calmer visit. The shrines are closed from 12:30 to 4 pm.",
    ],
    sources: [
      { label: "Official temple website (HR&CE)", url: "https://maduraimeenakshi.hrce.tn.gov.in" },
      TIMINGS,
      wiki("Meenakshi_Temple"),
    ],
  },
  {
    kind: "temple",
    slug: "thirupparankundram-temple",
    aliases: ["thirupparankundram-murugan-temple"],
    name: "Thirupparankundram Murugan Temple",
    where: "Thirupparankundram, Madurai",
    lat: 9.8798,
    lng: 78.0711,
    photo: "Thirupparankundram_cave_temple",
    summary:
      "A Murugan temple cut into the side of a granite hill. It is the first of the six abodes of Murugan (Arupadai Veedu) and is known as the place of his wedding with Deivanai.",
    checked: CHECKED,
    facts: [
      { label: "Original temple", value: "6th century, Pandyas" },
      { label: "Pillared halls", value: "Added by the Madurai Nayaks" },
      { label: "Main deities", value: "Murugan with Deivanai" },
      { label: "Arupadai Veedu", value: "First of the six abodes" },
    ],
    history: [
      "Wikipedia dates the first temple to the Pandyas in the 6th century; other sources give the 8th century for the rock-cut shrine.",
      "The hill is older as a sacred place. Two caves near the top have stone beds with Tamil-Brahmi writing from around the 1st century BCE, possibly linked to Jain monks.",
      "The Sangam poem Tirumurugatruppadai lists this hill first among the six shrines of Murugan. The Madurai Nayaks later added the pillared halls at the front.",
    ],
    built: [
      "The main shrines are carved directly into the hill, so you climb through built halls and finish inside the rock itself.",
      "Murugan, Shiva, Vishnu, Vinayaka and Durga are all housed in the main shrine.",
    ],
    famous: [
      {
        title: "Murugan's wedding place",
        text: "By tradition Murugan married Deivanai, the daughter of Indra, here after his victory at Tiruchendur.",
      },
      {
        title: "Five deities in one rock shrine",
        text: "Few temples have Murugan, Shiva and Vishnu together in the same rock-cut sanctum.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 12:00 pm" },
      { label: "Evening", value: "4:00 pm – 8:30 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Skanda Sashti", text: "October to November. The most important festival here." },
      { title: "Panguni Uthiram", text: "March to April, linked with the divine wedding." },
    ],
    tips: [
      "It is a suburb of Madurai, so it pairs well with the Meenakshi temple on the same day.",
      "Weddings are common here, and auspicious days are busy.",
    ],
    sources: [TIMINGS, wiki("Thirupparamkunram_Murugan_temple")],
  },
  {
    kind: "temple",
    slug: "alagar-kovil",
    name: "Alagar Kovil",
    where: "Alagar Hills, Madurai",
    lat: 10.0736,
    lng: 78.2144,
    photo: "AzhagarKovil_Madurai",
    summary:
      "A large Vishnu temple at the foot of the Alagar Hills, 21 km from Madurai. Its deity Kallalagar travels to the Vaigai river each year in the Chithirai festival.",
    checked: CHECKED,
    facts: [
      { label: "Builders", value: "Pandyas, with later Vijayanagara and Nayak work" },
      { label: "Main deity", value: "Vishnu as Kallalagar" },
      { label: "Tower", value: "5 tiers" },
      { label: "Status", value: "One of the 108 Divya Desams" },
    ],
    history: [
      "The temple belongs to the Pandya period. Jatavarman Sundara Pandyan, who ruled from 1251 to 1270, covered its vimana with gold.",
      "The Vijayanagara emperor Krishnadevaraya also supported the temple, and later rulers of Madurai added to it.",
    ],
    built: [
      "The complex covers about 2 acres inside granite walls, with a five-tier gateway tower at the entrance.",
    ],
    famous: [
      {
        title: "Kallalagar's journey to Madurai",
        text: "In the Chithirai festival the deity is carried from the hills into the Vaigai river, watched by huge crowds.",
      },
      {
        title: "Divya Desam",
        text: "It is one of the 108 Vishnu temples praised in the hymns of the Alvars.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 12:30 pm" },
      { label: "Evening", value: "3:30 pm – 8:00 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Chithirai festival", text: "April to May. The procession to the Vaigai river." },
    ],
    tips: [
      "Pazhamudircholai Murugan Temple is 4 km further up the same hill, so see both in one trip.",
    ],
    sources: [TIMINGS, wiki("Alagar_Koyil")],
  },
  {
    kind: "temple",
    slug: "pazhamudircholai-temple",
    aliases: ["pazhamudircholai-murugan-temple"],
    name: "Pazhamudircholai Murugan Temple",
    where: "Alagar Hills, Madurai",
    lat: 10.0886,
    lng: 78.2231,
    photo: "Pazhamudhircholai_Koil",
    summary:
      "The sixth abode of Murugan, in the forest above Alagar Kovil. People visit for the story of Avvaiyar and the naaval fruit, and for the Noopura Gangai spring.",
    checked: CHECKED,
    facts: [
      { label: "Mentioned in", value: "Sangam poem Tirumurugatruppadai" },
      { label: "Main deity", value: "Murugan" },
      { label: "Arupadai Veedu", value: "Sixth of the six abodes" },
    ],
    history: [
      "The hill is one of the six Murugan shrines named in the Sangam poem Tirumurugatruppadai.",
      "In earlier times only the vel, the spear of Murugan, was worshipped here. The temple building came later.",
    ],
    built: ["It is a small hill temple surrounded by forest, not a large walled complex."],
    famous: [
      {
        title: "Avvaiyar and the naaval fruit",
        text: "Murugan, disguised as a cowherd boy in a tree, is said to have teased the poet Avvaiyar by asking if she wanted hot or cold fruit.",
      },
      {
        title: "Noopura Gangai",
        text: "A sacred spring higher up the hill where many visitors bathe or collect water.",
      },
    ],
    timings: [
      { label: "Morning", value: "5:30 am – 1:00 pm" },
      { label: "Evening", value: "4:00 pm – 9:00 pm" },
    ],
    timingsNote: "Some listings give 6:00 am to 6:00 pm, so plan to arrive before the evening.",
    festivals: [{ title: "Skanda Sashti", text: "October to November." }],
    tips: ["The hill road can close in heavy rain.", "It is 4 km above Alagar Kovil by road."],
    sources: [TIMINGS, wiki("Pazhamudircholai")],
  },
  {
    kind: "temple",
    slug: "palani-murugan-temple",
    name: "Palani Murugan Temple",
    where: "Palani, Dindigul district",
    lat: 10.4387,
    lng: 77.5203,
    photo: "Palani_Murugan_Hill_Temple.jpg",
    summary:
      "The hilltop temple of Dhandayuthapani, one of the six abodes of Murugan and one of the most visited temples in Tamil Nadu. You can climb the steps, or take the winch or ropeway.",
    checked: CHECKED,
    facts: [
      { label: "By tradition built by", value: "Chera king Cheraman Perumal" },
      { label: "Period", value: "2nd to 5th century (traditional)" },
      { label: "Main deity", value: "Murugan as Dhandayuthapani" },
      { label: "Hill", value: "Sivagiri" },
    ],
    history: [
      "Tradition says the Chera king Cheraman Perumal built the temple after Murugan appeared in his dream. The date usually given is between the 2nd and 5th centuries.",
      "The idol is said to have been made by the sage Bogar from navapashanam, a mixture of nine substances. A shrine to Bogar is inside the temple.",
    ],
    built: [
      "The sanctum stands on top of the hill under a gold-covered vimana. Steps, a gentler elephant path, a winch and a ropeway lead up to it.",
    ],
    famous: [
      {
        title: "The navapashanam idol",
        text: "The idol is believed to have healing power, which is why items used in its abhishekam are valued by devotees.",
      },
      {
        title: "Kavadi",
        text: "Pilgrims walk long distances carrying kavadi, above all for Thai Poosam.",
      },
    ],
    timings: [{ label: "Every day", value: "5:30 am – 9:00 pm, no midday break" }],
    timingsNote: FESTIVAL_NOTE,
    tickets:
      "Free darshan is available. Special darshan is reported at about ₹100 to ₹300; confirm at the counter.",
    festivals: [
      { title: "Thai Poosam", text: "January to February. The busiest time of the year." },
      { title: "Panguni Uthiram", text: "March to April." },
      { title: "Vaikasi Visakam", text: "May to June." },
      { title: "Skanda Sashti", text: "October to November." },
    ],
    tips: [
      "The winch and ropeway stop in bad weather and for maintenance, so ask before you plan around them.",
      "The stone steps get hot by late morning. Climb early.",
    ],
    sources: [TIMINGS, wiki("Palani_Murugan_Temple")],
  },
  {
    kind: "temple",
    slug: "arunachaleswarar-temple",
    aliases: ["tiruvannamalai-temple"],
    name: "Arunachaleswarar Temple",
    where: "Tiruvannamalai",
    lat: 12.2319,
    lng: 79.0677,
    photo: "Thiruvannamalai,_Arunachalesvara_Temple",
    summary:
      "The great Shiva temple at the foot of Arunachala hill, also called Annamalaiyar Temple. Here Shiva is worshipped as fire, one of the five elements.",
    checked: CHECKED,
    facts: [
      { label: "Present structure begun", value: "9th century, Cholas" },
      { label: "East Rajagopuram", value: "About 66 m, inscription of 1572" },
      { label: "Size", value: "About 25 acres" },
      { label: "Pancha Bhoota", value: "Fire" },
    ],
    history: [
      "The stone temple dates from the Chola kings of the 9th century, and inscriptions record gifts from many later rulers.",
      "The Vijayanagara emperor Krishnadevaraya began the tall eastern tower. It was completed under Sevappa Nayak, as an inscription of 1572 records.",
    ],
    built: [
      "Walls and four gateway towers enclose about 25 acres of courtyards, with a thousand-pillar hall from the Vijayanagara period inside.",
    ],
    famous: [
      {
        title: "Karthigai Deepam",
        text: "A huge flame is lit on top of the hill and can be seen from many kilometres away.",
      },
      {
        title: "Girivalam",
        text: "On full moon nights very large numbers of people walk around the hill, a circuit of about 14 km.",
      },
      { title: "The fire element", text: "It is one of the five Pancha Bhoota temples of Shiva." },
    ],
    timings: [{ label: "Every day", value: "5:30 am – 8:00 pm (published hours)" }],
    timingsNote:
      "Hours are different during Karthigai Deepam and on full moon days. Check before you travel.",
    festivals: [
      { title: "Karthigai Deepam", text: "November to December." },
      { title: "Full moon girivalam", text: "Every month." },
    ],
    tips: [
      "Avoid full moon days if you want a quiet darshan.",
      "Walk girivalam in the evening or early morning. The road is hot in the day.",
    ],
    sources: [TIMINGS, wiki("Arunachalesvara_Temple")],
  },
  {
    kind: "temple",
    slug: "srivilliputhur-andal-temple",
    name: "Srivilliputhur Andal Temple",
    where: "Srivilliputhur, Virudhunagar district",
    lat: 9.5097,
    lng: 77.6322,
    photo: "Srivilliputhur-Rajagopuram",
    summary:
      "The birthplace of the poet-saint Andal and of her father Periyalvar. Its tall tower is one of the best known in Tamil Nadu.",
    checked: CHECKED,
    facts: [
      { label: "Inscriptions from", value: "10th century" },
      { label: "Rajagopuram", value: "About 192–194 ft" },
      { label: "Main deities", value: "Vatapatrasayi (Vishnu) and Andal" },
      { label: "Status", value: "One of the 108 Divya Desams" },
    ],
    history: [
      "Two of the twelve Alvar saints, Periyalvar and Andal, are linked with this town. By tradition Periyalvar found Andal as a baby in the temple garden.",
      "Inscriptions here begin in the 10th century. Thirumalai Nayak of Madurai carried out large renovations in the 17th century.",
    ],
    built: [
      "There are two connected parts: the Vatapatrasayi temple with the great tower, and the Andal temple beside it.",
    ],
    famous: [
      {
        title: "Andal's Thiruppavai",
        text: "The 30 verses she composed are sung across Tamil Nadu every morning in the month of Margazhi.",
      },
      {
        title: "The tower and the state emblem",
        text: "Many people believe the Tamil Nadu emblem shows this tower. The claim is disputed.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 1:00 pm" },
      { label: "Evening", value: "4:00 pm – 9:00 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Aadi Pooram", text: "July to August. Andal's birth star, with a car festival." },
    ],
    tips: ["It is about 80 km from Madurai, an easy day trip."],
    sources: [TIMINGS, wiki("Srivilliputhur_Andal_Temple")],
  },
  {
    kind: "temple",
    slug: "ekambareswarar-temple",
    name: "Ekambareswarar Temple",
    where: "Kanchipuram",
    lat: 12.8475,
    lng: 79.6997,
    photo: "Ekambareswarar5",
    summary:
      "The largest Shiva temple in Kanchipuram and the earth temple among the five Pancha Bhoota shrines. The lingam is believed to be made of sand.",
    checked: CHECKED,
    facts: [
      { label: "In existence since", value: "At least 600 CE" },
      { label: "Builders", value: "Pallavas, then Cholas and Vijayanagara" },
      { label: "South tower", value: "11 storeys, about 57–59 m" },
      { label: "Pancha Bhoota", value: "Earth" },
    ],
    history: [
      "A temple has stood here since at least 600 CE. The Pallavas built an early structure, and the Cholas rebuilt it.",
      "The Vijayanagara emperor Krishnadevaraya, who ruled from 1509 to 1529, built the 11-storey southern tower.",
    ],
    built: [
      "The complex covers about 23 acres, with long pillared corridors around the sanctum and a thousand-pillar hall.",
    ],
    famous: [
      {
        title: "The sand lingam",
        text: "Parvati is said to have made it herself and embraced it to protect it from a flood.",
      },
      { title: "The mango tree", text: "The temple's sacred mango tree is said to be very old." },
      { title: "The earth element", text: "It is one of the five Pancha Bhoota temples of Shiva." },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 12:30 pm" },
      { label: "Evening", value: "4:00 pm – 8:30 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      {
        title: "Panguni Uthiram",
        text: "March to April. The main festival, about the divine wedding.",
      },
    ],
    tips: [
      "Kanchipuram's big temples all close around noon. Start at 6 am to fit in three or four before lunch.",
    ],
    sources: [TIMINGS, wiki("Ekambareswarar_Temple_(Kanchipuram)")],
  },
  {
    kind: "temple",
    slug: "jambukeswarar-temple",
    name: "Jambukeswarar Temple, Thiruvanaikaval",
    where: "Thiruvanaikaval, Tiruchirappalli",
    lat: 10.8534,
    lng: 78.7054,
    photo: "Tiruvanaikaval5",
    summary:
      "The water temple among the five Pancha Bhoota shrines. An underground spring keeps the sanctum floor wet.",
    checked: CHECKED,
    facts: [
      { label: "By tradition built by", value: "Kocengannan, an early Chola king" },
      { label: "Inscriptions", value: "11th–12th century" },
      { label: "Outer wall", value: "About 1.6 km long, 25 ft high" },
      { label: "Pancha Bhoota", value: "Water" },
    ],
    history: [
      "Tradition credits the early Chola king Kocengannan. Chola inscriptions of the 11th and 12th centuries are found in the temple.",
      "The Hoysala king Someswara added to it around 1236–37.",
    ],
    built: [
      "Five walled courtyards surround the sanctum, and one hall has 796 pillars.",
      "The sanctum doorway is only about 4 ft by 2.5 ft. Tradition says Kocengannan made it small so that no elephant could enter.",
    ],
    famous: [
      {
        title: "Water in the sanctum",
        text: "The lingam stands over a natural spring, and water seeps up around it.",
      },
      {
        title: "The spider and the elephant",
        text: "In the temple's legend, a spider and an elephant both worshipped the lingam here and quarrelled over it.",
      },
    ],
    timings: [
      { label: "Monday to Thursday", value: "6:00 am – 1:00 pm, 3:00 pm – 9:00 pm" },
      { label: "Friday to Sunday", value: "6:00 am – 9:00 pm" },
    ],
    timingsNote:
      "Confirm the afternoon hours with the temple if you plan to arrive between 1 and 3 pm.",
    festivals: [{ title: "Panguni Brahmotsavam", text: "March to April." }],
    tips: ["Srirangam is very close, so visit both on the same day."],
    sources: [TIMINGS, wiki("Jambukeswarar_Temple,_Thiruvanaikaval")],
  },
  {
    kind: "temple",
    slug: "chidambaram-nataraja-temple",
    name: "Thillai Nataraja Temple",
    where: "Chidambaram, Cuddalore district",
    lat: 11.3992,
    lng: 79.6934,
    photo: "Le_temple_de_Shiva_Nataraja",
    summary:
      "The temple of Nataraja, Shiva as the cosmic dancer. It stands for space, the fifth of the Pancha Bhoota elements, and has a famous golden roof.",
    checked: CHECKED,
    facts: [
      { label: "In existence", value: "Before the 7th century" },
      { label: "Golden roof", value: "Parantaka Chola I, 10th century" },
      { label: "Most of the present temple", value: "Late 12th – early 13th century" },
      { label: "Size", value: "About 40 acres, 9 towers" },
    ],
    history: [
      "Saints of the 7th century already sang about a temple here. The Chola king Parantaka I covered its roof with gold in the 10th century.",
      "Most of the present buildings date from the late 12th and early 13th centuries, with later additions.",
      "The temple is run by the Podhu Dikshitars, a hereditary community of priests.",
    ],
    built: [
      "Four large towers mark the directions, and nine gopurams stand in all across about 40 acres.",
      "The gateway walls carry carvings of the 108 karanas, the dance poses of Bharatanatyam tradition.",
    ],
    famous: [
      {
        title: "Shiva as the dancer",
        text: "Nataraja, Shiva as Lord of Dance, is the main deity here.",
      },
      {
        title: "The Chidambara Rahasyam",
        text: "Behind two curtains is an empty space with golden bilva leaves. It stands for the formless Shiva.",
      },
      {
        title: "The 108 dance poses",
        text: "The carvings are an important record of classical dance.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 12:00 pm" },
      { label: "Evening", value: "5:00 pm – 10:00 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Arudra Darshanam", text: "December to January." },
      { title: "Natyanjali dance festival", text: "February to March, around Maha Shivaratri." },
      { title: "Aani Thirumanjanam", text: "June to July." },
    ],
    tips: [
      "The evening session starts at 5 pm, an hour later than most temples.",
      "The Rahasyam is shown only during the pooja times.",
    ],
    sources: [TIMINGS, wiki("Nataraja_Temple,_Chidambaram")],
  },
  {
    kind: "temple",
    slug: "kapaleeshwarar-temple",
    name: "Kapaleeshwarar Temple",
    where: "Mylapore, Chennai",
    lat: 13.0335,
    lng: 80.2697,
    photo: "Kapaleeswarar1",
    summary:
      "The heart of old Mylapore: a Shiva temple with a colourful tower, a large tank and one of Chennai's best-loved festivals.",
    checked: CHECKED,
    facts: [
      { label: "First temple", value: "7th century, Pallavas, near the shore" },
      { label: "Present temple", value: "Rebuilt 16th–17th century" },
      { label: "Tower", value: "About 120 ft, built in 1906" },
      { label: "Main deities", value: "Kapaleeshwarar (Shiva) and Karpagambal" },
    ],
    history: [
      "The first temple was built near the seashore around the 7th century, in Pallava times.",
      "That temple was lost, and the present one was built further inland in the 16th–17th century. The main tower was added in 1906.",
    ],
    built: [
      "The temple has gateways on the east and west. The tank on the west side measures about 190 m by 143 m.",
    ],
    famous: [
      {
        title: "The peahen legend",
        text: "Parvati is said to have worshipped Shiva here as a peahen (mayil), which gave Mylapore its name.",
      },
      {
        title: "Arubathimoovar",
        text: "The procession of the 63 Nayanmar saints fills the streets of Mylapore.",
      },
    ],
    timings: [
      { label: "Morning", value: "5:30 am – 12:30 pm" },
      { label: "Evening", value: "4:00 pm – 9:30 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [{ title: "Panguni festival and Arubathimoovar", text: "March to April." }],
    tips: [
      "Come in the evening and walk the streets around the temple.",
      "Use the bus or train. Parking around the temple is hard.",
    ],
    sources: [TIMINGS, wiki("Kapaleeshwarar_Temple")],
  },
  {
    kind: "temple",
    slug: "airavatesvara-temple",
    name: "Airavatesvara Temple",
    where: "Darasuram, near Kumbakonam",
    lat: 10.9484,
    lng: 79.3567,
    photo: "A_different_view_of_Airavatesvara_Temple",
    summary:
      "A 12th-century Chola temple known for very fine stone carving. It is one of the three Great Living Chola Temples on the UNESCO World Heritage list.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "12th century" },
      { label: "Built by", value: "Rajaraja Chola II" },
      { label: "Vimana", value: "24 m" },
      { label: "Status", value: "UNESCO World Heritage Site" },
    ],
    history: [
      "Rajaraja Chola II built the temple in the 12th century. It is smaller than the great temples at Thanjavur and Gangaikonda Cholapuram, but more richly decorated.",
      "It is named after Airavata, the white elephant of Indra, who is said to have regained his colour by bathing in the tank here.",
    ],
    built: [
      "The temple was designed after a chariot, the kind used to carry the deity in festival processions.",
    ],
    famous: [
      {
        title: "The chariot design",
        text: "It is classed as a Karakkoil, a temple shaped like a festival chariot.",
      },
      {
        title: "The white elephant",
        text: "The legend of Airavata is carved in stone in the inner shrine.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 12:00 pm" },
      { label: "Evening", value: "4:00 pm – 7:00 pm" },
    ],
    timingsNote:
      "Some listings give a later closing time of 8:30 pm. Arrive before 6 pm to be safe.",
    tips: [
      "Late afternoon light is best for the carvings.",
      "It is a few kilometres from Kumbakonam and easy to combine with the temples there.",
    ],
    sources: [
      TIMINGS,
      wiki("Airavatesvara_Temple"),
      { label: "UNESCO: Great Living Chola Temples", url: "https://whc.unesco.org/en/list/250" },
    ],
  },
  {
    kind: "temple",
    slug: "kanchi-kamakshi-amman",
    name: "Kanchi Kamakshi Amman Temple",
    where: "Kanchipuram",
    lat: 12.8407,
    lng: 79.7032,
    photo: "Sri_Kanchi_Kamakshi_Ambal_Devasthanam",
    summary:
      "The temple of Goddess Kamakshi, one of the most important goddess shrines in South India.",
    checked: CHECKED,
    facts: [
      { label: "First built", value: "Pallava period, 5th–8th century" },
      { label: "Changed in", value: "14th and 17th centuries" },
      { label: "Size", value: "About 5 acres" },
      { label: "Status", value: "Shakta Pitha" },
    ],
    history: [
      "The temple is believed to have been founded by the Pallavas, whose capital was Kanchipuram. It was altered in the 14th and 17th centuries.",
      "By tradition the philosopher Adi Shankara consecrated the Sri Chakra in front of the goddess. The temple is run by the Kanchi Kamakoti Peetam.",
    ],
    built: [
      "The temple covers about 5 acres. The goddess is shown seated, with Shiva, Vishnu and Brahma beside her, and smaller shrines to Adi Shankara and Saraswati stand around the sanctum.",
    ],
    famous: [
      {
        title: "The Sri Chakra",
        text: "Kamakshi is worshipped together with the Sri Chakra placed in front of her.",
      },
      {
        title: "Shakta Pitha",
        text: "It is counted among the 18 main Shakta Pithas, the holy seats of the goddess.",
      },
    ],
    timings: [
      { label: "Morning", value: "5:30 am – 12:00 pm" },
      { label: "Evening", value: "3:30 pm – 8:30 pm" },
      { label: "Pooja times", value: "7:30 and 11:00 am; 4:00, 7:30 and 8:30 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Masi Mahotsavam", text: "February to March." },
      { title: "Navaratri", text: "September to October." },
    ],
    tips: ["Fridays and full moon days are crowded."],
    sources: [TIMINGS, wiki("Kamakshi_Amman_Temple")],
  },
  {
    kind: "temple",
    slug: "kailasanathar-temple",
    aliases: ["kailasanathar-temple-kanchipuram"],
    name: "Kailasanathar Temple, Kanchipuram",
    where: "Kanchipuram",
    lat: 12.8422,
    lng: 79.6897,
    photo: "Kancheepuram_Kailasanathar_Temple",
    summary:
      "Kanchipuram's oldest structural temple, built around 700 CE. It is quiet, beautifully carved and very different from the city's busy shrines.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "Around 700 CE" },
      { label: "Built by", value: "Narasimhavarman II (Rajasimha), Pallava" },
      { label: "Front added by", value: "Mahendravarman III, his son" },
      { label: "Material", value: "Granite base, sandstone walls" },
    ],
    history: [
      "The Pallava king Narasimhavarman II built the temple around 700 CE, and his son Mahendravarman III added the front.",
      "Before this, Pallava temples were mostly cut out of rock. This was among the first in the region to be built up from blocks of stone.",
    ],
    built: [
      "The base is hard granite, and the walls above are softer sandstone, which allowed deep carving. Small shrines line the courtyard wall on all sides.",
    ],
    famous: [
      {
        title: "Rows of small shrines",
        text: "They surround the main shrine, many with carved panels of Shiva.",
      },
      {
        title: "Traces of old murals",
        text: "Bits of Pallava painting survive on the inner walls.",
      },
    ],
    timings: [],
    timingsNote:
      "We could not confirm the opening hours. Most Kanchipuram temples close around noon and reopen by 4 pm, so go in the morning and ask locally.",
    tips: ["Go in the morning, when the light falls on the carvings and it is cool."],
    sources: [wiki("Kailasanathar_Temple,_Kanchipuram")],
  },
  {
    kind: "temple",
    slug: "varadharaja-perumal-temple",
    name: "Varadharaja Perumal Temple",
    where: "Kanchipuram",
    lat: 12.8197,
    lng: 79.7244,
    photo: "Varadharaja_Perumal_Temple_8",
    summary:
      "The main Vishnu temple of Kanchipuram, known for its carved hall, its stone chains and the rare Atthi Varadar darshan.",
    checked: CHECKED,
    facts: [
      { label: "Renovated", value: "1053, Cholas" },
      { label: "Size", value: "About 23 acres" },
      { label: "Inscriptions", value: "About 350" },
      { label: "Status", value: "One of the 108 Divya Desams" },
    ],
    history: [
      "The Cholas renovated the temple in 1053 and later kings kept adding to it. Around 350 inscriptions record gifts from many dynasties.",
    ],
    built: [
      "The complex covers about 23 acres with 389 pillared halls. The hundred-pillar hall has carvings of the Ramayana and Mahabharata, and a huge chain cut from a single stone.",
    ],
    famous: [
      {
        title: "Atthi Varadar",
        text: "A wooden idol of the deity is kept in the temple tank and brought out for worship once in 40 years, for 48 days.",
      },
      {
        title: "The gold and silver lizards",
        text: "Visitors touch the two lizards on the ceiling for good luck.",
      },
      {
        title: "The stone chain",
        text: "A favourite example of the skill of the temple's sculptors.",
      },
    ],
    timings: [
      { label: "Morning", value: "7:30 am – 12:30 pm" },
      { label: "Evening", value: "3:30 pm – 8:00 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Vaigasi Brahmotsavam", text: "May to June, with the Garuda procession." },
    ],
    tips: ["Leave time for the hundred-pillar hall and its stone chain."],
    sources: [TIMINGS, wiki("Varadharaja_Perumal_Temple,_Kanchipuram")],
  },
  {
    kind: "temple",
    slug: "samayapuram-mariamman-temple",
    name: "Samayapuram Mariamman Temple",
    where: "Samayapuram, near Tiruchirappalli",
    lat: 10.9258,
    lng: 78.7428,
    photo: "Samayapuram_Mariyamman_Temple_Entrance",
    summary:
      "One of the most visited Amman temples in Tamil Nadu. People come to pray for health and to keep vows.",
    checked: CHECKED,
    facts: [
      { label: "Present form", value: "Early 18th century, Madurai Nayaks" },
      { label: "Worship here", value: "More than 700 years, says HR&CE" },
      { label: "Main deity", value: "Mariamman" },
      { label: "Idol", value: "Sand, clay and herbs" },
    ],
    history: [
      "The temple took its present form in the early 18th century under the Nayak king Vijayaranga. HR&CE says worship here goes back more than 700 years.",
    ],
    built: [
      "The idol is made of sand, clay and herbs, not stone, so the usual abhishekam is not done on the main idol.",
    ],
    famous: [
      {
        title: "One of the busiest Amman temples",
        text: "The temple draws very large crowds, most of all on Sundays, Tuesdays and Fridays.",
      },
      {
        title: "The goddess who fasts",
        text: "In the Pachai Pattini fast, for 28 days from the last Sunday of Masi, the usual cooked offering is not made to the goddess.",
      },
    ],
    timings: [
      { label: "Every day", value: "5:30 am – 9:00 pm, no midday break" },
      { label: "Pooja times", value: "6 am, 8 am, 12 noon, 6 pm, 8 pm and 9 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [
      { title: "Poochorithal", text: "February to March. Flowers are showered on the goddess." },
      { title: "Chithirai car festival", text: "April." },
    ],
    tips: ["Sundays, Tuesdays and Fridays are the busiest. Choose another day for a short wait."],
    sources: [TIMINGS, wiki("Samayapuram_Mariamman_Temple")],
  },
  {
    kind: "temple",
    slug: "suchindram-thanumalayan-temple",
    name: "Suchindram Thanumalayan Temple",
    where: "Suchindram, Kanniyakumari district",
    lat: 8.1561,
    lng: 77.465,
    photo: "SUCHINDAM",
    summary:
      "A temple where Shiva, Vishnu and Brahma are worshipped as one. It is known for musical stone pillars and a giant Hanuman.",
    checked: CHECKED,
    facts: [
      { label: "Early temple", value: "9th century, Cholas" },
      { label: "Later builders", value: "Thirumalai Nayak and the Travancore kings" },
      { label: "Tower", value: "About 44 m" },
      { label: "Main deity", value: "Thanumalayan: Shiva, Vishnu and Brahma" },
    ],
    history: [
      "The earliest parts are from the Cholas in the 9th century. Thirumalai Nayak and the kings of Travancore expanded it later.",
      "The Hanuman statue was buried in 1740 for fear of an attack and forgotten. It was found again in 1930.",
    ],
    built: [
      "The white gateway tower is about 44 m tall and covered with figures of the gods. Four pillars in the hall, 18 ft tall, are cut from single stones and give musical notes when tapped.",
    ],
    famous: [
      {
        title: "Three gods in one",
        text: "The name joins Sthanu (Shiva), Mal (Vishnu) and Ayan (Brahma).",
      },
      { title: "The musical pillars", text: "Tapping the thin columns gives different notes." },
      { title: "The 22 ft Hanuman", text: "Carved from a single block of granite." },
    ],
    timings: [],
    timingsNote:
      "We could not confirm the exact hours. Daily rituals run between about 5:30 am and 9:00 pm, usually with a midday break.",
    festivals: [{ title: "Margazhi festival", text: "December to January, with the temple cars." }],
    tips: ["It is on the way between Nagercoil and Kanniyakumari."],
    sources: [wiki("Thanumalayan_Temple")],
  },
  {
    kind: "temple",
    slug: "thirukadaiyur-temple",
    name: "Thirukkadaiyur Abirami Temple",
    where: "Thirukkadaiyur, Mayiladuthurai district",
    lat: 11.0775,
    lng: 79.8183,
    photo: "Amirthakadeswarar_Temple",
    summary:
      "The temple where Shiva saved the boy Markandeya from death. Couples come from everywhere to celebrate their 60th and 80th birthdays.",
    checked: CHECKED,
    facts: [
      { label: "Stone temple", value: "9th century, Cholas" },
      { label: "Later additions", value: "Thanjavur Nayaks" },
      { label: "Main deities", value: "Amritaghateswarar (Shiva) and Abirami" },
      { label: "Status", value: "One of the eight Ashta Veerattanam temples" },
    ],
    history: [
      "The stone temple was built in Chola times in the 9th century and expanded by the Thanjavur Nayaks. Inscriptions go back to Rajaraja Chola I.",
      "The deity is praised in the 7th-century Tevaram hymns.",
    ],
    built: [
      "Several walled courtyards surround the shrine of Shiva. Abirami has her own separate shrine.",
    ],
    famous: [
      {
        title: "Markandeya and Yama",
        text: "Shiva defeated Yama, the god of death, to save his young devotee. The story is why people pray here for long life.",
      },
      {
        title: "60th and 80th birthday weddings",
        text: "Couples marry again here to mark the milestone.",
      },
      {
        title: "Abirami Anthathi",
        text: "The poet Abirami Pattar is said to have sung his 100 verses here.",
      },
    ],
    timings: [],
    timingsNote:
      "We could not confirm the opening hours. Contact the temple before you travel, above all for a birthday ceremony.",
    tips: [
      "Birthday ceremonies need to be booked ahead with the temple.",
      "Tharangambadi and its Danish fort are close by on the coast.",
    ],
    sources: [wiki("Amritaghateswarar-Abirami_Temple,_Thirukkadaiyur")],
  },
  {
    kind: "temple",
    slug: "vaitheeswaran-koil",
    name: "Vaitheeswaran Koil",
    where: "Vaitheeswarankoil, Mayiladuthurai district",
    lat: 11.195,
    lng: 79.7142,
    photo: "Vaitheeswarankovil5",
    summary:
      "The temple of Shiva as the divine healer, and the Navagraha temple for Mars (Sevvai).",
    checked: CHECKED,
    facts: [
      { label: "Inscriptions from", value: "Kulothunga Chola I, 1070–1120" },
      { label: "Main deity", value: "Vaidyanathar (Shiva)" },
      { label: "Navagraha", value: "Mars (Angaraka, Sevvai)" },
    ],
    history: [
      "The temple is praised in the 7th-century Tevaram hymns. Its inscriptions mostly belong to Kulothunga Chola I, with gifts later from the Nayaks and Marathas of Thanjavur.",
    ],
    built: [
      "The main shrine faces west, which is unusual. The Siddhamirtham tank stands inside the complex.",
    ],
    famous: [
      {
        title: "Prayers for healing",
        text: "Shiva is worshipped here as the healer. Devotees offer salt and pepper and pray for relief from illness.",
      },
      {
        title: "The Mars temple",
        text: "It is one of the nine Navagraha temples and stands for Mars (Angaraka).",
      },
      {
        title: "Naadi astrology",
        text: "The village is known for palm-leaf readers. This is a private business, not part of the temple.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 11:00 am" },
      { label: "Evening", value: "4:00 pm – 8:30 pm" },
    ],
    timingsNote:
      "Some listings keep the temple open until 1:00 pm. Arrive before 11 am to be safe.",
    tips: [
      "It is 27 km from Chidambaram and 7 km from Sirkazhi.",
      "Agree on the price before any palm-leaf reading.",
    ],
    sources: [TIMINGS, wiki("Vaitheeswaran_Koil")],
  },
  {
    kind: "temple",
    slug: "thiruvarur-thyagaraja-temple",
    name: "Thyagaraja Temple, Thiruvarur",
    where: "Thiruvarur",
    lat: 10.7761,
    lng: 79.6347,
    photo: "Thiruvarur001",
    summary:
      "One of the biggest temple complexes in Tamil Nadu, known for its huge tank and its giant temple car.",
    checked: CHECKED,
    facts: [
      { label: "Origin", value: "7th century, Pallava period" },
      { label: "Built in stone", value: "Rajendra Chola I, 1012–44" },
      { label: "Towers", value: "9 gopurams" },
      { label: "Main deity", value: "Thyagaraja (Shiva)" },
    ],
    history: [
      "A temple stood here in the 7th century. It was rebuilt in stone under Rajendra Chola I, and Kulothunga Chola III added to it.",
    ],
    built: [
      "Nine gateway towers and many shrines and halls fill the complex. The Kamalalayam tank beside it covers about as much land as the temple itself, around 17 acres.",
    ],
    famous: [
      {
        title: "The Aazhi Ther",
        text: "The temple car weighs about 300 tonnes and stands 96 ft high. It is described as the largest of its kind in Asia.",
      },
      {
        title: "The town of the Carnatic trinity",
        text: "Thyagaraja, Muthuswami Dikshitar and Syama Sastri all came from Thiruvarur.",
      },
    ],
    timings: [],
    timingsNote:
      "We could not confirm the opening hours. Visit in the early morning or evening and check with the temple first.",
    festivals: [{ title: "Car festival", text: "April to May (Chithirai)." }],
    tips: ["Leave time for the tank as well as the temple."],
    sources: [wiki("Thyagaraja_Temple,_Tiruvarur")],
  },
  {
    kind: "temple",
    slug: "brihadisvara-temple",
    aliases: [
      "brihadeeswarar-temple",
      "big-temple",
      "thanjavur-big-temple",
      "brihadeeswara-temple",
    ],
    name: "Brihadeeswarar Temple (Big Temple)",
    where: "Thanjavur",
    lat: 10.7828,
    lng: 79.1318,
    photo: "Brihadisvara_Temple_during_Maha_Shivaratri",
    summary:
      "The masterpiece of Rajaraja Chola I, finished in 1010. Its granite tower is one of the great buildings of India and a UNESCO World Heritage Site.",
    checked: CHECKED,
    facts: [
      { label: "Built", value: "1003–1010" },
      { label: "Built by", value: "Rajaraja Chola I" },
      { label: "Material", value: "Granite" },
      { label: "Status", value: "UNESCO World Heritage Site" },
    ],
    history: [
      "Rajaraja Chola I built the temple between 1003 and 1010, at the height of Chola power.",
      "Later rulers added the big Nandi hall and other shrines. In 1777 the French strengthened the outer wall as a fort.",
      "In 1931 Chola frescoes were found hidden under later paintings in the passage around the sanctum.",
    ],
    built: [
      "The temple is built of granite. Above the sanctum the tower climbs in thirteen narrowing storeys to a single block of granite said to weigh 80 tons.",
      "The lingam inside is 29 ft high and fills two storeys. It is one of the largest single-stone lingams in India.",
    ],
    famous: [
      {
        title: "The great vimana",
        text: "The tower over the sanctum is about 60 m tall and dominates the whole complex.",
      },
      {
        title: "The Chola paintings",
        text: "Frescoes from Chola times cover the walls of the passage around the sanctum.",
      },
      {
        title: "Great Living Chola Temples",
        text: "UNESCO lists it with Gangaikonda Cholapuram and Darasuram.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 12:30 pm" },
      { label: "Evening", value: "4:00 pm – 8:30 pm" },
      { label: "Pooja times", value: "8:30 am, 12 noon, 6 pm and 8 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    tickets: "Entry is free.",
    festivals: [{ title: "Maha Shivaratri", text: "February to March." }],
    tips: [
      "Come at sunrise or in the last hour of light, when the stone glows.",
      "You walk barefoot on the stone courtyard, which gets very hot by 10 am.",
    ],
    sources: [
      TIMINGS,
      wiki("Brihadisvara_Temple,_Thanjavur"),
      { label: "UNESCO: Great Living Chola Temples", url: "https://whc.unesco.org/en/list/250" },
    ],
  },
  {
    kind: "temple",
    slug: "srirangam-ranganathaswamy-temple",
    aliases: ["srirangam-temple", "ranganathaswamy-temple-srirangam"],
    name: "Sri Ranganathaswamy Temple, Srirangam",
    where: "Srirangam, Tiruchirappalli",
    lat: 10.8625,
    lng: 78.6897,
    photo: "Ranganathaswamy_temple_tiruchirappalli",
    summary:
      "The first and most important of the 108 Divya Desams. This island temple is a small town in itself, with streets and homes inside its walls.",
    checked: CHECKED,
    facts: [
      { label: "Size", value: "156 acres, 7 walled enclosures" },
      { label: "Towers", value: "21 gopurams" },
      { label: "Rajagopuram", value: "73 m, completed in 1987" },
      { label: "Main deity", value: "Ranganatha (Vishnu, reclining)" },
    ],
    history: [
      "The temple was looted in the early 14th century by armies of the Delhi Sultanate. It was rebuilt later in the 14th century.",
      "The great southern tower was left unfinished for centuries. It was completed only in 1987.",
    ],
    built: [
      "Seven walls stand one inside another. The outer ones hold shops, streets and houses, and the inner ones hold the shrines.",
    ],
    famous: [
      {
        title: "A temple you can live in",
        text: "It is one of the largest working temple complexes in the world.",
      },
      {
        title: "Vaikunta Ekadasi",
        text: "The Paramapada Vasal, the gate to heaven, is opened for the festival.",
      },
      {
        title: "The horse pillars",
        text: "The Sesharayar hall has rearing horses carved in stone.",
      },
    ],
    timings: [
      { label: "Temple", value: "6:00 am – 9:00 pm" },
      { label: "No darshan", value: "7:15 – 9:00 am, 12:30 – 2:15 pm and 5:30 – 7:00 pm" },
    ],
    timingsNote:
      "Hours change completely during Vaikunta Ekadasi (9 to 30 December 2026). Check the temple's notice.",
    tickets: "Free darshan is available. The early Vishwaroopam darshan ticket is ₹100.",
    festivals: [
      { title: "Vaikunta Ekadasi", text: "December to January. The biggest crowd of the year." },
    ],
    tips: [
      "Check the no-darshan hours above before you join a queue.",
      "Jambukeswarar Temple at Thiruvanaikaval is close by.",
    ],
    sources: [TIMINGS, wiki("Ranganathaswamy_Temple,_Srirangam")],
  },
  {
    kind: "temple",
    slug: "rameswaram-ramanathaswamy-temple",
    aliases: ["ramanathaswamy-temple", "rameswaram-temple"],
    name: "Ramanathaswamy Temple",
    where: "Rameswaram, Ramanathapuram district",
    lat: 9.2881,
    lng: 79.3174,
    photo: "Ramanathaswamy_temple7",
    summary:
      "The Shiva temple on Rameswaram island, one of the 12 Jyotirlingas and one of the four Char Dham pilgrimage sites of India.",
    checked: CHECKED,
    facts: [
      { label: "Expanded", value: "12th century, Pandyas" },
      { label: "Present form", value: "17th century, Sethupathi kings" },
      { label: "Theerthams", value: "22 sacred wells inside" },
      { label: "Status", value: "Jyotirlinga and Char Dham" },
    ],
    history: [
      "By tradition Rama worshipped Shiva here on his way back from Lanka.",
      "The Pandyas enlarged the temple in the 12th century. The Sethupathi rulers of Ramanathapuram gave it most of its present form in the 17th century.",
    ],
    built: ["Long pillared corridors run around the shrines."],
    famous: [
      {
        title: "The 22 theerthams",
        text: "Pilgrims bathe with water from each of the 22 wells before darshan.",
      },
      {
        title: "The great corridors",
        text: "They are described as the longest of any Hindu temple in India.",
      },
      {
        title: "Rama's worship",
        text: "The temple marks the place where Rama is said to have worshipped Shiva.",
      },
    ],
    timings: [
      { label: "Morning", value: "5:00 am – 1:00 pm" },
      { label: "Evening", value: "3:00 pm – 9:00 pm" },
    ],
    timingsNote: FESTIVAL_NOTE,
    festivals: [{ title: "Maha Shivaratri", text: "February to March." }],
    tips: [
      "Carry a change of clothes if you plan to bathe at the wells.",
      "Dhanushkodi, at the tip of the island, is the usual second stop.",
    ],
    sources: [TIMINGS, wiki("Ramanathaswamy_Temple")],
  },
  {
    kind: "temple",
    slug: "tiruchendur-murugan-temple",
    aliases: ["subramaniya-swamy-temple-tiruchendur"],
    name: "Tiruchendur Murugan Temple",
    where: "Tiruchendur, Thoothukudi district",
    lat: 8.4962,
    lng: 78.1289,
    photo: "Thiruchendur11",
    summary:
      "The seaside abode of Murugan, where he is said to have defeated the demon Surapadman. The other five abodes are linked with hills.",
    checked: CHECKED,
    facts: [
      { label: "Setting", value: "On the seashore" },
      { label: "Tower", value: "9 tiers, 157 ft" },
      { label: "Main deity", value: "Murugan as Senthil Andavar" },
      { label: "Arupadai Veedu", value: "Second of the six abodes" },
    ],
    history: [
      "The shrine is named in the Sangam poem Tirumurugatruppadai.",
      "Dutch forces occupied the temple between 1646 and 1648 during their fight with the Portuguese.",
    ],
    built: ["The temple stands right at the water's edge. Its nine-tier tower is 157 ft tall."],
    famous: [
      {
        title: "Soorasamharam",
        text: "The victory of Murugan over Surapadman is acted out on the beach in front of huge crowds.",
      },
      {
        title: "The seashore abode",
        text: "The temple stands at the edge of the sea on the eastern side of the town.",
      },
    ],
    timings: [{ label: "Every day", value: "4:00 am – 9:00 pm, no midday break" }],
    timingsNote: FESTIVAL_NOTE,
    festivals: [{ title: "Skanda Sashti and Soorasamharam", text: "October to November." }],
    tips: [
      "Come for the sunrise over the sea, then go in for darshan.",
      "Be careful when bathing in the sea, and keep children close.",
    ],
    sources: [TIMINGS, wiki("Subramaniya_Swamy_Temple,_Tiruchendur")],
  },
  {
    kind: "temple",
    slug: "thiruttani-murugan-temple",
    aliases: ["subramaniya-swamy-temple-tiruttani"],
    name: "Tiruttani Murugan Temple",
    where: "Tiruttani, Tiruvallur district",
    lat: 13.1716,
    lng: 79.6036,
    photo: "Thiruthani_Murugan_Temple",
    summary:
      "The peaceful abode of Murugan, on a hill reached by 365 steps, one for each day of the year.",
    checked: CHECKED,
    facts: [
      { label: "Steps", value: "365, and there is also a road" },
      { label: "Main deity", value: "Murugan" },
      { label: "Arupadai Veedu", value: "Fifth of the six abodes" },
      { label: "Mount", value: "Elephant" },
    ],
    history: [
      "The hill is one of the six shrines of Murugan in Sangam literature. By tradition he rested here after his battle, let go of his anger, and married Valli.",
    ],
    built: [
      "The temple stands on a single hill with several levels of courtyards. The 365 steps start from the town below.",
    ],
    famous: [
      {
        title: "The step festival",
        text: "On New Year's Eve the steps are washed and turmeric is applied to them, and a special pooja is held at midnight.",
      },
      {
        title: "A place of calm",
        text: "The name is explained as the place where Murugan's anger was calmed after the war.",
      },
    ],
    timings: [{ label: "Every day", value: "About 6:00 am – 8:45 pm" }],
    timingsNote: "Some listings give 5:30 am to 8:30 pm.",
    festivals: [{ title: "New Year step festival", text: "31 December to 1 January." }],
    tips: [
      "If you can't climb, vehicles can go up by road.",
      "It is an easy day trip from Chennai.",
    ],
    sources: [TIMINGS, wiki("Subramaniya_Swamy_Temple,_Tiruttani")],
  },
  {
    kind: "temple",
    slug: "swamimalai-murugan-temple",
    name: "Swamimalai Murugan Temple",
    where: "Swamimalai, near Kumbakonam",
    lat: 10.957,
    lng: 79.326,
    photo: "Swamimalai_temple",
    summary: "The abode where the young Murugan taught the meaning of Om to his own father, Shiva.",
    checked: CHECKED,
    facts: [
      { label: "Steps", value: "60, one for each Tamil year" },
      { label: "Main deity", value: "Murugan as Swaminathan" },
      { label: "Arupadai Veedu", value: "Fourth of the six abodes" },
      { label: "Last consecration", value: "9 September 2015" },
    ],
    history: [
      "The hill is one of the six shrines of Murugan in Sangam literature. The temple was renovated and consecrated again in 2015.",
    ],
    built: [
      "The temple stands on a hillock about 60 ft high. The 60 steps up are named after the 60 years of the Tamil calendar.",
    ],
    famous: [
      {
        title: "The son who became the teacher",
        text: "Shiva is said to have listened to Murugan here as a student. That is why he is called Swaminathan.",
      },
      {
        title: "The son above the father",
        text: "Murugan's shrine is on top of the hillock and Shiva's is below, to show who was the teacher.",
      },
    ],
    timings: [
      { label: "Morning", value: "6:00 am – 1:00 pm" },
      { label: "Evening", value: "4:00 pm – 9:00 pm" },
    ],
    timingsNote: "Sources do not fully agree, so arrive well before noon or after 4:30 pm.",
    festivals: [
      { title: "Vaikasi Visakam", text: "May to June." },
      { title: "Skanda Sashti", text: "October to November." },
    ],
    tips: ["Airavatesvara Temple at Darasuram is close by."],
    sources: [TIMINGS, wiki("Swamimalai_Murugan_Temple")],
  },
];
