import type { AdDetails } from './categorySpecs';
import type { AdCondition } from '../types/marketplace';

export interface DemoSeedTemplate {
  id: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName: string;
  subcategory: string;
  price: number;
  negotiable: boolean;
  condition: AdCondition;
  city: string;
  area: string;
  sellerLabel: string;
  images: string[];
  details?: AdDetails;
  featured: boolean;
}

export const HD_PRODUCT_IMAGES = {
  civic: '/src/assets/images/ad_honda_civic_1797242991898.jpg',
  compactCar: '/src/assets/images/ad_compact_car_1797597363203.jpg',
  bike: '/src/assets/images/ad_honda_bike_1797242992311.jpg',
  iphone: '/src/assets/images/ad_iphone_pro_1797242992199.jpg',
  android: '/src/assets/images/ad_android_flagship_1797597363434.jpg',
  laptop: '/src/assets/images/ad_electronics_laptop_1797597363744.jpg',
  appliance: '/src/assets/images/ad_home_appliance_1797597365104.jpg',
  villa: '/src/assets/images/ad_dha_villa_1797242994896.jpg',
  sofa: '/src/assets/images/ad_modern_sofa_1797242993691.jpg',
  fashion: '/src/assets/images/ad_fashion_watch_1797597365005.jpg',
} as const;

const PAK_LOCATIONS: Array<{ city: string; area: string }> = [
  { city: 'Karachi', area: 'DHA Defence' },
  { city: 'Lahore', area: 'Gulberg' },
  { city: 'Islamabad', area: 'F-7' },
  { city: 'Karachi', area: 'Clifton' },
  { city: 'Lahore', area: 'DHA Defence' },
  { city: 'Islamabad', area: 'F-10' },
  { city: 'Karachi', area: 'Gulshan-e-Iqbal' },
  { city: 'Lahore', area: 'Johar Town' },
  { city: 'Islamabad', area: 'G-11' },
  { city: 'Rawalpindi', area: 'Bahria Town Rawalpindi' },
  { city: 'Karachi', area: 'PECHS' },
  { city: 'Lahore', area: 'Model Town' },
  { city: 'Islamabad', area: 'DHA Islamabad' },
  { city: 'Karachi', area: 'Bahria Town Karachi' },
  { city: 'Lahore', area: 'Bahria Town Lahore' },
  { city: 'Faisalabad', area: 'Peoples Colony' },
  { city: 'Multan', area: 'DHA Multan' },
  { city: 'Peshawar', area: 'Hayatabad' },
  { city: 'Rawalpindi', area: 'Chaklala Scheme 3' },
  { city: 'Karachi', area: 'North Nazimabad' },
];

