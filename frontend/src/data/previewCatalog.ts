import { Shop, Vehicle } from "../types";

export const PREVIEW_SHOPS: Shop[] = [
  {
    id: "shop-panaji-royal",
    ownerId: "preview-partner-goa",
    name: "Royal Motohub Rentals",
    tagline: "Coastal cruisers & verified commuter scooters since 2019",
    city: "Goa",
    area: "Panaji",
    locality: "Kadamba Waterfront",
    address: "MG Road, Near Kadamba Stand, Panaji, Goa",
    lat: 15.4989,
    lng: 73.8278,
    distanceKm: 1.4,
    isHubX: true,
    verifiedStatus: "verified",
    autoAcceptBookings: true,
    trust: {
      overall: 9.4,
      honesty: 9.5,
      condition: 9.4,
      punctuality: 9.3,
      communication: 9.4,
      reviewCount: 142,
    },
    images: ["/vehicles/royal-enfield.jpg"],
    features: ["Instant Pickup", "Escrow Deposit", "Helmet Included", "Doorstep Delivery"],
    reviews: [
      {
        id: "rev-panaji-1",
        author: "Riya Sharma",
        rating: 5,
        comment: "Clean Hunter 350 and fast digital pickup in Panaji.",
        date: "3 days ago",
      },
    ],
    vehicleCount: 2,
    availableCount: 2,
  },
  {
    id: "shop-calangute-wheels",
    ownerId: "preview-partner-calangute",
    name: "Coastal Wheels Hub",
    tagline: "Electric scooters & doorstep beach stay delivery",
    city: "Goa",
    area: "Calangute",
    locality: "Baga-Calangute Link",
    address: "Baga-Calangute Link Road, North Goa",
    lat: 15.5439,
    lng: 73.7553,
    distanceKm: 4.8,
    isHubX: true,
    verifiedStatus: "verified",
    autoAcceptBookings: true,
    trust: {
      overall: 9.6,
      honesty: 9.7,
      condition: 9.6,
      punctuality: 9.5,
      communication: 9.6,
      reviewCount: 118,
    },
    images: ["/vehicles/ather-450x.jpg"],
    features: ["EV Fast Charge", "Free Helmet", "Doorstep Delivery", "UPI Escrow"],
    reviews: [
      {
        id: "rev-calangute-1",
        author: "Neha Gupta",
        rating: 5,
        comment: "Doorstep Activa 6G delivery right to our beach stay.",
        date: "5 days ago",
      },
    ],
    vehicleCount: 2,
    availableCount: 2,
  },
  {
    id: "shop-dehradun-trails",
    ownerId: "preview-partner-ddn",
    name: "Himalayan Trails Garage",
    tagline: "Mountain-tuned 4x4s, SUVs & hill bikes for Mussoorie trips",
    city: "Dehradun",
    area: "Rajpur Road",
    locality: "Jakhan Crossing",
    address: "Jakhan Crossing, Rajpur Road, Dehradun, Uttarakhand",
    lat: 30.3547,
    lng: 78.0672,
    distanceKm: 2.1,
    isHubX: true,
    verifiedStatus: "verified",
    autoAcceptBookings: true,
    trust: {
      overall: 9.5,
      honesty: 9.6,
      condition: 9.5,
      punctuality: 9.4,
      communication: 9.5,
      reviewCount: 196,
    },
    images: ["/vehicles/hyundai-creta.jpg"],
    features: ["Hill-Tested Brakes", "24x7 Roadside Help", "Digital Walkaround", "Escrow Refund"],
    reviews: [
      {
        id: "rev-ddn-1",
        author: "Aman Rawat",
        rating: 5,
        comment: "Smooth pickup on Rajpur Road, spotless SUV for Mussoorie climb.",
        date: "2 days ago",
      },
    ],
    vehicleCount: 2,
    availableCount: 2,
  },
  {
    id: "shop-bengaluru-apex",
    ownerId: "preview-partner-blr",
    name: "Apex Self-Drive Hub",
    tagline: "Hatchbacks, SUVs & EVs minutes from Indiranagar Metro",
    city: "Bengaluru",
    area: "Indiranagar",
    locality: "100 Feet Road",
    address: "100 Feet Road, Near Metro Station, Indiranagar, Bengaluru",
    lat: 12.9784,
    lng: 77.6408,
    distanceKm: 1.9,
    isHubX: true,
    verifiedStatus: "verified",
    autoAcceptBookings: true,
    trust: {
      overall: 9.2,
      honesty: 9.3,
      condition: 9.1,
      punctuality: 9.2,
      communication: 9.2,
      reviewCount: 164,
    },
    images: ["/vehicles/ktm-duke.jpg"],
    features: ["Metro Adjacent", "Verified Helmets", "Transparent Deposit"],
    reviews: [
      {
        id: "rev-blr-1",
        author: "Karan Negi",
        rating: 5,
        comment: "Fast pickup right beside Indiranagar Metro station.",
        date: "1 week ago",
      },
    ],
    vehicleCount: 1,
    availableCount: 1,
  },
];

