import fs from "fs";

/**
 * Dedicated curated authentic photos for Tamil Nadu places matching categories:
 * - Temples (Gopuram, Sanctum, Dravidian Architecture)
 * - Hill stations (Misty Peaks, Tea Plantations, Shola Valleys)
 * - Waterfalls (Cascading Streams, Forest Plunges)
 * - Beaches (Shorelines, Coastal Promenades)
 * - Forts & Palaces (Granite Ramparts, Carved Pillars)
 * - Food & Markets (Banana Leaf Feasts, Street Bazaars)
 * - Dams & Lakes (Reservoirs, Boat Houses)
 */

export const REAL_PLACE_IMAGES: Record<string, string> = {
  // Temples
  "Alagar Kovil": "https://upload.wikimedia.org/wikipedia/commons/b/b5/AzhagarKovil_Madurai.JPG",
  "Palani Murugan Temple": "",
  "Tiruvannamalai": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/8a/Tiruvannamalai_Montage.jpg/1280px-Tiruvannamalai_Montage.jpg",
  "Ekambareswarar Temple": "https://upload.wikimedia.org/wikipedia/commons/0/06/Ekambareswarar5.jpg",
  "Arunachaleswarar Temple": "https://upload.wikimedia.org/wikipedia/commons/2/26/Arunachalam_temple_from_a_nearby_hill.jpg",
  "Thillai Nataraja Temple": "https://upload.wikimedia.org/wikipedia/commons/4/44/Le_temple_de_Shiva_Nataraja_%28Chidambaram%2C_Inde%29_%2814037020332%29.jpg",
  "Chidambaram Thillai Nataraja Temple": "https://upload.wikimedia.org/wikipedia/commons/4/44/Le_temple_de_Shiva_Nataraja_%28Chidambaram%2C_Inde%29_%2814037020332%29.jpg",
  "Velliangiri Hills": "https://upload.wikimedia.org/wikipedia/commons/8/83/Velliangiri_Mountains.jpg",
  "Palamalai": "",
  "Kapaleeshwarar Temple": "https://upload.wikimedia.org/wikipedia/commons/9/99/Kapaleeswarar1.jpg",
  "Kapaleeshwarar Temple (Mylapore)": "https://upload.wikimedia.org/wikipedia/commons/9/99/Kapaleeswarar1.jpg",
  "Airavatesvara Temple": "",
  "Kanchi Kamakshi Amman Temple": "",
  "Kamakshi Amman Temple": "",
  "Kailasanathar Temple": "",
  "Varadharaja Perumal Temple": "",
  "Sikkal Singaravelar Temple": "",
  "Samayapuram Mariamman Temple": "",
  "Suchindram Thanumalayan Temple": "",
  "Thirukadaiyur Temple": "",
  "Mayuranathaswamy Temple": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Thiruvenkadu_%285%29.jpg",
  "Mayuranathaswamy Temple & Poompuhar Beach": "https://upload.wikimedia.org/wikipedia/commons/f/fd/Thiruvenkadu_%285%29.jpg",
  "Vaitheeswaran Koil": "",
  "Thiruvarur Thyagaraja Temple": "https://upload.wikimedia.org/wikipedia/commons/0/07/Thiruvarur001.jpg",
  "Thyagaraja Swamy Temple & Kamalalayam Tank": "https://upload.wikimedia.org/wikipedia/commons/0/07/Thiruvarur001.jpg",
  "Gangaikonda Cholapuram Temple": "https://upload.wikimedia.org/wikipedia/commons/thumb/4/48/GangaiKonda_Cholapuram%28Front_View%29.JPG/1280px-GangaiKonda_Cholapuram%28Front_View%29.JPG",
  "Mahabalipuram Shore Temple": "",
  "Bhavani Sangameswarar Temple (Kooduthurai)": "",
  "Ramanathaswamy Temple & 22 Theerthams": "",
  "Srirangam Ranganathaswamy Temple": "",
  "Rockfort Ucchi Pillayar Temple": "",
  "Nellaiappar & Kanthimathi Temple": "",
  "Annamalaiyar Temple & 217ft Rajagopuram": "https://upload.wikimedia.org/wikipedia/commons/2/26/Arunachalam_temple_from_a_nearby_hill.jpg",
  "Arulmigu Meenakshi Sundareswarar Temple": "",
  "Kurinji Andavar Temple": "",
  "Kuzhanthai Velappar Temple (Poombarai)": "",
  "Elk Hill Murugan Temple": "",
  "Brihadeeswarar Temple (Thanjavur Big Temple)": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Thanjavur_2.jpg/1280px-Thanjavur_2.jpg",
  "Pasupatheeswarar Temple": "",
  "Namakkal Monolithic Anjaneyar Temple & Rock Fort": "",
  "Mahendravadi Pallava Cave Temple & Arcot Gate": "https://upload.wikimedia.org/wikipedia/commons/8/8c/Rock_Cut_Temple.jpeg",
  "Avinashi Lingeshwarar Temple & Nanjarayan Sanctuary": "",
  "Srivilliputhur Andal Temple & Vatapatrasayee Temple": "",
  "Kulasekarapattinam": "",
  "Vallimalai Hills": "",

  // Hill stations, gardens & nature
  "Government Botanical Garden Ooty": "https://upload.wikimedia.org/wikipedia/commons/c/c1/Botanical_Gardens_-_Ootacamund_%28Ooty%29_-_India_03.JPG",
  "Government Botanical Garden": "https://upload.wikimedia.org/wikipedia/commons/c/c1/Botanical_Gardens_-_Ootacamund_%28Ooty%29_-_India_03.JPG",
  "Ooty Tea Factory": "",
  "Tea & Chocolate Factory": "",
  "Bryant Park Botanical Garden": "",
  "Chettiar Park": "",
  "Sim's Park Coonoor": "",
  "Government Orange Farm (Burliar)": "",
  "Tirumala Alipiri Footpath": "",

  // Dams & Reservoirs
  "Aliyar Dam": "https://upload.wikimedia.org/wikipedia/commons/f/f5/Aliyar-Dam-TopView.jpg",
  "Bhavanisagar Dam": "https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/BhavaniSagarDam.JPG/1280px-BhavaniSagarDam.JPG",
  "Chembarambakkam Lake Walkway": "",

  // Beaches
  "Mahabalipuram Beach": "",
  "Mahabalipuram Beach (Mamallapuram)": "",

  // Forts & Heritage Sites
  "Thanjavur": "https://upload.wikimedia.org/wikipedia/commons/thumb/8/81/Thanjavur_2.jpg/1280px-Thanjavur_2.jpg",
  "Ramanathapuram": "",
  "Dindigul Fort": "",
  "Thanjavur Maratha Palace": "",
  "Tirumayam Fort": "",
  "Attur Fort": "",
  "Ranjankudi Fort": "https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/Ranjankudi_Fort-Perambalur_district-Tamil_Nadu.jpg/1280px-Ranjankudi_Fort-Perambalur_district-Tamil_Nadu.jpg",
  "Gingee Fort (Rajagiri & Krishnagiri Citadel)": "",
  "Vellore Fort & Jalakanteswarar Temple": "",
  "Karaikudi Chettinad Palace & Heritage Mansions": "",
  "Sittannavasal Cave Frescoes & Thirumayam Fort": "https://upload.wikimedia.org/wikipedia/commons/8/8c/Rock_Cut_Temple.jpeg",
  "Adiyogi Shiva Statue (Isha Yoga Center)": "",
  "Pamban Sea Bridge & Cantilever Rail Span": "",
  "DakshinaChitra": "",
  "Kamarajar Memorial House & Museum": "",
  "Sriperumbudur": "",
  "Adyar": "",
  "Mylapore": "https://upload.wikimedia.org/wikipedia/commons/f/f1/Mylapore_Theppam_Festival.jpg",

  // Food & Markets
  "South Indian Breakfast Experience": "",
  "South Indian Lunch Experience": "",
  "Sowcarpet": "",
  "Mylapore Traditional Market": "",
  "Vilakkuthoon & Chithirai Street Brass Market": "",
  "VGP Universal Kingdom": "",
};

export function getCuratedPlaceImage(placeName: string, category?: string): string {
  // 1. Direct match
  if (REAL_PLACE_IMAGES[placeName]) {
    return REAL_PLACE_IMAGES[placeName];
  }

  // 2. Substring matching
  const lower = placeName.toLowerCase();
  for (const [key, url] of Object.entries(REAL_PLACE_IMAGES)) {
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return url;
    }
  }

  // 3. Category based themed photo
  const cat = (category || "").toLowerCase();
  if (cat.includes("temple") || cat.includes("spiritual")) {
    return "";
  }
  if (cat.includes("hill") || cat.includes("mountain") || cat.includes("nature")) {
    return "";
  }
  if (cat.includes("fall") || cat.includes("waterfall")) {
    return "";
  }
  if (cat.includes("beach") || cat.includes("coastal")) {
    return "";
  }
  if (cat.includes("food")) {
    return "";
  }
  if (cat.includes("fort") || cat.includes("heritage") || cat.includes("palace")) {
    return "";
  }
  if (cat.includes("shopping") || cat.includes("thrift")) {
    return "";
  }

  return "";
}