const CAR_SEEDS: Array<{
  make: string;
  model: string;
  sub: string;
  year: string;
  price: number;
  km: string;
  fuel: string;
  trans: string;
  reg: string;
  asm: string;
  color: string;
  img: string;
  note: string;
}> = [
  { make: 'Honda', model: 'Civic Oriel 1.8', sub: 'Sedan', year: '2021', price: 6850000, km: '38,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Lahore', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.civic, note: 'First owner, total genuine paint, showroom maintained with complete service history.' },
  { make: 'Suzuki', model: 'Alto VXL AGS', sub: 'Hatchback', year: '2023', price: 2850000, km: '14,500 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Karachi', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.compactCar, note: 'Bumper to bumper genuine, chilly AC, family driven in DHA Karachi.' },
  { make: 'Suzuki', model: 'Mehran VXR Euro II', sub: 'Hatchback', year: '2018', price: 1380000, km: '64,000 km', fuel: 'Petrol', trans: 'Manual', reg: 'Islamabad', asm: 'Local', color: 'White', img: HD_PRODUCT_IMAGES.compactCar, note: 'Mint condition family car, clean interior, smooth engine and chilled AC.' },
  { make: 'Toyota', model: 'Corolla Altis Grande 1.8', sub: 'Sedan', year: '2020', price: 5950000, km: '47,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Islamabad', asm: 'Local', color: 'White', img: HD_PRODUCT_IMAGES.civic, note: 'Sunroof, leather interior, new Dunlop tyres, smart card and complete return file.' },
  { make: 'Suzuki', model: 'Wagon R VXL', sub: 'Hatchback', year: '2021', price: 2650000, km: '32,000 km', fuel: 'Petrol', trans: 'Manual', reg: 'Lahore', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.compactCar, note: 'Excellent fuel average 16+ km/l in city, original seat covers and alloy rims.' },
  { make: 'Honda', model: 'City Aspire 1.5', sub: 'Sedan', year: '2022', price: 4780000, km: '26,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Karachi', asm: 'Local', color: 'Black', img: HD_PRODUCT_IMAGES.civic, note: 'Push start, navigation screen, back camera, original smart card available.' },
  { make: 'Suzuki', model: 'Cultus VXL', sub: 'Hatchback', year: '2020', price: 3120000, km: '41,000 km', fuel: 'Petrol', trans: 'Manual', reg: 'Karachi', asm: 'Local', color: 'Grey', img: HD_PRODUCT_IMAGES.compactCar, note: 'Zero touchups, brand new battery and Yokohama tyres installed recently.' },
  { make: 'Suzuki', model: 'Swift GLX CVT', sub: 'Hatchback', year: '2023', price: 4390000, km: '16,200 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Lahore', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.compactCar, note: 'Top of the line GLX CVT variant with cruise control and 6 airbags.' },
  { make: 'Toyota', model: 'Yaris ATIV X 1.5', sub: 'Sedan', year: '2022', price: 4650000, km: '29,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Islamabad', asm: 'Local', color: 'White', img: HD_PRODUCT_IMAGES.civic, note: 'Authorized Toyota dealership maintained, scratchless exterior.' },
  { make: 'Toyota', model: 'Vitz F 1.0', sub: 'Imported Cars', year: '2019', price: 3450000, km: '52,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Karachi', asm: 'Imported', color: 'Silver', img: HD_PRODUCT_IMAGES.compactCar, note: '4-grade auction sheet verified, neat interior, multimedia steering.' },
  { make: 'Kia', model: 'Sportage AWD', sub: 'SUV & Crossover', year: '2021', price: 7650000, km: '39,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Islamabad', asm: 'Local', color: 'Black', img: HD_PRODUCT_IMAGES.civic, note: 'Panoramic sunroof, all wheel drive, Kia Motors maintained with logbook.' },
  { make: 'Toyota', model: 'Aqua G Hybrid', sub: 'Hybrid Cars', year: '2018', price: 3980000, km: '68,000 km', fuel: 'Hybrid', trans: 'Automatic', reg: 'Lahore', asm: 'Imported', color: 'Blue', img: HD_PRODUCT_IMAGES.compactCar, note: 'ABS and hybrid battery 100% healthy, 24+ km/l fuel economy.' },
  { make: 'Honda', model: 'Civic Rebirth VTi Prosmatec', sub: 'Sedan', year: '2015', price: 3590000, km: '88,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Karachi', asm: 'Local', color: 'White', img: HD_PRODUCT_IMAGES.civic, note: 'Clean family sedan, sunroof working smoothly, token tax paid up to date.' },
  { make: 'Suzuki', model: 'Alto VXR', sub: 'Hatchback', year: '2022', price: 2490000, km: '24,000 km', fuel: 'Petrol', trans: 'Manual', reg: 'Rawalpindi', asm: 'Local', color: 'White', img: HD_PRODUCT_IMAGES.compactCar, note: 'Single hand driven, genuine mileage, no mechanical work required.' },
  { make: 'Hyundai', model: 'Tucson GLS Sport', sub: 'SUV & Crossover', year: '2022', price: 7850000, km: '27,500 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Lahore', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.civic, note: 'Panoramic glass roof, cruise control, dual-zone climate control.' },
  { make: 'Daihatsu', model: 'Mira X SA III', sub: 'Imported Cars', year: '2020', price: 2990000, km: '44,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Karachi', asm: 'Imported', color: 'Silver', img: HD_PRODUCT_IMAGES.compactCar, note: 'Radar braking, eco idle, 360 parking sensors, freshly registered.' },
  { make: 'Toyota', model: 'Corolla GLi 1.3', sub: 'Sedan', year: '2019', price: 3890000, km: '61,000 km', fuel: 'Petrol', trans: 'Manual', reg: 'Islamabad', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.civic, note: 'Original paint except one fender, chilled AC and soundless suspension.' },
  { make: 'Suzuki', model: 'Cultus AGS', sub: 'Hatchback', year: '2021', price: 3340000, km: '33,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Lahore', asm: 'Local', color: 'White', img: HD_PRODUCT_IMAGES.compactCar, note: 'Smooth AGS transmission, biometric transfer available on spot.' },
  { make: 'Honda', model: 'BR-V i-VTEC S', sub: 'SUV & Crossover', year: '2020', price: 4290000, km: '54,000 km', fuel: 'Petrol', trans: 'Automatic', reg: 'Karachi', asm: 'Local', color: 'Grey', img: HD_PRODUCT_IMAGES.civic, note: '7-seater spacious family SUV with rear AC vents and alloy wheels.' },
  { make: 'Suzuki', model: 'Mehran VX', sub: 'Hatchback', year: '2017', price: 1180000, km: '79,000 km', fuel: 'Petrol', trans: 'Manual', reg: 'Faisalabad', asm: 'Local', color: 'Silver', img: HD_PRODUCT_IMAGES.compactCar, note: 'Well maintained daily commuter with fresh tyres and clean upholstery.' },
];