export const PREVIEW_VEHICLES: Vehicle[] = [
  {
    id: "veh-thar-goa",
    shopId: "shop-panaji-royal",
    shopName: "Royal Motohub Rentals",
    shopCity: "Goa",
    shopArea: "Panaji",
    shopAddress: "MG Road, Near Kadamba Stand, Panaji, Goa",
    shopIsHubX: true,
    shopTrustOverall: 9.4,
    distanceKm: 1.4,
    isBookable: true,
    hasActiveOverlap: false,
    type: "car",
    model: "Mahindra Thar 4x4 (Convertible Top)",
    brand: "Mahindra",
    year: 2024,
    fuel: "Diesel",
    mileage: "14 km/l",
    transmission: "Automatic",
    condition: "Mint",
    damageNotes: "Zero body dents. Freshly detailed prior to morning handover.",
    accessories: ["AC", "Bluetooth", "4x4 Low-Range", "Dual Airbags"],
    images: ["/vehicles/mahindra-thar.jpg", "/vehicles/hyundai-creta.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/mahindra-thar.jpg", notes: "Body panels scratch-free.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/mahindra-thar.jpg", notes: "12,480 km logged at hub.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/mahindra-thar.jpg", notes: "All-terrain 85% tread depth.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/mahindra-thar.jpg", notes: "mHawk Diesel & 4x4 tested.", status: "Verified" },
    ],
    pricePerHour: 299,
    pricePerDay: 2499,
    deposit: 5000,
    available: true,
    maintenanceMode: false,
    dynamicPriceTag: "Weekend Favorite",
    rating: 4.9,
    totalTrips: 84,
  },
  {
    id: "veh-hunter-goa",
    shopId: "shop-panaji-royal",
    shopName: "Royal Motohub Rentals",
    shopCity: "Goa",
    shopArea: "Panaji",
    shopAddress: "MG Road, Near Kadamba Stand, Panaji, Goa",
    shopIsHubX: true,
    shopTrustOverall: 9.4,
    distanceKm: 1.4,
    isBookable: true,
    hasActiveOverlap: false,
    type: "bike",
    model: "Royal Enfield Hunter 350 (Dapper Ash)",
    brand: "Royal Enfield",
    year: 2024,
    fuel: "Petrol",
    mileage: "36 km/l",
    transmission: "Manual",
    condition: "Mint",
    damageNotes: "Tank & exhaust inspected cleanly with zero scratches.",
    accessories: ["Free ISI Helmet", "Dual-Channel ABS", "Phone Mount"],
    images: ["/vehicles/royal-enfield.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/royal-enfield.jpg", notes: "Zero tank scratches.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/royal-enfield.jpg", notes: "6,210 km verified.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/royal-enfield.jpg", notes: "Front & rear tubeless good.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/royal-enfield.jpg", notes: "349cc J-series tuned.", status: "Verified" },
    ],
    pricePerHour: 99,
    pricePerDay: 799,
    deposit: 1500,
    available: true,
    maintenanceMode: false,
    dynamicPriceTag: "Top Rated",
    rating: 4.8,
    totalTrips: 69,
  },
  {
    id: "veh-ather-goa",
    shopId: "shop-calangute-wheels",
    shopName: "Coastal Wheels Hub",
    shopCity: "Goa",
    shopArea: "Calangute",
    shopAddress: "Baga-Calangute Link Road, North Goa",
    shopIsHubX: true,
    shopTrustOverall: 9.6,
    distanceKm: 4.8,
    isBookable: true,
    hasActiveOverlap: false,
    type: "scooty",
    model: "Ather 450X Gen 3 (Electric Scooter)",
    brand: "Ather",
    year: 2025,
    fuel: "Electric",
    mileage: "105 km/charge",
    transmission: "Automatic",
    condition: "Mint",
    damageNotes: "Spotless matte finish. Portable charger included in boot.",
    accessories: ["Free ISI Helmet", "Portable Charger", "Touchscreen Maps"],
    images: ["/vehicles/ather-450x.jpg", "/vehicles/activa-6g.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/ather-450x.jpg", notes: "Matte body panels clean.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/ather-450x.jpg", notes: "3,450 km · 98% SoC.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/ather-450x.jpg", notes: "Rear & front grip healthy.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/ather-450x.jpg", notes: "Warp mode battery checked.", status: "Verified" },
    ],
    pricePerHour: 60,
    pricePerDay: 499,
    deposit: 1000,
    available: true,
    maintenanceMode: false,
    dynamicPriceTag: "Zero Fuel",
    rating: 4.9,
    totalTrips: 52,
  },
  {
    id: "veh-creta-dehradun",
    shopId: "shop-dehradun-trails",
    shopName: "Himalayan Trails Garage",
    shopCity: "Dehradun",
    shopArea: "Rajpur Road",
    shopAddress: "Jakhan Crossing, Rajpur Road, Dehradun, Uttarakhand",
    shopIsHubX: true,
    shopTrustOverall: 9.5,
    distanceKm: 2.1,
    isBookable: true,
    hasActiveOverlap: false,
    type: "car",
    model: "Hyundai Creta SX (O) Turbo",
    brand: "Hyundai",
    year: 2024,
    fuel: "Petrol",
    mileage: "16 km/l",
    transmission: "Automatic",
    condition: "Mint",
    damageNotes: "Hill-tested brakes and sanitized cabin.",
    accessories: ["AC", "Panoramic Sunroof", "Reverse Camera", "GPS"],
    images: ["/vehicles/hyundai-creta.jpg", "/vehicles/maruti-swift.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/hyundai-creta.jpg", notes: "No bumper scuffs.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/hyundai-creta.jpg", notes: "18,900 km verified.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/hyundai-creta.jpg", notes: "Hill-braking inspected.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/hyundai-creta.jpg", notes: "Turbo & AC serviced.", status: "Verified" },
    ],
    pricePerHour: 249,
    pricePerDay: 1899,
    deposit: 4000,
    available: true,
    maintenanceMode: false,
    dynamicPriceTag: "Himalayan Favorite",
    rating: 4.8,
    totalTrips: 78,
  },
  {
    id: "veh-swift-dehradun",
    shopId: "shop-dehradun-trails",
    shopName: "Himalayan Trails Garage",
    shopCity: "Dehradun",
    shopArea: "Rajpur Road",
    shopAddress: "Jakhan Crossing, Rajpur Road, Dehradun, Uttarakhand",
    shopIsHubX: true,
    shopTrustOverall: 9.5,
    distanceKm: 2.1,
    isBookable: true,
    hasActiveOverlap: false,
    type: "car",
    model: "Maruti Swift ZXi+ (2024)",
    brand: "Maruti Suzuki",
    year: 2024,
    fuel: "Petrol",
    mileage: "22 km/l",
    transmission: "Manual",
    condition: "Good",
    damageNotes: "Clean hatchback with full luggage boot.",
    accessories: ["AC", "Bluetooth", "Apple CarPlay", "Dual Airbags"],
    images: ["/vehicles/maruti-swift.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/maruti-swift.jpg", notes: "Pearl white clean coat.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/maruti-swift.jpg", notes: "9,120 km verified.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/maruti-swift.jpg", notes: "Fresh alignment.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/maruti-swift.jpg", notes: "22 km/l fuel economy.", status: "Verified" },
    ],
    pricePerHour: 149,
    pricePerDay: 1299,
    deposit: 3000,
    available: true,
    maintenanceMode: false,
    dynamicPriceTag: "Best Value",
    rating: 4.7,
    totalTrips: 112,
  },
  {
    id: "veh-activa-calangute",
    shopId: "shop-calangute-wheels",
    shopName: "Coastal Wheels Hub",
    shopCity: "Goa",
    shopArea: "Calangute",
    shopAddress: "Baga-Calangute Link Road, North Goa",
    shopIsHubX: true,
    shopTrustOverall: 9.6,
    distanceKm: 4.8,
    isBookable: true,
    hasActiveOverlap: false,
    type: "scooty",
    model: "Honda Activa 6G Smart",
    brand: "Honda",
    year: 2024,
    fuel: "Petrol",
    mileage: "50 km/l",
    transmission: "Automatic",
    condition: "Good",
    damageNotes: "Light hairline scuff on right mirror edge logged.",
    accessories: ["Free ISI Helmet", "Under-seat Storage", "USB Charger"],
    images: ["/vehicles/activa-6g.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/activa-6g.jpg", notes: "No cracks or scrapes.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/activa-6g.jpg", notes: "11,240 km verified.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/activa-6g.jpg", notes: "Tubeless checked.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/activa-6g.jpg", notes: "Silent eSP start.", status: "Verified" },
    ],
    pricePerHour: 45,
    pricePerDay: 349,
    deposit: 800,
    available: true,
    maintenanceMode: false,
    rating: 4.7,
    totalTrips: 145,
  },
  {
    id: "veh-duke-bengaluru",
    shopId: "shop-bengaluru-apex",
    shopName: "Apex Self-Drive Hub",
    shopCity: "Bengaluru",
    shopArea: "Indiranagar",
    shopAddress: "100 Feet Road, Near Metro Station, Indiranagar, Bengaluru",
    shopIsHubX: true,
    shopTrustOverall: 9.2,
    distanceKm: 1.9,
    isBookable: true,
    hasActiveOverlap: false,
    type: "bike",
    model: "KTM Duke 250 ABS",
    brand: "KTM",
    year: 2024,
    fuel: "Petrol",
    mileage: "30 km/l",
    transmission: "Manual",
    condition: "Mint",
    damageNotes: "Zero track/drop damage. Serviced 400 km ago.",
    accessories: ["Full-Face Helmet", "Slipper Clutch", "Dual ABS"],
    images: ["/vehicles/ktm-duke.jpg"],
    walkaroundSections: [
      { key: "exterior", label: "Exterior", imageUrl: "/vehicles/ktm-duke.jpg", notes: "Clean orange fairing.", status: "Verified" },
      { key: "odometer", label: "Odometer", imageUrl: "/vehicles/ktm-duke.jpg", notes: "7,650 km verified.", status: "Verified" },
      { key: "tyres", label: "Tyres", imageUrl: "/vehicles/ktm-duke.jpg", notes: "Metzeler 80% life.", status: "Verified" },
      { key: "engine", label: "Engine", imageUrl: "/vehicles/ktm-duke.jpg", notes: "Liquid-cooled serviced.", status: "Verified" },
    ],
    pricePerHour: 120,
    pricePerDay: 949,
    deposit: 2000,
    available: true,
    maintenanceMode: false,
    dynamicPriceTag: "Sport Street",
    rating: 4.8,
    totalTrips: 43,
  },
];

