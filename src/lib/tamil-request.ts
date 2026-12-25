import { taText } from "./ta-dict";

/** Towns people name in the planner. A Tamil ending changes the last letters, so only the start of the name is matched. */
const TOWNS =
  "Chennai|Madurai|Coimbatore|Salem|Tiruchirappalli|Trichy|Thanjavur|Tirunelveli|Thoothukudi|Theni|Tenkasi|Dindigul|Erode|Karur|Vellore|Virudhunagar|Ramanathapuram|Kodaikanal|Ooty|Dharmapuri|Hogenakkal|Rameswaram|Kanyakumari|Nagercoil|Kumbakonam|Mahabalipuram|Valparai|Yercaud|Yelagiri|Kolli Hills|Courtallam|Velankanni|Coonoor|Kotagiri|Palani|Tiruchendur|Chidambaram|Karaikudi|Srivilliputhur|Srirangam|Viluppuram|Kanchipuram|Hosur|Krishnagiri|Tiruppur|Cuddalore|Nagapattinam|Mayiladuthurai|Namakkal|Perambalur|Pudukkottai|Sivaganga|Tiruvallur|Tiruvarur|Ranipet|Tirupathur|Kallakurichi|Chengalpattu|Ariyalur|Dhanushkodi|Puducherry|Tiruvannamalai|Tirupati|Munnar".split(
    "|",
  );

const WORDS: [RegExp, string][] = [
  [/கோயில்|கோவில்/, "temples"],
  [/அருவி|நீர்வீழ்ச்சி/, "waterfalls"],
  [/கடற்கரை/, "beaches"],
  [/ஏரி/, "lakes"],
  [/உணவு|சாப்பா/, "food"],
  [/கோட்டை/, "forts"],
  [/பூங்கா|தோட்ட/, "parks"],
  [/அருங்காட்சி/, "museums"],
  [/தேவாலய|சர்ச்/, "churches"],
  [/பள்ளிவாசல்|மசூதி/, "mosques"],
  [/வனவிலங்கு|சரணாலய/, "wildlife"],
  [/வேறு திட்ட/, "a different plan"],
];

const NUMBERS = ["ஒரு", "இரண்டு", "மூன்று", "நான்கு", "ஐந்து", "ஆறு", "ஏழு"];

/** Rewrites a Tamil trip request in plain English for our own rules, which read English. */
export function requestInEnglish(text: string) {
  if (!/[\u0B80-\u0BFF]/.test(text)) return text;
  const towns = TOWNS.flatMap((en) => {
    const stem = taText(en)
      ?.replace(/ம்$/, "")
      .replace(/[\u0BBE-\u0BCD]+$/, "");
    const at = stem ? text.indexOf(stem) : -1;
    if (at < 0) return [];
    return [{ en, at, from: /^\S*இ?ருந்து/.test(text.slice(at)) }];
  }).sort((a, b) => a.at - b.at);
  const from = towns.find((x) => x.from) ?? (towns.length > 1 ? towns[0] : undefined);
  const to = towns.filter((x) => x !== from).at(-1);
  const digits = text.match(/(\d+)\s*(?:நா|day)/i)?.[1];
  const word = NUMBERS.findIndex((n) => new RegExp(`${n}\\s*நா`).test(text)) + 1;
  const days = /வார இறுதி/.test(text) ? 2 : Number(digits ?? word);
  const wants = WORDS.filter(([re]) => re.test(text)).map(([, en]) => en);
  return [
    from && to ? `${from.en} to ${to.en}` : (to ?? from)?.en,
    days ? `${days} days` : "",
    wants.join(" and "),
  ]
    .filter(Boolean)
    .join(", ");
}