const BIKE_SEEDS: Array<{
  make: string;
  model: string;
  sub: string;
  year: string;
  price: number;
  cc: string;
  km: string;
  ign: string;
  cond: AdCondition;
  note: string;
}> = [
  { make: 'Honda', model: 'CG 125', sub: '70cc & 125cc Bikes', year: '2024', price: 215000, cc: '125cc', km: '4,200 km', ign: 'Kick Start', cond: 'Used', note: 'Red color, Atlas Honda tuned, genuine tanki tappay and sealed engine.' },
  { make: 'Honda', model: 'CD 70', sub: '70cc & 125cc Bikes', year: '2023', price: 138000, cc: '70cc', km: '8,500 km', ign: 'Kick Start', cond: 'Used', note: 'Fuel economical daily bike, first owner smart card available.' },
  { make: 'Yamaha', model: 'YBR 125G', sub: '70cc & 125cc Bikes', year: '2023', price: 425000, cc: '125cc', km: '9,100 km', ign: 'Self Start', cond: 'Used', note: 'Matte grey edition, disc brake, LED headlight, smooth touring ride.' },
  { make: 'Honda', model: 'CB 150F', sub: '150cc & Touring', year: '2023', price: 455000, cc: '150cc', km: '7,400 km', ign: 'Self Start', cond: 'Used', note: 'Self start, alloy rims, genuine paint, maintained with Liqui Moly oil.' },
  { make: 'Suzuki', model: 'GD 110S', sub: '70cc & 125cc Bikes', year: '2022', price: 295000, cc: '110cc', km: '12,000 km', ign: 'Self Start', cond: 'Used', note: 'Soft suspension, smooth gear shifting, zero rust.' },
  { make: 'Suzuki', model: 'GS 150', sub: '150cc & Touring', year: '2023', price: 345000, cc: '150cc', km: '10,500 km', ign: 'Self Start', cond: 'Used', note: 'Powerful 150cc engine, comfortable seat, original number plates.' },
  { make: 'Yamaha', model: 'YB 125Z DX', sub: '70cc & 125cc Bikes', year: '2024', price: 395000, cc: '125cc', km: '3,200 km', ign: 'Self Start', cond: 'Used', note: 'Metallic black, front disc brake, showroom condition.' },
  { make: 'Honda', model: 'CG 125 Self (Gold Edition)', sub: '70cc & 125cc Bikes', year: '2025', price: 282000, cc: '125cc', km: '10 km', ign: 'Self Start', cond: 'New', note: 'Zero meter brand new 5-speed Gold Edition with official warranty.' },
  { make: 'Honda', model: 'Pridor 100cc', sub: '70cc & 125cc Bikes', year: '2022', price: 175000, cc: '100cc', km: '14,000 km', ign: 'Kick Start', cond: 'Used', note: 'Extra smooth ride, great suspension for city commute.' },
  { make: 'United', model: 'US 70', sub: '70cc & 125cc Bikes', year: '2023', price: 96000, cc: '70cc', km: '9,800 km', ign: 'Kick Start', cond: 'Used', note: 'Clean condition, complete registration book and token.' },
  { make: 'Road Prince', model: 'RP 70 Passion', sub: '70cc & 125cc Bikes', year: '2024', price: 108000, cc: '70cc', km: '2,100 km', ign: 'Kick Start', cond: 'Used', note: 'Almost brand new, zero mechanical fault, excellent mileage.' },
  { make: 'Yadea', model: 'T5 Electric Scooter', sub: 'Electric Bikes & Scooters', year: '2025', price: 245000, cc: 'Electric', km: '0 km', ign: 'Electric', cond: 'New', note: 'Graphene battery, 85 km range per charge, zero petrol cost.' },
  { make: 'Suzuki', model: 'GR 150', sub: '150cc & Touring', year: '2023', price: 470000, cc: '150cc', km: '6,300 km', ign: 'Self Start', cond: 'Used', note: 'Premium cruiser look, alloy wheels, original silencer.' },
  { make: 'Honda', model: 'CD 70 Dream', sub: '70cc & 125cc Bikes', year: '2024', price: 158000, cc: '70cc', km: '4,500 km', ign: 'Kick Start', cond: 'Used', note: 'Sporty visor style, single owner, laminated tank.' },
];

