import type { PinIcon } from "@/lib/map-pins";

/**
 * The places the map shows when all of Tamil Nadu is on screen, and the icon for each.
 * Picked by hand, one per district plus beaches: the database has no ratings to pick from.
 * The key is the place's page address. Order matters when two are too close: the first one stays.
 */
export const FAMOUS_PLACES: Record<string, PinIcon> = {
  // Madurai, Thanjavur, Chennai, The Nilgiris, Ramanathapuram, Kanniyakumari
  "arulmigu-meenakshi-sundareswarar-temple": "temple",
  "brihadeeswarar-temple-thanjavur-big-temple": "temple",
  "marina-beach": "beaches",
  "doddabetta-peak": "hills",
  "ramanathaswamy-temple-22-theerthams": "temple",
  "vivekananda-rock-memorial-133ft-thiruvalluvar-statue": "heritage",
  // Chengalpattu, Dindigul, Tiruchirappalli, Tiruvannamalai, Kancheepuram, Cuddalore
  "mahabalipuram-shore-temple": "temple",
  "kodaikanal-star-shaped-lake": "nature",
  "srirangam-ranganathaswamy-temple": "temple",
  "annamalaiyar-temple-217ft-rajagopuram": "temple",
  "ekambareswarar-temple": "temple",
  "chidambaram-thillai-nataraja-temple": "temple",
  // Dharmapuri, Tenkasi, Viluppuram, Salem, Vellore, Nagapattinam, Coimbatore
  "hogenakkal-waterfalls-coracle-rides": "falls",
  "courtallam-main-falls-five-falls": "falls",
  "gingee-fort-rajagiri-krishnagiri-citadel": "heritage",
  yercaud: "hills",
  "vellore-fort-jalakanteswarar-temple": "heritage",
  "velankanni-basilica-of-our-lady-of-good-health": "church",
  "adiyogi-shiva-statue-isha-yoga-center": "temple",
  // Thoothukudi, Tirunelveli, Sivaganga, Virudhunagar, Theni, Ariyalur, Namakkal, Pudukkottai
  "subramaniya-swamy-temple-tiruchendur": "temple",
  "nellaiappar-kanthimathi-temple": "temple",
  "karaikudi-chettinad-palace-heritage-mansions": "heritage",
  "srivilliputhur-andal-temple-vatapatrasayee-temple": "temple",
  "suruli-waterfalls": "falls",
  "gangaikonda-cholapuram-temple": "temple",
  "namakkal-monolithic-anjaneyar-temple-rock-fort": "temple",
  "sittannavasal-cave-frescoes-thirumayam-fort": "heritage",
  // Tirupathur, Tiruvallur, Tiruvarur, Mayiladuthurai, Erode, Tiruppur, Karur
  "yelagiri-punganoor-lake-swamimalai-peak": "hills",
  "pulicat-lake-bird-sanctuary-veeraraghavaswamy-temple": "nature",
  "thyagaraja-swamy-temple-kamalalayam-tank": "temple",
  "mayuranathaswamy-temple-poompuhar-beach": "temple",
  "bhavani-sangameswarar-temple-kooduthurai": "temple",
  "avinashi-lingeshwarar-temple-nanjarayan-sanctuary": "temple",
  "pasupatheeswarar-temple": "temple",
  // Krishnagiri, Kallakurichi, Perambalur, Ranipet
  "krishnagiri-dam-syed-basha-fort": "nature",
  "kalvarayan-hills-megam-waterfalls": "falls",
  "ranjankudi-fort": "heritage",
  "mahendravadi-pallava-cave-temple-arcot-gate": "heritage",
  // More beaches along the coast
  "silver-beach": "beaches",
  dhanushkodi: "beaches",
};
