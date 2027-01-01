/** Tamil for sentences the site puts together itself, such as the text of a trip plan. `{x}` can be any text. */
const PATTERNS: [string, string][] = [
  ["Wikipedia: {x}", "விக்கிப்பீடியா: {x}"],
  ["{x} ({km} km away)", "{x} ({km} கி.மீ. தொலைவில்)"],
  ["{x} district, Tamil Nadu", "{x} மாவட்டம், தமிழ்நாடு"],
  ["Temple in {x} district, Tamil Nadu.", "கோயில், {x} மாவட்டம், தமிழ்நாடு."],
  ["{x} District", "{x} மாவட்டம்"],
  ["{x} district", "{x} மாவட்டம்"],
  // Times and lengths
  ["{h}h {m}min", "{h} மணி {m} நிமிடம்"],
  ["{h}h", "{h} மணி நேரம்"],
  ["{h} hr {m} min", "{h} மணி {m} நிமிடம்"],
  ["{h} hr", "{h} மணி நேரம்"],
  ["{m} min", "{m} நிமிடம்"],
  ["{km} km", "{km} கி.மீ."],
  ["{m} m", "{m} மீ."],
  ["1 day", "1 நாள்"],
  ["{n} days in {x}", "{x}: {n} நாட்கள்"],
  ["{n} days", "{n} நாட்கள்"],
  ["Around {time}", "சுமார் {time}"],
  ["Leave around {time}", "புறப்பாடு சுமார் {time}"],
  // Chat
  [
    'I do not know "{x}" yet. I can plan trips in Tamil Nadu and nearby places in Kerala, Karnataka, Puducherry and Andhra Pradesh.',
    '"{x}" எனக்கு இன்னும் தெரியாது. தமிழ்நாட்டிலும் அருகிலுள்ள கேரளா, கர்நாடகம், புதுச்சேரி, ஆந்திரப் பிரதேச இடங்களிலும் பயணங்களைத் திட்டமிட முடியும்.',
  ],
  ["Where do you want to go?", "எங்கே போக விரும்புகிறீர்கள்?"],
  ["{x}, good choice. How many days do you have?", "{x}, நல்ல தேர்வு. எத்தனை நாட்கள் உள்ளன?"],
  ["We have no places listed for {x} yet.", "{x}: இன்னும் எங்களிடம் இடங்கள் இல்லை."],
  ["Here is your {n} day plan for {x}.", "{x}: இதோ உங்கள் {n} நாள் திட்டம்."],
  [
    "The AI planner is busy right now, so I picked these places from our own list.",
    "AI திட்டமிடுபவர் இப்போது பிஸியாக உள்ளது, எனவே எங்கள் பட்டியலிலிருந்து இந்த இடங்களைத் தேர்ந்தெடுத்தேன்.",
  ],
  ["You can ask again in a few minutes.", "சில நிமிடங்களில் மீண்டும் கேட்கலாம்."],
  ["Sign in to review {x}.", "{x} பற்றி மதிப்புரை எழுத உள்நுழையுங்கள்."],
  ["Sign in to log your visit to {x}.", "{x} சென்றதைப் பதிவு செய்ய உள்நுழையுங்கள்."],
  [
    "Magic sign-in link sent to {x}. Check your inbox (and spam folder).",
    "{x} முகவரிக்கு உள்நுழைவு இணைப்பு அனுப்பப்பட்டது. இன்பாக்ஸையும் ஸ்பேம் கோப்புறையையும் பாருங்கள்.",
  ],
  ["Password reset link sent to {x}.", "{x} முகவரிக்குக் கடவுச்சொல் மீட்டமைப்பு இணைப்பு அனுப்பப்பட்டது."],
  [
    "Confirmation link sent to {x}. Please verify your email before signing in.",
    "{x} முகவரிக்கு உறுதிப்படுத்தும் இணைப்பு அனுப்பப்பட்டது. உள்நுழையும் முன் மின்னஞ்சலை உறுதி செய்யுங்கள்.",
  ],
  [
    "We have no places listed for {x} yet, so I left it out.",
    "{x}: இன்னும் எங்களிடம் இடங்கள் இல்லை, எனவே அதை விட்டுவிட்டேன்.",
  ],
  [
    "I could not find {x} on the map, so I left it out.",
    "{x}: வரைபடத்தில் கிடைக்கவில்லை, எனவே அதை விட்டுவிட்டேன்.",
  ],
  [
    "You have made {n} plans today, the most without an account. Sign in to make more, or come back tomorrow.",
    "இன்று {n} திட்டங்கள் உருவாக்கிவிட்டீர்கள்; கணக்கு இல்லாமல் இதுவே அதிகபட்சம். மேலும் உருவாக்க உள்நுழையுங்கள் அல்லது நாளை வாருங்கள்.",
  ],
  [
    "The places could not be loaded. Check your connection and send it again.",
    "இடங்களை ஏற்ற முடியவில்லை. இணைய இணைப்பைச் சரிபார்த்து மீண்டும் அனுப்புங்கள்.",
  ],
  // The drive
  ["Drive {a} to {b} via {c}, about {km} km", "{a} – {b} பயணம், {c} வழியாக, சுமார் {km} கி.மீ."],
  ["Drive {a} to {b}, about {km} km", "{a} – {b} பயணம், சுமார் {km} கி.மீ."],
  ["Drive back to {x}", "{x}: திரும்பும் பயணம்"],
  ["Drive to {x}", "{x} நோக்கிப் பயணம்"],
  ["Evening drive back to {x}", "மாலையில் {x} திரும்பும் பயணம்"],
  ["Check in and rest before the evening.", "அறையில் தங்கி, மாலை வரை ஓய்வெடுங்கள்."],
  ["Afternoon drive back to {x}", "பிற்பகலில் {x} திரும்பும் பயணம்"],
  ["Leave {x} after breakfast.", "காலை உணவுக்குப் பின் {x}: புறப்படுங்கள்."],
  ["Leave {x} after lunch.", "மதிய உணவுக்குப் பின் {x}: புறப்படுங்கள்."],
  ["You drive back to {x} by day, on day {n}.", "{n}-ஆம் நாள் பகலில் {x} திரும்புகிறீர்கள்."],
  ["Night drive back to {x}", "இரவில் {x} திரும்பும் பயணம்"],
  ["Back in {x}", "மீண்டும் {x}"],
  ["Leave {x}", "{x}: புறப்பாடு"],
  ["Reach {x}", "{x}: வருகை"],
  ["Rest stop in {x}", "{x}: ஓய்வு நிறுத்தம்"],
  ["Check out after breakfast.", "காலை உணவுக்குப் பின் அறையைக் காலி செய்யுங்கள்."],
  ["Leave after breakfast.", "காலை உணவுக்குப் பின் புறப்படுங்கள்."],
  ["Start early.", "அதிகாலையில் புறப்படுங்கள்."],
  [
    "{x} is about {km} km away, around {time} of driving with a break in {stop}.",
    "{x} சுமார் {km} கி.மீ. தொலைவில் உள்ளது; ஓட்டும் நேரம் சுமார் {time}. இடையில் ஓய்வு: {stop}.",
  ],
  [
    "{x} is about {km} km away, around {time} of driving.",
    "{x} சுமார் {km} கி.மீ. தொலைவில் உள்ளது; ஓட்டும் நேரம் சுமார் {time}.",
  ],
  [
    "That is a long day at the wheel: share the driving, or start earlier.",
    "இது நீண்ட ஓட்டம்: ஓட்டுவதைப் பகிர்ந்துகொள்ளுங்கள் அல்லது இன்னும் முன்பே புறப்படுங்கள்.",
  ],
  [
    "Arrive around {time} and carry on with the day.",
    "சுமார் {time} மணிக்குச் சேர்ந்து, அன்றைய திட்டத்தைத் தொடருங்கள்.",
  ],
  [
    "Arrive around {time} and start sightseeing straight away.",
    "சுமார் {time} மணிக்குச் சேர்ந்து, உடனே சுற்றிப் பார்க்கத் தொடங்குங்கள்.",
  ],
  ["Arrive around {time} (after midnight).", "நள்ளிரவுக்குப் பின் சுமார் {time} மணிக்குச் சேருவீர்கள்."],
  ["Arrive around {time}.", "சுமார் {time} மணிக்குச் சேருவீர்கள்."],
  [
    "Check in and rest; sightseeing starts the next day.",
    "அறையில் தங்கி ஓய்வெடுங்கள்; சுற்றிப் பார்ப்பது அடுத்த நாள் தொடங்கும்.",
  ],
  ["Reach {x} around {time}, about {km} km.", "{x}: சுமார் {time} மணிக்கு வருகை, சுமார் {km} கி.மீ."],
  ["Take an hour for food and rest.", "உணவுக்கும் ஓய்வுக்கும் ஒரு மணி நேரம் எடுத்துக்கொள்ளுங்கள்."],
  ["Close by: {x}.", "அருகில்: {x}."],
  ["Leave {x} in the early evening.", "{x}: மாலையில் புறப்படுங்கள்."],
  ["Leave {x} after an early dinner.", "{x}: முன்கூட்டியே இரவு உணவை முடித்துப் புறப்படுங்கள்."],
  [
    "About {km} km, around {time} of driving overnight.",
    "சுமார் {km} கி.மீ., இரவு முழுவதும் ஓட்டும் நேரம் சுமார் {time}.",
  ],
  ["About {km} km, around {time} of driving.", "சுமார் {km} கி.மீ., ஓட்டும் நேரம் சுமார் {time}."],
  ["You reach {x} around {time} the next morning.", "அடுத்த நாள் சுமார் {time} மணிக்கு {x} சேருவீர்கள்."],
  ["You reach {x} around {time}.", "சுமார் {time} மணிக்கு {x} சேருவீர்கள்."],
  ["Home again.", "மீண்டும் வீடு."],
  ["End of the trip.", "பயணம் முடிந்தது."],
  [
    "Day 1 {verb} the drive from {a} with a rest stop in {c}, reaching {b} around {time}.",
    "நாள் 1: {a} – {b} பயணம், ஓய்வு நிறுத்தம் {c}, சேரும் நேரம் சுமார் {time}.",
  ],
  [
    "Day 1 {verb} the drive from {a}, reaching {b} around {time}.",
    "நாள் 1: {a} – {b} பயணம், சேரும் நேரம் சுமார் {time}.",
  ],
  ["On the evening of day {n} you drive back to {x}.", "நாள் {n} மாலையில் {x} திரும்பும் பயணம்."],
  // Live navigation
  ["Added {x} as a stop. Re-routing.", "{x} நிறுத்தமாகச் சேர்க்கப்பட்டது. வழி மாற்றப்படுகிறது."],
  ["Added {x} as a stop", "{x} நிறுத்தமாகச் சேர்க்கப்பட்டது"],
  ["Reached {x}. Next: {y}", "{x} வந்துவிட்டது. அடுத்து: {y}"],
];

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const NUMBER = new Set(["n", "km", "h", "m"]);
const source = (en: string) =>
  en
    .split(/(\{\w+\})/)
    .map((part) =>
      /^\{\w+\}$/.test(part)
        ? NUMBER.has(part.slice(1, -1))
          ? "([\\d,.]+)"
          : "(.+?)"
        : escape(part),
    )
    .join("");