const MOBILE_SEEDS: Array<{
  make: string;
  model: string;
  sub: string;
  storage: string;
  ram: string;
  pta: string;
  price: number;
  cond: AdCondition;
  img: string;
  note: string;
}> = [
  { make: 'Apple (iPhone)', model: 'iPhone 15 Pro Max', sub: 'PTA Approved Phones', storage: '256 GB', ram: '8 GB', pta: 'PTA Approved', price: 445000, cond: 'Used', img: HD_PRODUCT_IMAGES.iphone, note: 'Natural Titanium, 98% battery health, original box and cable included.' },
  { make: 'Samsung', model: 'Galaxy S24 Ultra', sub: 'PTA Approved Phones', storage: '256 GB', ram: '12 GB', pta: 'PTA Approved', price: 355000, cond: 'Used', img: HD_PRODUCT_IMAGES.android, note: 'Titanium Grey, official Samsung Pakistan warranty, S-Pen & box.' },
  { make: 'Google', model: 'Pixel 8 Pro', sub: 'Smartphones', storage: '128 GB', ram: '12 GB', pta: 'PTA Approved', price: 185000, cond: 'Used', img: HD_PRODUCT_IMAGES.android, note: 'Obsidian Black, clean 10/10 body, box and original accessories.' },
  { make: 'Apple (iPhone)', model: 'iPhone 14 Pro', sub: 'PTA Approved Phones', storage: '256 GB', ram: '6 GB', pta: 'PTA Approved', price: 295000, cond: 'Used', img: HD_PRODUCT_IMAGES.iphone, note: 'Deep Purple, Face ID & True Tone working, factory unlocked.' },
  { make: 'Xiaomi', model: 'Redmi Note 13 Pro', sub: 'Smartphones', storage: '256 GB', ram: '8 GB', pta: 'PTA Approved', price: 72000, cond: 'New', img: HD_PRODUCT_IMAGES.android, note: 'Pin-packed box, 200MP OIS camera, 67W turbo charger included.' },
  { make: 'Infinix', model: 'Note 40 Pro', sub: 'Smartphones', storage: '256 GB', ram: '8 GB', pta: 'PTA Approved', price: 64500, cond: 'New', img: HD_PRODUCT_IMAGES.android, note: 'Curved AMOLED 120Hz display with wireless MagCharge kit.' },
  { make: 'Samsung', model: 'Galaxy A55 5G', sub: 'PTA Approved Phones', storage: '256 GB', ram: '8 GB', pta: 'PTA Approved', price: 118000, cond: 'New', img: HD_PRODUCT_IMAGES.android, note: 'Official local warranty, water resistant IP67 metal frame.' },
  { make: 'Apple (iPhone)', model: 'iPhone 13', sub: 'PTA Approved Phones', storage: '128 GB', ram: '4 GB', pta: 'PTA Approved', price: 172000, cond: 'Used', img: HD_PRODUCT_IMAGES.iphone, note: 'Midnight color, 90% battery health, non-opened water-pack set.' },
  { make: 'OnePlus', model: 'OnePlus 12 5G', sub: 'Smartphones', storage: '256 GB', ram: '12 GB', pta: 'Non-PTA', price: 165000, cond: 'Used', img: HD_PRODUCT_IMAGES.android, note: 'Snapdragon 8 Gen 3, Hasselblad camera, 100W SuperVOOC charger.' },
  { make: 'Tecno', model: 'Camon 30 Pro', sub: 'Smartphones', storage: '512 GB', ram: '12 GB', pta: 'PTA Approved', price: 89000, cond: 'New', img: HD_PRODUCT_IMAGES.android, note: 'Sealed box official PTA approved with 1 year Carlcare warranty.' },
  { make: 'Apple (iPhone)', model: 'iPhone 15', sub: 'Smartphones', storage: '128 GB', ram: '6 GB', pta: 'Non-PTA (JV)', price: 154000, cond: 'Used', img: HD_PRODUCT_IMAGES.iphone, note: '100% battery health, USB-C port, scratchless condition with box.' },
  { make: 'Samsung', model: 'Galaxy S23 Ultra', sub: 'PTA Approved Phones', storage: '256 GB', ram: '12 GB', pta: 'PTA Approved', price: 245000, cond: 'Used', img: HD_PRODUCT_IMAGES.android, note: 'Phantom Black, 100x zoom camera, neat bezel and original box.' },
  { make: 'Vivo', model: 'Vivo V30 5G', sub: 'Smartphones', storage: '256 GB', ram: '12 GB', pta: 'PTA Approved', price: 114000, cond: 'New', img: HD_PRODUCT_IMAGES.android, note: 'Aura Light portrait camera, ultra slim glass design.' },
  { make: 'Apple (iPhone)', model: 'iPad Air M2 11-inch', sub: 'Tablets', storage: '128 GB', ram: '8 GB', pta: 'PTA Approved', price: 179000, cond: 'New', img: HD_PRODUCT_IMAGES.iphone, note: 'Ideal for students and designers, sealed pack Apple warranty.' },
  { make: 'Oppo', model: 'Reno 11 5G', sub: 'Smartphones', storage: '256 GB', ram: '12 GB', pta: 'PTA Approved', price: 109000, cond: 'Used', img: HD_PRODUCT_IMAGES.android, note: 'Barely used 2 months, complete box and 67W fast adapter.' },
  { make: 'Apple (iPhone)', model: 'iPhone 12 Pro Max', sub: 'PTA Approved Phones', storage: '256 GB', ram: '6 GB', pta: 'PTA Approved', price: 192000, cond: 'Used', img: HD_PRODUCT_IMAGES.iphone, note: 'Pacific Blue, official PTA approved, 88% battery health.' },
];