export interface PreviewFilterParams {
  type?: string;
  q?: string;
  location?: string;
  hubxOnly?: boolean;
  availableOnly?: boolean;
  fuel?: string;
  transmission?: string;
  minTrust?: number;
  maxPrice?: number;
  sort?: string;
}

export function filterPreviewVehicles(params: PreviewFilterParams): {
  vehicles: Vehicle[];
  shops: Shop[];
} {
  let list = [...PREVIEW_VEHICLES];

  if (params.type && params.type !== "all") {
    list = list.filter((v) => v.type === params.type);
  }
  if (params.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    list = list.filter(
      (v) =>
        v.model.toLowerCase().includes(q) ||
        v.brand.toLowerCase().includes(q) ||
        (v.shopName || "").toLowerCase().includes(q) ||
        (v.shopArea || "").toLowerCase().includes(q)
    );
  }
  if (params.location?.trim()) {
    const loc = params.location.trim().toLowerCase();
    const cityMatches = list.filter(
      (v) =>
        (v.shopCity || "").toLowerCase().includes(loc) ||
        (v.shopArea || "").toLowerCase().includes(loc) ||
        loc.includes((v.shopCity || "").toLowerCase())
    );
    if (cityMatches.length > 0) {
      list = cityMatches;
    }
  }
  if (params.hubxOnly) {
    list = list.filter((v) => v.shopIsHubX);
  }
  if (params.availableOnly) {
    list = list.filter((v) => v.isBookable !== false && v.available && !v.maintenanceMode);
  }
  if (params.fuel && params.fuel !== "all") {
    list = list.filter((v) => v.fuel.toLowerCase() === params.fuel?.toLowerCase());
  }
  if (params.transmission && params.transmission !== "all") {
    list = list.filter((v) => v.transmission.toLowerCase() === params.transmission?.toLowerCase());
  }
  if (params.minTrust && params.minTrust > 0) {
    list = list.filter((v) => (v.shopTrustOverall || 0) >= params.minTrust!);
  }
  if (params.maxPrice && params.maxPrice < 3000) {
    list = list.filter((v) => v.pricePerDay <= params.maxPrice!);
  }

  switch (params.sort) {
    case "price_asc":
      list.sort((a, b) => a.pricePerDay - b.pricePerDay);
      break;
    case "price_desc":
      list.sort((a, b) => b.pricePerDay - a.pricePerDay);
      break;
    case "rating_desc":
      list.sort((a, b) => b.rating - a.rating);
      break;
    case "distance_asc":
      list.sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
      break;
    default:
      list.sort((a, b) => (b.shopTrustOverall || 0) - (a.shopTrustOverall || 0));
      break;
  }

  return { vehicles: list, shops: PREVIEW_SHOPS };
}

export function getPreviewVehicleById(id: string): { vehicle: Vehicle; shop: Shop | null } | null {
  const vehicle = PREVIEW_VEHICLES.find((v) => v.id === id);
  if (!vehicle) return null;
  const shop = PREVIEW_SHOPS.find((s) => s.id === vehicle.shopId) || null;
  return { vehicle, shop };
}

export function getPreviewShopById(id: string): { shop: Shop; vehicles: Vehicle[] } | null {
  const shop = PREVIEW_SHOPS.find((s) => s.id === id);
  if (!shop) return null;
  const vehicles = PREVIEW_VEHICLES.filter((v) => v.shopId === id);
  return { shop, vehicles };
}
