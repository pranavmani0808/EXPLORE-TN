type Centre = { lat: number; lng: number };

// Destinations around Tamil Nadu that the district and canonical lists do not cover: name, other spellings, lat, lng.
const TOWNS: [name: string, aliases: string[], lat: number, lng: number][] = [
  // Kerala
  ["Munnar", ["moonar"], 10.0889, 77.0595],
  ["Idukki", [], 9.8494, 76.972],
  ["Thekkady", ["kumily", "periyar"], 9.6031, 77.1615],
  ["Vagamon", [], 9.6862, 76.9052],
  ["Wayanad", ["wayand", "vayanad", "kalpetta"], 11.6103, 76.0828],
  ["Kochi", ["cochin", "ernakulam", "fort kochi"], 9.9674, 76.2454],
  ["Alappuzha", ["alleppey", "alleppy"], 9.4981, 76.3388],
  ["Kumarakom", [], 9.5926, 76.4307],
  ["Kottayam", [], 9.5916, 76.5222],
  ["Thrissur", ["trichur"], 10.5276, 76.2144],
  ["Athirappilly", ["athirapally", "athirapilly", "athirappally"], 10.2851, 76.5698],
  ["Guruvayur", [], 10.5943, 76.0411],
  ["Palakkad", ["palghat"], 10.7867, 76.6548],
  ["Nelliyampathy", ["nelliampathi"], 10.5296, 76.684],
  ["Kozhikode", ["calicut"], 11.2588, 75.7804],
  ["Malappuram", [], 11.051, 76.0711],
  ["Kannur", ["cannanore"], 11.8745, 75.3704],
  ["Kasaragod", ["kasargod", "bekal"], 12.4996, 74.9869],
  ["Kollam", ["quilon"], 8.8932, 76.6141],
  ["Pathanamthitta", [], 9.2648, 76.787],
  ["Sabarimala", [], 9.4346, 77.0814],
  ["Varkala", [], 8.7379, 76.7163],
  ["Kovalam Beach (Kerala)", ["kovalam kerala"], 8.4004, 76.9787],
  ["Thiruvananthapuram", ["trivandrum"], 8.5241, 76.9366],
  // Karnataka
  ["Bengaluru", ["bangalore"], 12.9716, 77.5946],
  ["Nandi Hills", [], 13.3702, 77.6835],
  ["Mysuru", ["mysore"], 12.2958, 76.6394],
  ["Srirangapatna", [], 12.4216, 76.6931],
  ["Coorg", ["kodagu", "madikeri", "kushalnagar"], 12.4244, 75.7382],
  ["Bandipur", [], 11.6673, 76.6285],
  ["Chikkamagaluru", ["chikmagalur", "chikmagaluru"], 13.3153, 75.754],
  ["Hassan", ["belur", "halebidu", "sakleshpur"], 13.0072, 76.096],
  ["Mangaluru", ["mangalore"], 12.9141, 74.856],
  ["Udupi", [], 13.3409, 74.7421],
  ["Shivamogga", ["shimoga"], 13.9299, 75.5681],
  // Puducherry
  ["Puducherry", ["pondicherry", "pondy"], 11.9416, 79.8083],
  ["Auroville", [], 12.007, 79.8106],
  ["Karaikal", [], 10.9254, 79.838],
  // Andhra Pradesh
  ["Tirupati", ["tirumala", "thirupathi", "tirupathi"], 13.6288, 79.4192],
  ["Srikalahasti", ["kalahasti", "sri kalahasti"], 13.7498, 79.6984],
  ["Chittoor", [], 13.2172, 79.1003],
  ["Horsley Hills", [], 13.6604, 78.3996],
];
const STATES = ["Kerala", "Karnataka", "Andhra Pradesh"];

/** A state has no centre: its places are found by address. */
export function findNearbyTown(q: string): { name: string; centre: Centre | null } | null {
  const n = q.trim().toLowerCase();
  const town = TOWNS.find(([name, aliases]) => name.toLowerCase() === n || aliases.includes(n));
  if (town) return { name: town[0], centre: { lat: town[2], lng: town[3] } };
  const state = STATES.find((s) => s.toLowerCase() === n);
  return state ? { name: state, centre: null } : null;
}