const ELECTRONICS_SEEDS: Array<{
  title: string;
  sub: string;
  price: number;
  cond: AdCondition;
  desc: string;
}> = [
  { title: 'Apple MacBook Pro M3 14-inch 16GB/512GB Space Black', sub: 'Laptops & Computers', price: 485000, cond: 'Used', desc: 'Cycle count only 14, Liquid Retina XDR display, original MagSafe 3 charger and box.' },
  { title: 'Dell XPS 15 OLED Core i7 13th Gen 32GB RAM RTX 4060', sub: 'Laptops & Computers', price: 375000, cond: 'Used', desc: '3.5K touch OLED screen, 1TB NVMe SSD, ideal for video editing and engineering.' },
  { title: 'HP EliteBook 840 G9 Core i7 12th Gen 16GB 512GB SSD', sub: 'Laptops & Computers', price: 158000, cond: 'Used', desc: 'Sleek aluminum business ultrabook, backlit keyboard, 8+ hours battery backup.' },
  { title: 'Sony Bravia 55-inch 4K Google Smart LED TV', sub: 'TV & Audio', price: 195000, cond: 'New', desc: '4K HDR processor, Dolby Vision & Atmos, official Sony Pakistan warranty card.' },
  { title: 'TCL 65-inch QLED 4K Gaming TV 120Hz', sub: 'TV & Audio', price: 229000, cond: 'New', desc: 'HDMI 2.1, VRR gaming mode, hands-free Google Voice remote.' },
  { title: 'PlayStation 5 Slim Disc Edition 1TB + 2 Controllers', sub: 'TV & Audio', price: 168000, cond: 'Used', desc: 'Mint condition PS5 Slim with two DualSense wireless controllers and 3 games.' },
  { title: 'Canon EOS R6 Mirrorless Camera + 24-105mm Lens', sub: 'TV & Audio', price: 540000, cond: 'Used', desc: 'Low shutter count, dual card slots, 4K 60fps video, original battery and bag.' },
  { title: 'Lenovo ThinkPad X1 Carbon Gen 11 Core i7 16GB', sub: 'Laptops & Computers', price: 245000, cond: 'Used', desc: 'Featherlight carbon fiber chassis, matte anti-glare FHD+ display.' },
  { title: 'Custom RTX 4070 Gaming PC Ryzen 7 7700X 32GB DDR5', sub: 'Laptops & Computers', price: 345000, cond: 'New', desc: 'Brand new assembled gaming & rendering rig with 240mm liquid cooler.' },
  { title: 'Apple iMac 24-inch M1 8GB/256GB Silver with Magic Keyboard', sub: 'Laptops & Computers', price: 295000, cond: 'Used', desc: '4.5K Retina display, Touch ID keyboard & Magic Mouse included.' },
  { title: 'JBL PartyBox 310 Portable Bluetooth Party Speaker', sub: 'TV & Audio', price: 128000, cond: 'New', desc: '240W deep bass sound, dynamic LED light show, telescopic handle and wheels.' },
  { title: 'ASUS ROG Zephyrus G16 OLED RTX 4070 Gaming Laptop', sub: 'Laptops & Computers', price: 525000, cond: 'New', desc: '240Hz OLED Nebula display, 1TB PCIe 4.0 SSD, international warranty.' },
];

const HOME_APPLIANCE_SEEDS: Array<{
  title: string;
  sub: string;
  price: number;
  cond: AdCondition;
  desc: string;
}> = [
  { title: 'Haier 19 Cu.Ft Double Door Digital Inverter Refrigerator', sub: 'Refrigerators', price: 148000, cond: 'New', desc: 'Twin inverter technology saves up to 50% electricity, 10-year compressor warranty.' },
  { title: 'Gree 1.5 Ton Fairy DC Inverter Split AC (Heat & Cool)', sub: 'AC & Coolers', price: 172000, cond: 'New', desc: 'Wi-Fi enabled, low voltage startup 150V, fast cooling even at 52C.' },
  { title: 'Dawlance Enercon 1.5 Ton Inverter AC — Almost New', sub: 'AC & Coolers', price: 124000, cond: 'Used', desc: 'Used only one summer season, 100% copper kit and original remote included.' },
  { title: 'LG 9KG Front Load Automatic Washing Machine AI DD', sub: 'Kitchen Appliances', price: 165000, cond: 'New', desc: 'Steam wash, silent direct drive motor, stainless steel drum.' },
  { title: 'Inverex Nitrox 6KW Hybrid Solar Inverter IP65', sub: 'Solar & UPS', price: 275000, cond: 'New', desc: 'Dual MPPT solar tracker, supports net metering and lithium batteries.' },
  { title: 'PEL Glass Door Inverter Refrigerator 16 Cubic Feet', sub: 'Refrigerators', price: 112000, cond: 'Used', desc: 'Neat scratchless condition, fast ice freezing, low power draw.' },
  { title: 'Kenwood eSmart 1.5 Ton DC Inverter Split AC', sub: 'AC & Coolers', price: 145000, cond: 'New', desc: '75% energy saving, 4-way air swing, official warranty card.' },
  { title: 'Dawlance 42L Convection Microwave & Air Fryer Oven', sub: 'Kitchen Appliances', price: 46000, cond: 'New', desc: 'Digital touch panel, built-in grill and air-fry menus, sealed box.' },
  { title: 'Longi Hi-MO 6 585W Bifacial Solar Panels (Set of 4)', sub: 'Solar & UPS', price: 118000, cond: 'New', desc: 'A-grade Tier 1 N-type monocrystalline panels with verification QR.' },
  { title: 'Haier 8KG Top Load Fully Automatic Washer', sub: 'Kitchen Appliances', price: 78000, cond: 'Used', desc: 'Pillow drum, clean exterior, works smoothly on UPS/generator too.' },
];

