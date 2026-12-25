/**
 * The top of each district page: who ruled the area, its main towns and how to get there.
 * Every line comes from one of `sources`. A line we could not source is left out, and the page hides it.
 * History and the climate behind "best season" are in district-facts.ts; `famousFor` here adds to the list there.
 * Tamil: ta/districts.ts.
 */
export interface DistrictIntro {
  /** Who ruled the area, oldest first. */
  rulers?: string;
  famousFor?: string[];
  towns?: string[];
  reach?: { road?: string; rail?: string; air?: string };
  sources: { label: string; url: string }[];
}

export const DISTRICT_INTROS: Record<string, DistrictIntro> = {
  chennai: {
    rulers:
      "Pallavas, Cholas, Pandyas and the Vijayanagara Empire ruled this coast before the East India Company built Fort St. George in the 1640s.",
    famousFor: ["Marina Beach", "Kapaleeshwarar Temple", "Fort St. George"],
    reach: {
      road: "The Grand Southern Trunk Road and the East Coast Road start from the city.",
      rail: "Chennai Central and Chennai Egmore are the two main stations.",
      air: "Chennai International Airport is in the city.",
    },
    sources: [
      {
        label: "Wikipedia: Chennai",
        url: "https://en.wikipedia.org/wiki/Chennai",
      },
      {
        label: "Wikipedia: Chennai district",
        url: "https://en.wikipedia.org/wiki/Chennai_district",
      },
    ],
  },
  madurai: {
    rulers:
      "Pandyas, then the Madurai Nayaks. The Cholas and the Madurai Sultanate also held the city, and the East India Company took it in 1801.",
    famousFor: ["Jigarthanda, a cold milk drink", "Sholavandan betel leaf"],
    towns: ["Madurai", "Melur", "Vadipatti", "Thirumangalam", "Usilampatti", "Peraiyur"],
    reach: {
      road: "NH 44 between Bengaluru and Kanniyakumari passes the city.",
      rail: "Madurai Junction.",
      air: "Madurai International Airport.",
    },
    sources: [
      {
        label: "Wikipedia: Madurai",
        url: "https://en.wikipedia.org/wiki/Madurai",
      },
      {
        label: "Wikipedia: Madurai district",
        url: "https://en.wikipedia.org/wiki/Madurai_district",
      },
      {
        label: "Wikipedia: Jigarthanda",
        url: "https://en.wikipedia.org/wiki/Jigarthanda",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  coimbatore: {
    rulers:
      "Cheras, then the Cholas from the 10th century, the Vijayanagara Empire, the Madurai Nayaks and the Kingdom of Mysore. The East India Company took it in 1799 and made the district in 1804.",
    famousFor: ["Negamam cotton saris", "Marudhamalai Murugan Temple"],
    towns: ["Coimbatore", "Pollachi", "Mettupalayam", "Valparai", "Sulur", "Annur"],
    reach: {
      road: "Five national highways cross the district.",
      rail: "Coimbatore Junction. Podanur, Pollachi and Mettupalayam are other important stations.",
      air: "Coimbatore International Airport.",
    },
    sources: [
      {
        label: "Wikipedia: Coimbatore district",
        url: "https://en.wikipedia.org/wiki/Coimbatore_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  tiruchirappalli: {
    rulers:
      "Early Cholas from Uraiyur, then Pallavas, medieval Cholas, Pandyas, the Vijayanagara Empire and the Madurai Nayaks. The British held it from 1801.",
    famousFor: ["Rock Fort", "Jambukeswarar Temple"],
    towns: ["Tiruchirappalli", "Srirangam", "Manapparai", "Thuraiyur", "Musiri"],
    reach: {
      road: "Two major national highways meet in the city.",
      rail: "Tiruchirappalli Junction.",
      air: "Tiruchirappalli International Airport.",
    },
    sources: [
      {
        label: "Wikipedia: Tiruchirappalli",
        url: "https://en.wikipedia.org/wiki/Tiruchirappalli",
      },
      {
        label: "Wikipedia: Tiruchirappalli district",
        url: "https://en.wikipedia.org/wiki/Tiruchirappalli_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  thanjavur: {
    rulers:
      "Cholas, who made it their capital, then the Pandyas, the Vijayanagara Empire, the Thanjavur Nayaks, the Marathas and the British.",
    famousFor: ["Kumbakonam temples", "Thirubuvanam silk saris", "Nachiarkoil lamps"],
    towns: ["Thanjavur", "Kumbakonam", "Pattukkottai", "Tiruvaiyaru"],
    reach: {
      road: "NH 83 and NH 36 pass through Thanjavur.",
      rail: "Thanjavur Junction, on the main line between Chennai and Tiruchirappalli.",
      air: "Tiruchirappalli International Airport, about 60 km from Thanjavur.",
    },
    sources: [
      {
        label: "Wikipedia: Thanjavur",
        url: "https://en.wikipedia.org/wiki/Thanjavur",
      },
      {
        label: "Wikipedia: Thanjavur district",
        url: "https://en.wikipedia.org/wiki/Thanjavur_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  "the-nilgiris": {
    rulers:
      "No old kingdom is known to have been based here. It was tribal land until British officers came up from 1819.",
    famousFor: ["Nilgiri Mountain Railway", "Government Botanical Garden, Ooty"],
    towns: ["Ooty", "Coonoor", "Kotagiri", "Gudalur"],
    reach: {
      road: "Ghat roads climb from Mettupalayam by Coonoor or Kotagiri, and from Mysuru by Gudalur.",
      rail: "The Nilgiri Mountain Railway runs from Mettupalayam to Ooty.",
      air: "Coimbatore International Airport, 96 km from Ooty.",
    },
    sources: [
      {
        label: "Wikipedia: Nilgiris district",
        url: "https://en.wikipedia.org/wiki/Nilgiris_district",
      },
      {
        label: "Wikipedia: Nilgiri Ghat Roads",
        url: "https://en.wikipedia.org/wiki/Nilgiri_Ghat_Roads",
      },
      {
        label: "Wikipedia: Ooty",
        url: "https://en.wikipedia.org/wiki/Ooty",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  kanniyakumari: {
    rulers:
      "Ay kings in the Sangam age, then the Venad and Travancore kings from Padmanabhapuram. Four Tamil-speaking taluks joined Tamil Nadu on 1 November 1956 as this district.",
    famousFor: [
      "Padmanabhapuram Palace",
      "Marthandam honey",
      "Kanniyakumari clove",
      "Myladi stone carvings",
    ],
    towns: ["Nagercoil", "Kanniyakumari", "Marthandam", "Thuckalay", "Colachel"],
    reach: {
      road: "NH 44 from the north and NH 66 from Kerala both end at Kanniyakumari.",
      rail: "Nagercoil Junction, and Kanniyakumari at the end of the line.",
      air: "Thiruvananthapuram International Airport, 76 km from Kanniyakumari.",
    },
    sources: [
      {
        label: "Wikipedia: Kanyakumari district",
        url: "https://en.wikipedia.org/wiki/Kanyakumari_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  ramanathapuram: {
    rulers:
      "Pandyas, with a short Chola rule from 1063, then the Sethupathi chiefs under the Nayaks.",
    famousFor: [
      "Ramanathaswamy Temple, Rameswaram",
      "Dhanushkodi",
      "Gulf of Mannar marine reserve",
    ],
    towns: ["Ramanathapuram", "Rameswaram", "Paramakudi", "Kilakarai"],
    reach: {
      road: "A national highway runs from Madurai to Rameswaram over the Pamban strait.",
      rail: "Ramanathapuram station, with trains by Madurai and Karaikudi.",
      air: "Madurai Airport, about 125 km from Ramanathapuram.",
    },
    sources: [
      {
        label: "Wikipedia: Ramanathapuram",
        url: "https://en.wikipedia.org/wiki/Ramanathapuram",
      },
      {
        label: "Wikipedia: Ramanathapuram district",
        url: "https://en.wikipedia.org/wiki/Ramanathapuram_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  kancheepuram: {
    rulers:
      "Pallavas, who had their capital here from the 4th to the 9th century, then the Cholas, the Pandyas, the Vijayanagara Empire and the British.",
    famousFor: ["Kailasanathar Temple", "Varadaraja Perumal Temple"],
    towns: ["Kanchipuram", "Sriperumbudur", "Uthiramerur", "Kundrathur"],
    sources: [
      {
        label: "Wikipedia: Kanchipuram",
        url: "https://en.wikipedia.org/wiki/Kanchipuram",
      },
      {
        label: "Wikipedia: Kanchipuram district",
        url: "https://en.wikipedia.org/wiki/Kanchipuram_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  dindigul: {
    rulers:
      "Cheras, Pandyas and Cholas on the border of their three lands, then the Vijayanagara Empire, the Madurai Nayaks and Mysore. Tipu Sultan gave it to the British in 1792.",
    famousFor: ["Palani Murugan Temple", "Dindigul Fort", "Virupakshi hill banana"],
    towns: ["Dindigul", "Palani", "Kodaikanal", "Oddanchatram"],
    reach: {
      road: "NH 44 links Dindigul with Madurai, and NH 83 with Palani, Coimbatore and Tiruchirappalli.",
      rail: "Dindigul Junction.",
    },
    sources: [
      {
        label: "Wikipedia: Dindigul",
        url: "https://en.wikipedia.org/wiki/Dindigul",
      },
      {
        label: "Wikipedia: Dindigul district",
        url: "https://en.wikipedia.org/wiki/Dindigul_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  ariyalur: {
    rulers:
      "Cholas and their Paluvettaraiyar chiefs, then the Vijayanagara Empire and the Madurai Nayaks.",
    towns: ["Ariyalur", "Jayankondam", "Sendurai"],
    reach: {
      road: "NH 136 between Perambalur and Thanjavur passes through Ariyalur.",
      rail: "Ariyalur station on the chord line to Chennai Egmore.",
      air: "Tiruchirappalli International Airport, 76 km from Ariyalur.",
    },
    sources: [
      {
        label: "Wikipedia: Ariyalur",
        url: "https://en.wikipedia.org/wiki/Ariyalur",
      },
      {
        label: "Wikipedia: Ariyalur district",
        url: "https://en.wikipedia.org/wiki/Ariyalur_district",
      },
    ],
  },
  chengalpattu: {
    rulers:
      "Cholas, the Pallavas who carved Mahabalipuram, and the Vijayanagara kings, who built the fort at Chengalpattu in the 16th century. The French took it in 1751 and the British in 1752.",
    famousFor: ["Mahabalipuram stone sculpture"],
    towns: ["Chengalpattu", "Tambaram", "Mahabalipuram", "Madurantakam"],
    reach: {
      road: "The Grand Southern Trunk Road from Chennai passes Chengalpattu.",
      rail: "Chengalpattu Junction. Most trains to the south stop here.",
      air: "Chennai International Airport, 38 km from Chengalpattu.",
    },
    sources: [
      {
        label: "Wikipedia: Chengalpattu",
        url: "https://en.wikipedia.org/wiki/Chengalpattu",
      },
      {
        label: "Wikipedia: Chengalpattu district",
        url: "https://en.wikipedia.org/wiki/Chengalpattu_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  cuddalore: {
    rulers:
      "Pallavas and Cholas, then the Pandyas, the Vijayanagara Empire, the Nayaks and the Marathas. The French and the British fought over the port.",
    towns: ["Cuddalore", "Chidambaram", "Neyveli", "Panruti", "Virudhachalam"],
    reach: {
      road: "NH 32 from Viluppuram to Nagapattinam passes Cuddalore and Chidambaram.",
      rail: "Cuddalore Port Junction and Tiruppadirippuliyur, on the main line from Viluppuram to Tiruchirappalli.",
      air: "Puducherry Airport, 24 km from Cuddalore.",
    },
    sources: [
      {
        label: "Wikipedia: Cuddalore",
        url: "https://en.wikipedia.org/wiki/Cuddalore",
      },
      {
        label: "Wikipedia: Cuddalore district",
        url: "https://en.wikipedia.org/wiki/Cuddalore_district",
      },
    ],
  },
  dharmapuri: {
    rulers:
      "Adhiyaman kings in the Sangam age, then the Pallavas, Rashtrakutas, Cholas and the Kingdom of Mysore. The British took it by the treaty of 1792.",
    towns: ["Dharmapuri", "Harur", "Palacode", "Pennagaram"],
    reach: {
      road: "NH 44 passes through Dharmapuri.",
      rail: "Dharmapuri station on the Bengaluru to Salem line.",
    },
    sources: [
      {
        label: "Wikipedia: Dharmapuri",
        url: "https://en.wikipedia.org/wiki/Dharmapuri",
      },
      {
        label: "Wikipedia: Dharmapuri district",
        url: "https://en.wikipedia.org/wiki/Dharmapuri_district",
      },
    ],
  },
  erode: {
    rulers:
      "Cheras in the Sangam age, then the Pandyas, the Cholas from the 10th century, the Vijayanagara Empire, the Nayaks and Mysore. The British took it in 1799.",
    towns: ["Erode", "Gobichettipalayam", "Bhavani", "Sathyamangalam", "Perundurai"],
    reach: {
      road: "NH 544 between Salem and Coimbatore passes the city.",
      rail: "Erode Junction, one of the major stations of the state.",
      air: "Salem Airport, 84 km, or Coimbatore International Airport, 91 km from Erode.",
    },
    sources: [
      {
        label: "Wikipedia: Erode",
        url: "https://en.wikipedia.org/wiki/Erode",
      },
      {
        label: "Wikipedia: Erode district",
        url: "https://en.wikipedia.org/wiki/Erode_district",
      },
    ],
  },
  kallakurichi: {
    rulers:
      "Cholas, Pallavas and local chiefs such as Malaiyaman of Tirukoilur, then the Gingee Nayaks and the Arcot Nawabs.",
    famousFor: ["Kallakurichi wood carving"],
    towns: ["Kallakurichi", "Tirukoilur", "Ulundurpet", "Sankarapuram", "Chinnasalem"],
    reach: {
      road: "The highway from Salem to Ulundurpet runs through Kallakurichi.",
      rail: "Chinnasalem station on the Salem to Virudhachalam line.",
    },
    sources: [
      {
        label: "Wikipedia: Kallakurichi district",
        url: "https://en.wikipedia.org/wiki/Kallakurichi_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  karur: {
    rulers:
      "Cheras, whose capital may have been here, then the Cholas, the Pandyas, the Vijayanagara Empire, the Madurai Nayaks and Mysore.",
    famousFor: ["Home textiles"],
    towns: ["Karur", "Kulithalai", "Aravakurichi"],
    reach: {
      road: "NH 44 and NH 67 pass through Karur.",
      rail: "Karur Junction.",
      air: "Tiruchirappalli International Airport, 78 km from Karur.",
    },
    sources: [
      {
        label: "Wikipedia: Karur",
        url: "https://en.wikipedia.org/wiki/Karur",
      },
      {
        label: "Wikipedia: Karur district",
        url: "https://en.wikipedia.org/wiki/Karur_district",
      },
    ],
  },
  krishnagiri: {
    rulers:
      "Cheras, Cholas, Pallavas, Gangas and Hoysalas, then the Vijayanagara Empire, Mysore and the Madurai Nayaks.",
    towns: ["Krishnagiri", "Hosur", "Denkanikottai", "Kaveripattinam"],
    reach: {
      road: "NH 44 and NH 48 meet at Krishnagiri.",
      rail: "Hosur station on the Bengaluru to Salem line.",
      air: "Kempegowda International Airport, Bengaluru, about 75 km from Hosur.",
    },
    sources: [
      {
        label: "Wikipedia: Krishnagiri",
        url: "https://en.wikipedia.org/wiki/Krishnagiri",
      },
      {
        label: "Wikipedia: Krishnagiri district",
        url: "https://en.wikipedia.org/wiki/Krishnagiri_district",
      },
      {
        label: "Wikipedia: Hosur",
        url: "https://en.wikipedia.org/wiki/Hosur",
      },
    ],
  },
  mayiladuthurai: {
    rulers:
      "Cholas, then the Pandyas, the Vijayanagara Empire, the Thanjavur Nayaks, the Marathas and the British.",
    famousFor: ["Thaikkal rattan craft"],
    towns: ["Mayiladuthurai", "Sirkazhi", "Tharangambadi", "Kuthalam"],
    reach: {
      road: "NH 32, the East Coast Road, links the district with Chennai and Thoothukudi.",
      rail: "Mayiladuthurai Junction, on the main line between Chennai and Tiruchirappalli.",
      air: "Puducherry Airport, 116 km from Mayiladuthurai.",
    },
    sources: [
      {
        label: "Wikipedia: Mayiladuthurai",
        url: "https://en.wikipedia.org/wiki/Mayiladuthurai",
      },
      {
        label: "Wikipedia: Mayiladuthurai district",
        url: "https://en.wikipedia.org/wiki/Mayiladuthurai_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  nagapattinam: {
    rulers:
      "Cholas, for whom it was a main port. The Portuguese set up here in 1554, the Dutch ruled it from 1660 to 1781, and then the British.",
    towns: ["Nagapattinam", "Velankanni", "Nagore", "Vedaranyam"],
    reach: {
      road: "National highways lead to Viluppuram and to Coimbatore.",
      air: "Tiruchirappalli International Airport, 145 km from Nagapattinam.",
    },
    sources: [
      {
        label: "Wikipedia: Nagapattinam",
        url: "https://en.wikipedia.org/wiki/Nagapattinam",
      },
      {
        label: "Wikipedia: Nagapattinam district",
        url: "https://en.wikipedia.org/wiki/Nagapattinam_district",
      },
    ],
  },
  namakkal: {
    rulers:
      "Valvil Ori and the Cheras in the Sangam age, then the Adhiyamans, who cut the cave temple of Narasimhaswamy, the Cholas and the Hoysalas.",
    famousFor: ["Ardhanareeswarar Temple, Tiruchengode"],
    towns: ["Namakkal", "Tiruchengode", "Rasipuram", "Kumarapalayam", "Paramathi Velur"],
    reach: {
      road: "NH 44 between Salem and Karur passes through Namakkal.",
      rail: "Namakkal station on the Salem to Karur line.",
      air: "Salem Airport, 52 km from Namakkal.",
    },
    sources: [
      {
        label: "Wikipedia: Namakkal",
        url: "https://en.wikipedia.org/wiki/Namakkal",
      },
      {
        label: "Wikipedia: Namakkal district",
        url: "https://en.wikipedia.org/wiki/Namakkal_district",
      },
    ],
  },
  perambalur: {
    rulers:
      "The Vijayanagara Nayaks are believed to have built Ranjankudi Fort. The Nawab of the Carnatic held it, and the British beat the French there in the Battle of Valikondah in 1751.",
    famousFor: ["Arumbavur wood carvings"],
    reach: {
      road: "NH 38 passes through the centre of the district.",
      rail: "Ariyalur station, 40 km, and Tiruchirappalli Junction, 59 km from Perambalur.",
      air: "Tiruchirappalli International Airport.",
    },
    sources: [
      {
        label: "Wikipedia: Perambalur",
        url: "https://en.wikipedia.org/wiki/Perambalur",
      },
      {
        label: "Wikipedia: Perambalur district",
        url: "https://en.wikipedia.org/wiki/Perambalur_district",
      },
      {
        label: "Wikipedia: Ranjankudi Fort",
        url: "https://en.wikipedia.org/wiki/Ranjankudi_Fort",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  pudukkottai: {
    rulers:
      "Mutharaiyars, Cholas and Pandyas, then the Thondaiman kings. Their state came under British protection in 1800.",
    towns: ["Pudukkottai", "Aranthangi", "Thirumayam"],
    reach: {
      road: "NH 336 from Tiruchirappalli and NH 36 from Vikravandi pass through Pudukkottai.",
      rail: "Pudukkottai station has daily express trains to Chennai and Rameswaram.",
      air: "Tiruchirappalli International Airport, 45 km from Pudukkottai.",
    },
    sources: [
      {
        label: "Wikipedia: Pudukkottai",
        url: "https://en.wikipedia.org/wiki/Pudukkottai",
      },
      {
        label: "Wikipedia: Pudukkottai State",
        url: "https://en.wikipedia.org/wiki/Pudukkottai_State",
      },
      {
        label: "Wikipedia: Pudukkottai district",
        url: "https://en.wikipedia.org/wiki/Pudukkottai_district",
      },
    ],
  },
  ranipet: {
    rulers:
      "The Nawabs of the Carnatic ruled from Arcot. One of them founded Ranipet around 1771 across the Palar river.",
    towns: ["Ranipet", "Arcot", "Walajapet", "Arakkonam", "Sholinghur"],
    sources: [
      {
        label: "Wikipedia: Ranipet",
        url: "https://en.wikipedia.org/wiki/Ranipet",
      },
      {
        label: "Wikipedia: Ranipet district",
        url: "https://en.wikipedia.org/wiki/Ranipet_district",
      },
    ],
  },
  salem: {
    rulers:
      "Kolli Mazhavan, Adhiyaman and Valvil Ori in the Sangam age, then the Pandyas, Pallavas, Cholas and Hoysalas, the Vijayanagara Empire, the Madurai Nayaks and Mysore.",
    famousFor: ["Salem sago", "Mettur Dam"],
    towns: ["Salem", "Mettur", "Attur", "Omalur", "Sankagiri", "Edappadi"],
    reach: {
      road: "NH 44 passes the city, with branches to Coimbatore (NH 544) and Ulundurpet (NH 79).",
      rail: "Salem Junction.",
      air: "Salem Airport at Kamalapuram, about 20 km from the city.",
    },
    sources: [
      {
        label: "Wikipedia: Salem, Tamil Nadu",
        url: "https://en.wikipedia.org/wiki/Salem,_Tamil_Nadu",
      },
      {
        label: "Wikipedia: Salem district",
        url: "https://en.wikipedia.org/wiki/Salem_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  sivaganga: {
    rulers:
      "Part of the Ramnad kingdom until Sasivarna Thevar became the first Raja of Sivaganga in 1730.",
    famousFor: ["Keezhadi Museum", "Manamadurai pottery"],
    towns: ["Sivaganga", "Karaikudi", "Manamadurai", "Devakottai"],
    reach: {
      road: "NH 85 from Madurai and NH 36 from Thanjavur pass through Sivaganga.",
      rail: "Karaikudi Junction and Manamadurai Junction.",
      air: "Madurai International Airport, 53 km from Sivaganga.",
    },
    sources: [
      {
        label: "Wikipedia: Sivaganga",
        url: "https://en.wikipedia.org/wiki/Sivaganga",
      },
      {
        label: "Wikipedia: Sivaganga district",
        url: "https://en.wikipedia.org/wiki/Sivaganga_district",
      },
      {
        label: "Wikipedia: Karaikudi",
        url: "https://en.wikipedia.org/wiki/Karaikudi",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  tenkasi: {
    rulers: "Tenkasi was the last capital of the Pandya dynasty.",
    famousFor: ["Kasi Viswanathar Temple"],
    towns: ["Tenkasi", "Courtallam", "Sengottai", "Sankarankovil", "Kadayanallur"],
    reach: {
      rail: "Tenkasi Junction, with lines to Tirunelveli, Virudhunagar and Kollam.",
      air: "Thoothukudi Airport, 91 km from Tenkasi.",
    },
    sources: [
      {
        label: "Wikipedia: Tenkasi",
        url: "https://en.wikipedia.org/wiki/Tenkasi",
      },
      {
        label: "Wikipedia: Tenkasi district",
        url: "https://en.wikipedia.org/wiki/Tenkasi_district",
      },
    ],
  },
  theni: {
    famousFor: ["Cumbum panneer grapes", "Vaigai Dam"],
    towns: ["Theni", "Bodinayakanur", "Periyakulam", "Uthamapalayam", "Andipatti"],
    sources: [
      {
        label: "Wikipedia: Theni district",
        url: "https://en.wikipedia.org/wiki/Theni_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  thoothukudi: {
    rulers:
      "Early Pandyas, whose pearl port was Korkai, then the Cholas, the later Pandyas, the Vijayanagara Empire and the Madurai Nayaks. The Portuguese, the Dutch and the British held the port.",
    famousFor: ["Kovilpatti kadalai mittai", "Udangudi palm jaggery", "Salt pans"],
    towns: ["Thoothukudi", "Tiruchendur", "Kovilpatti", "Ettayapuram"],
    reach: {
      road: "NH 38 and NH 138 lead into Thoothukudi.",
      rail: "Thoothukudi and Kovilpatti are the major stations.",
      air: "Thoothukudi Airport at Vagaikulam, 14 km from the city.",
    },
    sources: [
      {
        label: "Wikipedia: Thoothukudi",
        url: "https://en.wikipedia.org/wiki/Thoothukudi",
      },
      {
        label: "Wikipedia: Thoothukudi district",
        url: "https://en.wikipedia.org/wiki/Thoothukudi_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  tirunelveli: {
    rulers:
      "Pandyas, the Cholas from the 11th to the early 13th century, the Pandyas again, the Vijayanagara Empire and the Madurai Nayaks. The East India Company formed the district in 1790.",
    famousFor: ["Manjolai hills"],
    towns: ["Tirunelveli", "Palayamkottai", "Ambasamudram", "Valliyur"],
    reach: {
      road: "NH 44 passes through the city.",
      rail: "Tirunelveli Junction.",
      air: "Thoothukudi Airport, 32 km from Tirunelveli.",
    },
    sources: [
      {
        label: "Wikipedia: Tirunelveli",
        url: "https://en.wikipedia.org/wiki/Tirunelveli",
      },
      {
        label: "Wikipedia: Tirunelveli district",
        url: "https://en.wikipedia.org/wiki/Tirunelveli_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  tirupathur: {
    towns: ["Tirupathur", "Vaniyambadi", "Ambur", "Jolarpettai"],
    reach: {
      road: "NH 48 between Chennai and Bengaluru crosses the district.",
      rail: "Jolarpettai, a major rail head.",
    },
    sources: [
      {
        label: "Wikipedia: Tirupathur district",
        url: "https://en.wikipedia.org/wiki/Tirupathur_district",
      },
      {
        label: "Wikipedia: Yelagiri",
        url: "https://en.wikipedia.org/wiki/Yelagiri",
      },
    ],
  },
  tiruppur: {
    rulers:
      "Cheras in the Sangam age, then the Kongu Cholas, who had a capital at Dharapuram, the Pandyas, the Vijayanagara Empire, the Nayaks and Mysore.",
    towns: ["Tiruppur", "Dharapuram", "Udumalpet", "Palladam", "Kangeyam", "Avinashi"],
    reach: {
      rail: "Tiruppur station on the Jolarpettai to Shoranur line.",
      air: "Coimbatore International Airport, 45 km from Tiruppur.",
    },
    sources: [
      {
        label: "Wikipedia: Tiruppur",
        url: "https://en.wikipedia.org/wiki/Tiruppur",
      },
      {
        label: "Wikipedia: Tiruppur district",
        url: "https://en.wikipedia.org/wiki/Tiruppur_district",
      },
      {
        label: "Wikipedia: Dharapuram",
        url: "https://en.wikipedia.org/wiki/Dharapuram",
      },
    ],
  },
  tiruvallur: {
    rulers:
      "Pallavas from the 7th century. The Dutch founded their first post in India at Pulicat in 1609 and gave it to the British in 1825.",
    towns: ["Tiruvallur", "Avadi", "Tiruttani", "Ponneri"],
    reach: {
      rail: "Tiruvallur station, on the suburban line from Chennai Central.",
      air: "Chennai International Airport, 42 km from Tiruvallur.",
    },
    sources: [
      {
        label: "Wikipedia: Thiruvallur",
        url: "https://en.wikipedia.org/wiki/Thiruvallur",
      },
      {
        label: "Wikipedia: Tiruvallur district",
        url: "https://en.wikipedia.org/wiki/Tiruvallur_district",
      },
    ],
  },
  tiruvannamalai: {
    rulers:
      "Pallavas, then the Cholas from 850 to 1280. The Hoysala kings made Tiruvannamalai their capital from 1328.",
    famousFor: ["Karthigai Deepam"],
    towns: ["Tiruvannamalai", "Arani", "Cheyyar", "Vandavasi", "Polur"],
    reach: {
      road: "NH 77 between Puducherry and Krishnagiri and NH 38 from Vellore meet here.",
      rail: "Tiruvannamalai station on the Katpadi to Viluppuram line.",
      air: "Chennai International Airport, 172 km from Tiruvannamalai.",
    },
    sources: [
      {
        label: "Wikipedia: Tiruvannamalai",
        url: "https://en.wikipedia.org/wiki/Tiruvannamalai",
      },
      {
        label: "Wikipedia: Tiruvannamalai district",
        url: "https://en.wikipedia.org/wiki/Tiruvannamalai_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  tiruvarur: {
    rulers:
      "Cholas, for whom it was one of five traditional capitals, then the Pandyas, the Vijayanagara Empire, the Thanjavur Nayaks, the Marathas and the British.",
    towns: ["Tiruvarur", "Mannargudi", "Thiruthuraipoondi", "Muthupet", "Koothanallur"],
    reach: {
      rail: "Tiruvarur Junction, with lines to Thanjavur, Mayiladuthurai, Nagapattinam and Thiruthuraipoondi.",
      air: "Tiruchirappalli International Airport, 110 km from Tiruvarur.",
    },
    sources: [
      {
        label: "Wikipedia: Thiruvarur",
        url: "https://en.wikipedia.org/wiki/Thiruvarur",
      },
      {
        label: "Wikipedia: Tiruvarur district",
        url: "https://en.wikipedia.org/wiki/Tiruvarur_district",
      },
    ],
  },
  vellore: {
    rulers:
      "Pallavas, Cholas, Rashtrakutas and the Sambuvaraya chiefs, then the Vijayanagara Empire, which built the fort in the 16th century.",
    famousFor: ["Jalakandeswarar Temple"],
    towns: ["Vellore", "Katpadi", "Gudiyatham"],
    reach: {
      road: "NH 48 between Chennai and Bengaluru crosses the district.",
      rail: "Katpadi Junction, on the line between Chennai and Bengaluru.",
    },
    sources: [
      {
        label: "Wikipedia: Vellore",
        url: "https://en.wikipedia.org/wiki/Vellore",
      },
      {
        label: "Wikipedia: Vellore district",
        url: "https://en.wikipedia.org/wiki/Vellore_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
  viluppuram: {
    rulers:
      "Early Cholas, then the Pallavas under Simhavishnu, and the Cholas again from Vijayalaya. The East India Company took it after the wars between the British and the French.",
    towns: ["Viluppuram", "Tindivanam", "Gingee", "Marakkanam"],
    reach: {
      road: "The highway between Chennai and Tiruchirappalli passes through Viluppuram.",
      rail: "Viluppuram Junction.",
    },
    sources: [
      {
        label: "Wikipedia: Viluppuram",
        url: "https://en.wikipedia.org/wiki/Viluppuram",
      },
      {
        label: "Wikipedia: Viluppuram district",
        url: "https://en.wikipedia.org/wiki/Viluppuram_district",
      },
    ],
  },
  virudhunagar: {
    rulers:
      "Later Pandyas, the Vijayanagara Empire and the Madurai Nayaks until 1736, then the Arcot Nawabs. The British took it in 1801.",
    famousFor: ["Srivilliputhur palkova"],
    towns: ["Virudhunagar", "Rajapalayam", "Sivakasi", "Srivilliputhur", "Aruppukkottai", "Sattur"],
    reach: {
      road: "NH 44 passes Virudhunagar, and NH 744 links Madurai with Srivilliputhur and Rajapalayam.",
      rail: "Virudhunagar Junction, on the line from Madurai to Kanniyakumari.",
      air: "Madurai Airport, 45 km from Virudhunagar.",
    },
    sources: [
      {
        label: "Wikipedia: Virudhunagar",
        url: "https://en.wikipedia.org/wiki/Virudhunagar",
      },
      {
        label: "Wikipedia: Rajapalayam",
        url: "https://en.wikipedia.org/wiki/Rajapalayam",
      },
      {
        label: "Wikipedia: Virudhunagar district",
        url: "https://en.wikipedia.org/wiki/Virudhunagar_district",
      },
      {
        label: "Wikipedia: Geographical indications in India",
        url: "https://en.wikipedia.org/wiki/List_of_geographical_indications_in_India",
      },
    ],
  },
};