const RULES = PATTERNS.map(([en, ta]) => ({
  names: [...en.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!),
  // A pattern can match a sentence at the start of the text; the rest is read after it.
  start: new RegExp(`^${source(en)}(?=${/[.?!]$/.test(en) ? "" : "\\."}(?:\\s|$)|$)`),
  whole: new RegExp(`^${source(en)}$`),
  ta,
}));

/** "5:30 PM" as Tamil says it, with the part of the day first. */
function clockTa(text: string) {
  const m = text.match(/^(\d+):(\d\d) (AM|PM)$/);
  if (!m) return undefined;
  const h = (Number(m[1]) % 12) + (m[3] === "PM" ? 12 : 0);
  const part =
    h < 4
      ? "நள்ளிரவு"
      : h < 6
        ? "அதிகாலை"
        : h < 12
          ? "காலை"
          : h < 16
            ? "பிற்பகல்"
            : h < 19
              ? "மாலை"
              : "இரவு";
  return `${part} ${m[1]}:${m[2]}`;
}

/** Tamil for `text`, or undefined when a part of it is not known. */
export function patternTa(text: string, dict: Record<string, string>): string | undefined {
  const word = (s: string): string => dict[s] ?? clockTa(s) ?? list(s) ?? one(s) ?? s;
  const list = (s: string) => {
    const parts = s.split(/ & | and | or /);
    return parts.length > 1 && parts.every((p) => dict[p])
      ? parts.map((p) => dict[p]).join(", ")
      : undefined;
  };
  // An address: every part known, with or without the pincode.
  const address = (s: string) => {
    const parts = s.split(/(, | \/ | & | \(|\))/);
    const out = parts.map((p, i) => {
      if (i % 2 || !p) return p.replace(" & ", " / ");
      const m = p.match(/^(.*?) ?(\d{6})?$/)!;
      const name = m[1]! && (dict[m[1]!] ?? (/^\d+$/.test(m[1]!) ? m[1] : undefined) ?? one(m[1]!));
      return name === undefined ? undefined : [name, m[2]].filter(Boolean).join(" ");
    });
    return parts.length > 1 && !out.includes(undefined) ? out.join("") : undefined;
  };
  const fill = (r: (typeof RULES)[number], m: RegExpMatchArray) =>
    r.ta.replace(/\{(\w+)\}/g, (_, k: string) => word(m[r.names.indexOf(k) + 1] ?? ""));
  function one(s: string): string | undefined {
    for (const r of RULES) {
      const m = s.match(r.whole);
      if (m && !m.slice(1).some((x) => /(?<!\b(?:Dr|St))[.!?] [A-Z]/.test(x))) return fill(r, m);
    }
    return undefined;
  }
  if (text.length > 1500) return undefined;
  const known = dict[text] ?? clockTa(text) ?? address(text) ?? one(text);
  if (known) return known;
  // Several sentences: each has to be known, or the text stays as it is.
  const out: string[] = [];
  let rest = text;
  while (rest) {
    // The shortest sentence that fits, and of those the rule with the most words of its own.
    let next: { ta: string; length: number; chars: number; free: number } | undefined;
    for (const r of RULES) {
      const m = rest.match(r.start);
      if (!m) continue;
      const length = m[0].length;
      const free = m.slice(1).join("").length;
      const chars = m[0].replace(/\.$/, "").length;
      if (!next || chars < next.chars || (chars === next.chars && free < next.free))
        next = { ta: fill(r, m), length, chars, free };
    }
    if (!next) return undefined;
    out.push(next.ta);
    rest = rest.slice(next.length);
    if (rest.startsWith(".")) {
      out[out.length - 1] += ".";
      rest = rest.slice(1);
    }
    rest = rest.trimStart();
  }
  return out.length > 1 ? out.join(" ") : undefined;
}