const PROPERTY_SEEDS: Array<{
  title: string;
  catId: 'property-sale' | 'property-rent';
  catName: string;
  sub: string;
  price: number;
  cond: AdCondition;
  city: string;
  area: string;
  desc: string;
}> = [
  { title: '10 Marla Brand New Designer House — DHA Phase 6 Lahore', catId: 'property-sale', catName: 'Property for Sale', sub: 'Houses & Villas', price: 54000000, cond: 'New', city: 'Lahore', area: 'DHA Defence', desc: '5 spacious bedrooms with attached Grohe baths, double kitchen, servant quarter, and 2-car porch near Raya.' },
  { title: '500 Sq Yards Luxury Bungalow — DHA Phase 8 Karachi', catId: 'property-sale', catName: 'Property for Sale', sub: 'Houses & Villas', price: 145000000, cond: 'New', city: 'Karachi', area: 'DHA Defence', desc: '5 bedrooms, swimming pool deck, Italian marble flooring, full basement, prime 60ft street.' },
  { title: '1 Kanal Modern Architect House — Sector F-7 Islamabad', catId: 'property-sale', catName: 'Property for Sale', sub: 'Houses & Villas', price: 185000000, cond: 'Used', city: 'Islamabad', area: 'F-7', desc: 'Margalla Hills view, lush lawn, solid teak woodwork, peaceful cul-de-sac location.' },
  { title: '3-Bedroom Sea-Facing Apartment — Clifton Block 2 Karachi', catId: 'property-sale', catName: 'Property for Sale', sub: 'Apartments & Flats', price: 42000000, cond: 'New', city: 'Karachi', area: 'Clifton', desc: '2,400 sq ft luxury flat with standby generator, 2 reserved basement parkings, 24/7 CCTV security.' },
  { title: '10 Marla Residential Plot — Bahria Town Phase 8 Rawalpindi', catId: 'property-sale', catName: 'Property for Sale', sub: 'Residential Plots', price: 14500000, cond: 'New', city: 'Rawalpindi', area: 'Bahria Town Rawalpindi', desc: 'Solid land, possession ready, near grand mosque and commercial boulevard.' },
  { title: '2-Bedroom Furnished Apartment for Rent — Gulberg III Lahore', catId: 'property-rent', catName: 'Property for Rent', sub: 'Apartments', price: 135000, cond: 'Used', city: 'Lahore', area: 'Gulberg', desc: 'Fully furnished modern flat with inverter ACs, kitchen appliances, elevator, and rooftop gym.' },
  { title: '1 Kanal Upper Portion for Rent — Sector F-10 Islamabad', catId: 'property-rent', catName: 'Property for Rent', sub: 'Portions & Houses', price: 165000, cond: 'Used', city: 'Islamabad', area: 'F-10', desc: '3 bedrooms, separate electricity & gas meters, independent entrance, ideal for small families.' },
  { title: 'Commercial Shop for Sale — Gulshan-e-Iqbal Main Boulevard', catId: 'property-sale', catName: 'Property for Sale', sub: 'Commercial Shops', price: 22500000, cond: 'Used', city: 'Karachi', area: 'Gulshan-e-Iqbal', desc: '450 sq ft ground floor corner shop with high footfall and wide front glass.' },
  { title: '5 Marla Modern House for Rent — Johar Town Lahore', catId: 'property-rent', catName: 'Property for Rent', sub: 'Portions & Houses', price: 95000, cond: 'New', city: 'Lahore', area: 'Johar Town', desc: '3 bedrooms, tiled flooring, walking distance from Emporium Mall.' },
  { title: '1 Bed Studio Apartment — Bahria Enclave Islamabad', catId: 'property-rent', catName: 'Property for Rent', sub: 'Apartments', price: 58000, cond: 'New', city: 'Islamabad', area: 'Bahria Enclave', desc: 'Neat bright studio with balcony, dedicated parking, peaceful gated community.' },
];

const FURNITURE_SEEDS: Array<{
  title: string;
  sub: string;
  price: number;
  cond: AdCondition;
  desc: string;
}> = [
  { title: '7-Seater Modern Velvet L-Shape Corner Sofa Set', sub: 'Sofas & Chairs', price: 145000, cond: 'New', desc: 'High-density MoltyFoam cushioning, solid kikar wood frame, stain-resistant fabric.' },
  { title: 'Solid Sheesham Wood King Size Bed with 2 Side Tables', sub: 'Beds & Wardrobes', price: 128000, cond: 'New', desc: 'Chiniot handcrafted walnut matte polish, brass inlays, zero particle board.' },
  { title: '6-Seater Italian Marble Top Dining Table Set', sub: 'Dining Tables', price: 165000, cond: 'New', desc: 'Natural marble top with 6 cushioned velvet dining chairs.' },
  { title: 'Ergonomic High-Back Mesh Office Chair with Lumbar Support', sub: 'Office Furniture', price: 32500, cond: 'New', desc: 'Adjustable headrest, 3D armrests, heavy-duty hydraulic chrome base.' },
  { title: '3-Door Sliding Mirror Wardrobe — Modern Matte Oak', sub: 'Beds & Wardrobes', price: 89000, cond: 'New', desc: 'Soft-close channels, spacious hanging & drawer sections.' },
  { title: 'Turkish Woven Silk-Touch Area Carpet (8x10 Feet)', sub: 'Carpets & Curtains', price: 48000, cond: 'New', desc: 'Anti-slip backing, rich geometric emerald & gold pattern, washable.' },
  { title: 'Chiniot Carved 5-Seater Drawing Room Sofa Set', sub: 'Sofas & Chairs', price: 185000, cond: 'Used', desc: 'Pure rosewood carving, barely used in formal guest room.' },
  { title: 'Executive L-Shaped Study & Office Desk (5 Feet)', sub: 'Office Furniture', price: 44000, cond: 'New', desc: 'Built-in cable grommets and lockable pedestal drawer unit.' },
  { title: 'Solid Wood Coffee Table & TV Console Duo', sub: 'Sofas & Chairs', price: 58000, cond: 'New', desc: 'Minimalist mid-century walnut finish for modern living rooms.' },
];

const FASHION_SEEDS: Array<{
  title: string;
  sub: string;
  price: number;
  cond: AdCondition;
  desc: string;
}> = [
  { title: 'Swiss Stainless Steel Chronograph Men Watch — Blue Dial', sub: 'Watches & Jewellery', price: 38500, cond: 'New', desc: 'Sapphire crystal glass, 100m water resistance, presentation box included.' },
  { title: 'Men Premium Egyptian Cotton Stitched Kurta Shalwar', sub: 'Men Clothing', price: 8500, cond: 'New', desc: 'Breathable mercerized cotton, clean collar embroidery, sizes M/L/XL.' },
  { title: 'Women 3-Piece Embroidered Festive Chiffon & Lawn Suit', sub: 'Women Clothing', price: 12900, cond: 'New', desc: 'Unstitched luxury festive collection with organza embroidered dupatta.' },
  { title: 'Handcrafted Genuine Cowhide Leather Peshawari Chappal', sub: 'Footwear & Bags', price: 5800, cond: 'New', desc: 'Double leather sole, soft cushioned insole, traditional Charsadda craft.' },
  { title: 'Polarized UV400 Classic Tortoise Designer Sunglasses', sub: 'Watches & Jewellery', price: 6900, cond: 'New', desc: 'Lightweight acetate frame, anti-glare polarized lenses with hard case.' },
  { title: 'Structured Genuine Leather Crossbody Handbag — Tan', sub: 'Footwear & Bags', price: 11500, cond: 'New', desc: 'Gold hardware clasp, inner zip pockets, detachable shoulder strap.' },
  { title: 'Men Italian Style Tan Leather Formal Oxford Shoes', sub: 'Footwear & Bags', price: 9800, cond: 'New', desc: 'Goodyear stitched sole, rich burnished leather finish, UK sizes 7–11.' },
  { title: 'Royal Oud & Amber Eau de Parfum 100ml Luxury Gift Set', sub: 'Fragrances & Skincare', price: 7900, cond: 'New', desc: 'Long-lasting 12-hour projection, ideal for festive and New Year gifting.' },
  { title: 'Smart Fitness Watch AMOLED Always-On — Leather & Silicone Straps', sub: 'Watches & Jewellery', price: 14500, cond: 'New', desc: 'Bluetooth calling, heart rate tracking, 10-day battery backup.' },
];

export function build100DemoSeeds(): DemoSeedTemplate[] {
  const result: DemoSeedTemplate[] = [];
  let idx = 1;
  const nextId = () => `demo_${String(idx++).padStart(3, '0')}`;

  // 1. Cars (20)
  CAR_SEEDS.forEach((car, i) => {
    const loc = PAK_LOCATIONS[i % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: `${car.make} ${car.model} ${car.year} — ${car.reg} Registered`,
      description: `${car.make} ${car.model} (${car.year}) available in ${loc.area}, ${loc.city}. ${car.note} Complete documents, inspection welcome by appointment.`,
      categoryId: 'cars',
      categoryName: 'Cars',
      subcategory: car.sub,
      price: car.price,
      negotiable: true,
      condition: 'Used',
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [car.img],
      details: {
        make: car.make,
        model: car.model,
        year: car.year,
        mileage: car.km,
        fuel: car.fuel,
        transmission: car.trans,
        registeredIn: car.reg,
        assembly: car.asm,
        color: car.color,
        documents: 'Original Book & Smart Card',
      },
      featured: i < 2,
    });
  });

  // 2. Motorcycles / Bikes (14)
  BIKE_SEEDS.forEach((bike, i) => {
    const loc = PAK_LOCATIONS[(i + 3) % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: `${bike.make} ${bike.model} ${bike.year} — ${bike.cc}`,
      description: `${bike.make} ${bike.model} (${bike.year}) in ${loc.area}, ${loc.city}. ${bike.note}`,
      categoryId: 'motorcycles',
      categoryName: 'Motorcycles',
      subcategory: bike.sub,
      price: bike.price,
      negotiable: true,
      condition: bike.cond,
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [HD_PRODUCT_IMAGES.bike],
      details: {
        make: bike.make,
        model: bike.model,
        year: bike.year,
        mileage: bike.km,
        engineCc: bike.cc,
        ignition: bike.ign,
        registeredIn: loc.city,
        documents: 'Original Book & Smart Card',
      },
      featured: i === 0,
    });
  });

  // 3. Mobiles & Tablets (16)
  MOBILE_SEEDS.forEach((mob, i) => {
    const loc = PAK_LOCATIONS[(i + 5) % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: `${mob.model} ${mob.storage} (${mob.pta})`,
      description: `${mob.make} ${mob.model} with ${mob.storage} storage and ${mob.ram} RAM in ${loc.area}, ${loc.city}. ${mob.note}`,
      categoryId: 'mobiles-tablets',
      categoryName: 'Mobiles & Tablets',
      subcategory: mob.sub,
      price: mob.price,
      negotiable: mob.cond === 'Used',
      condition: mob.cond,
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [mob.img],
      details: {
        make: mob.make,
        model: mob.model,
        ptaStatus: mob.pta,
        storage: mob.storage,
        ram: mob.ram,
        boxAccessories: 'Original Box & Cable',
      },
      featured: i === 0,
    });
  });

  // 4. Electronics (12)
  ELECTRONICS_SEEDS.forEach((elec, i) => {
    const loc = PAK_LOCATIONS[(i + 7) % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: elec.title,
      description: `${elec.title} available in ${loc.area}, ${loc.city}. ${elec.desc}`,
      categoryId: 'electronics-appliances',
      categoryName: 'Electronics & Home Appliances',
      subcategory: elec.sub,
      price: elec.price,
      negotiable: elec.cond === 'Used',
      condition: elec.cond,
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [HD_PRODUCT_IMAGES.laptop],
      featured: i === 0,
    });
  });

  // 5. Home Appliances (10)
  HOME_APPLIANCE_SEEDS.forEach((app, i) => {
    const loc = PAK_LOCATIONS[(i + 9) % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: app.title,
      description: `${app.title} in ${loc.area}, ${loc.city}. ${app.desc}`,
      categoryId: 'electronics-appliances',
      categoryName: 'Electronics & Home Appliances',
      subcategory: app.sub,
      price: app.price,
      negotiable: app.cond === 'Used',
      condition: app.cond,
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [HD_PRODUCT_IMAGES.appliance],
      featured: i === 0,
    });
  });

  // 6. Property (10)
  PROPERTY_SEEDS.forEach((prop, i) => {
    result.push({
      id: nextId(),
      title: prop.title,
      description: `${prop.title}. ${prop.desc}`,
      categoryId: prop.catId,
      categoryName: prop.catName,
      subcategory: prop.sub,
      price: prop.price,
      negotiable: true,
      condition: prop.cond,
      city: prop.city,
      area: prop.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [HD_PRODUCT_IMAGES.villa],
      featured: i === 0,
    });
  });

  // 7. Furniture & Home Decor (9)
  FURNITURE_SEEDS.forEach((furn, i) => {
    const loc = PAK_LOCATIONS[(i + 11) % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: furn.title,
      description: `${furn.title} available in ${loc.area}, ${loc.city}. ${furn.desc}`,
      categoryId: 'furniture-decor',
      categoryName: 'Furniture & Home Decor',
      subcategory: furn.sub,
      price: furn.price,
      negotiable: true,
      condition: furn.cond,
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [HD_PRODUCT_IMAGES.sofa],
      featured: i === 0,
    });
  });

  // 8. Fashion & Beauty (9)
  FASHION_SEEDS.forEach((fash, i) => {
    const loc = PAK_LOCATIONS[(i + 13) % PAK_LOCATIONS.length];
    result.push({
      id: nextId(),
      title: fash.title,
      description: `${fash.title} available in ${loc.area}, ${loc.city}. ${fash.desc}`,
      categoryId: 'fashion-beauty',
      categoryName: 'Fashion & Beauty',
      subcategory: fash.sub,
      price: fash.price,
      negotiable: false,
      condition: fash.cond,
      city: loc.city,
      area: loc.area,
      sellerLabel: 'Demo Showcase Seller',
      images: [HD_PRODUCT_IMAGES.fashion],
      featured: i === 0,
    });
  });

  return result;
}
