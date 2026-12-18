export interface AdDetails {
  make?: string;
  model?: string;
  year?: string;
  mileage?: string;
  fuel?: string;
  transmission?: string;
  registeredIn?: string;
  assembly?: string;
  color?: string;
  documents?: string;
  engineCc?: string;
  ignition?: string;
  ptaStatus?: string;
  storage?: string;
  ram?: string;
  boxAccessories?: string;
  batteryHealth?: string;
}

export type SpecProfileType = 'car' | 'bike' | 'vehicle_other' | 'mobile' | null;

export function resolveSpecProfile(categoryId: string, subcategory: string): SpecProfileType {
  const cat = (categoryId || '').toLowerCase();
  const sub = (subcategory || '').toLowerCase();

  if (cat === 'cars') return 'car';
  if (cat === 'motorcycles') return 'bike';
  if (cat === 'mobiles-tablets') return 'mobile';
  if (cat === 'vehicles') {
    if (sub.includes('car')) return 'car';
    if (sub.includes('bike') || sub.includes('motorcycle') || sub.includes('70cc') || sub.includes('125cc')) {
      return 'bike';
    }
    return 'vehicle_other';
  }
  return null;
}

export const CAR_MAKES_MODELS: Record<string, string[]> = {
  Suzuki: ['Mehran', 'Alto', 'Wagon R', 'Cultus', 'Swift', 'Bolan', 'Ravi', 'Every', 'Liana', 'Baleno', 'Ciaz', 'Jimny', 'Potohar', 'Khyber', 'Margalla', 'Other'],
  Honda: ['Civic', 'City', 'BR-V', 'HR-V', 'Accord', 'Vezel', 'Fit', 'N-Wgn', 'N-One', 'Life', 'Grace', 'CR-V', 'Other'],
  Toyota: ['Corolla (GLi / XLi / Altis / Grande)', 'Yaris', 'Vitz', 'Aqua', 'Prius', 'Fortuner', 'Hilux Revo', 'Land Cruiser', 'Prado', 'Passo', 'Belta', 'Camry', 'Rush', 'Raize', 'HiAce', 'Other'],
  Daihatsu: ['Mira', 'Move', 'Cuore', 'Hijet', 'Terios', 'Cast', 'Boon', 'Taft', 'Other'],
  KIA: ['Picanto', 'Sportage', 'Stonic', 'Sorento', 'Carnival', 'Other'],
  Hyundai: ['Tucson', 'Elantra', 'Sonata', 'Santro', 'Shehzore', 'Other'],
  Changan: ['Alsvin', 'Karvaan', 'Oshan X7', 'M9 Sherpa', 'Other'],
  MG: ['MG HS', 'MG ZS', 'MG ZS EV', 'MG 4', 'Other'],
  Proton: ['Saga', 'X70', 'Other'],
  Nissan: ['Dayz', 'Clipper', 'Note', 'Juke', 'Sunny', 'Patrol', 'Other'],
  Mitsubishi: ['Ek Wagon', 'Mirage', 'Pajero', 'Lancer', 'Outlander', 'Other'],
  FAW: ['V2', 'X-PV', 'Carrier', 'Other'],
  United: ['Bravo', 'Alpha', 'Other'],
  Prince: ['Pearl', 'K07', 'Other'],
  'Mercedes-Benz': ['C-Class', 'E-Class', 'S-Class', 'G-Class', 'Other'],
  BMW: ['3 Series', '5 Series', '7 Series', 'X1 / X3 / X5', 'Other'],
  Audi: ['A3', 'A4', 'A5', 'A6', 'e-tron', 'Other'],
  Other: ['Other'],
};

export const BIKE_MAKES_MODELS: Record<string, string[]> = {
  Honda: ['CD 70', 'CD 70 Dream', 'Pridor 100cc', 'CG 125', 'CG 125 Special Edition', 'CB 125F', 'CB 150F', 'Other'],
  Yamaha: ['YBR 125', 'YBR 125G', 'YB 125Z', 'YB 125Z DX', 'R15 / Sports', 'Other'],
  Suzuki: ['GD 110S', 'GS 150', 'GS 150 SE', 'GR 150', 'GSX 125', 'Sprinter 110', 'Other'],
  United: ['US 70', 'US 100', 'US 125', 'Loader Rickshaw', 'Other'],
  Unique: ['UD 70', 'UD 100', 'UD 125', 'Crazer 150', 'Other'],
  'Road Prince': ['RP 70', 'RP 70 Passion', 'RP 110', 'RP 125', 'Wego 150', 'Robinson 150', 'Other'],
  'Super Power': ['SP 70', 'SP 110', 'SP 125', 'Sultan 250', 'Other'],
  'Super Star': ['SS 70', 'SS 100', 'SS 125', 'Falcon 150', 'Other'],
  'Hi-Speed': ['SR 70', 'SR 125', 'Infinity 150', 'Freedom 200', 'Other'],
  Benelli: ['TNT 150i', 'TNT 25', '180S', '302S', 'Other'],
  'Yadea / Electric': ['Yadea E8S Pro', 'Yadea T5', 'Metro E8S', 'Jolta Electric 70cc', 'Electric Scooter', 'Other'],
  Other: ['Other'],
};

export const OTHER_VEHICLE_MAKES_MODELS: Record<string, string[]> = {
  Suzuki: ['Ravi', 'Bolan', 'Every', 'Carry', 'Other'],
  Toyota: ['HiAce', 'Coaster', 'Hilux', 'Other'],
  'Massey Ferguson': ['MF-240', 'MF-260', 'MF-375', 'MF-385', 'Other'],
  'New Holland / Fiat': ['480S', 'Ghazi 65HP', '640', 'Dabangg 85HP', 'Other'],
  Sazgar: ['3-Seater Auto Rickshaw', '5-Seater Loader', 'EV Rickshaw', 'Other'],
  Qingqi: ['Qingqi 100cc', 'Qingqi 150cc Loader', 'Other'],
  Hino: ['Dutro', '500 Series Truck', 'Bus', 'Other'],
  Isuzu: ['NQR / NPR Truck', 'D-Max', 'Other'],
  FAW: ['X-PV Van', 'Carrier Mini Truck', 'Other'],
  Other: ['Other'],
};

export const MOBILE_MAKES_MODELS: Record<string, string[]> = {
  'Apple (iPhone)': [
    'iPhone 16 Pro Max', 'iPhone 16 Pro', 'iPhone 16', 'iPhone 15 Pro Max', 'iPhone 15 Pro', 'iPhone 15',
    'iPhone 14 Pro Max', 'iPhone 14 Pro', 'iPhone 14', 'iPhone 13 Pro Max', 'iPhone 13 Pro', 'iPhone 13',
    'iPhone 12 Pro Max', 'iPhone 12', 'iPhone 11 Pro Max', 'iPhone 11', 'iPhone XS / XR / X', 'iPhone SE', 'iPad / iPad Pro', 'Other',
  ],
  Samsung: [
    'Galaxy S25 Ultra', 'Galaxy S24 Ultra', 'Galaxy S24 / S24+', 'Galaxy S23 Ultra', 'Galaxy S23',
    'Galaxy S22 / S21', 'Galaxy A55', 'Galaxy A54', 'Galaxy A35 / A34', 'Galaxy A25 / A15', 'Galaxy A05 / A05s',
    'Galaxy Z Fold / Flip', 'Galaxy Note 20 / 10', 'Galaxy Tab', 'Other',
  ],
  'Xiaomi / Redmi': [
    'Redmi Note 14 Pro', 'Redmi Note 13 Pro', 'Redmi Note 13', 'Redmi Note 12 / 11',
    'Redmi 14C / 13C', 'Redmi A3', 'Xiaomi 14 / 13T', 'POCO X6 / F6 / M6', 'Other',
  ],
  Infinix: ['Note 40 Pro', 'Note 40', 'Hot 50 / Hot 50 Pro', 'Hot 40 Pro / 40', 'Zero 40 / Zero 30', 'Smart 9 / Smart 8', 'GT 20 Pro', 'Other'],
  Tecno: ['Camon 30 Pro', 'Camon 30', 'Spark 30 / Spark 30C', 'Spark 20 Pro / 20', 'Spark Go 1', 'Pova 6 Pro', 'Phantom V Fold', 'Other'],
  OPPO: ['Reno 12 / 12F', 'Reno 11 / 11F', 'A3 / A3x', 'A78 / A58 / A38 / A18', 'F27 / F25 Pro', 'Find X', 'Other'],
  Vivo: ['V40 / V40e', 'V30 / V30e', 'Y100', 'Y28 / Y18 / Y17s', 'Y03', 'X100', 'Other'],
  Realme: ['Realme 13 / 12 Pro+', 'C67 / C65 / C63', 'Note 60 / Note 50', 'GT 6', 'Other'],
  'Google Pixel': ['Pixel 9 Pro / 9', 'Pixel 8 Pro / 8 / 8a', 'Pixel 7 Pro / 7 / 7a', 'Pixel 6 Pro / 6 / 6a', 'Other'],
  OnePlus: ['OnePlus 12 / 12R', 'OnePlus 11', 'OnePlus 10 Pro', 'OnePlus 9 Pro / 9', 'OnePlus Nord CE', 'Other'],
  itel: ['S24 / S23+', 'A70 / A50', 'P55 / P55+', 'Other'],
  Nokia: ['Nokia 105 / 106', 'Nokia 3310', 'Nokia C32 / G22', 'Other'],
  Other: ['Other'],
};

export const REGISTRATION_CITIES = [
  'Unregistered',
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Hyderabad',
  'Sialkot',
  'Gujranwala',
  'Bahawalpur',
  'Sindh',
  'Punjab',
  'KPK',
  'Balochistan',
  'Other',
];

export const FUEL_TYPES = ['Petrol', 'CNG', 'Petrol + CNG', 'Hybrid', 'Diesel', 'Electric (EV)'];
export const TRANSMISSION_TYPES = ['Manual', 'Automatic', 'CVT / Tiptronic'];
export const ASSEMBLY_TYPES = ['Local (Pakistani)', 'Imported (Japanese / CBU)'];
export const DOCUMENT_STATUS_OPTIONS = [
  'Original Book & Complete File',
  'Smart Card Available',
  'Biometric Verified',
  'Open Letter',
  'Duplicate Book',
  'Non-Custom Paid (NCP)',
];
export const CAR_COLORS = ['White', 'Silver', 'Black', 'Grey', 'Blue', 'Red', 'Maroon', 'Green', 'Gold', 'Beige', 'Other'];
export const BIKE_ENGINE_OPTIONS = ['50cc', '70cc', '100cc', '110cc', '125cc', '150cc', '200cc+', 'Electric'];
export const BIKE_IGNITION_OPTIONS = ['Kick Start', 'Self / Electric Start'];
export const MOBILE_PTA_OPTIONS = ['PTA Approved (Official)', 'Patch Approved', 'Non-PTA (JV / Factory Unlock)'];
export const MOBILE_STORAGE_OPTIONS = ['32 GB', '64 GB', '128 GB', '256 GB', '512 GB', '1 TB'];
export const MOBILE_RAM_OPTIONS = ['2 GB', '3 GB', '4 GB', '6 GB', '8 GB', '12 GB', '16 GB'];
export const MOBILE_BOX_OPTIONS = [
  'Complete Box & Original Charger',
  'Phone + Box Only',
  'Phone Only (Without Box)',
  'Under Official Warranty',
];

export function getYearsList(minYear = 1980): string[] {
  const current = Math.max(2026, new Date().getFullYear());
  const list: string[] = [];
  for (let y = current; y >= minYear; y--) {
    list.push(String(y));
  }
  list.push('Older');
  return list;
}

export const SPEC_LABELS: Record<keyof AdDetails, { en: string; ur: string }> = {
  make: { en: 'Make / Brand', ur: 'کمپنی / برانڈ' },
  model: { en: 'Model', ur: 'ماڈل' },
  year: { en: 'Year', ur: 'ماڈل سال' },
  mileage: { en: 'KM Driven', ur: 'چلی ہوئی (KM)' },
  fuel: { en: 'Fuel Type', ur: 'ایندھن' },
  transmission: { en: 'Transmission', ur: 'گیئر / ٹرانسمیشن' },
  registeredIn: { en: 'Registered In', ur: 'رجسٹریشن شہر' },
  assembly: { en: 'Assembly', ur: 'اسمبلی' },
  color: { en: 'Color', ur: 'رنگ' },
  documents: { en: 'Documents', ur: 'کاغذات / سمارٹ کارڈ' },
  engineCc: { en: 'Engine Capacity', ur: 'انجن پاور' },
  ignition: { en: 'Start Type', ur: 'اسٹارٹ سسٹم' },
  ptaStatus: { en: 'PTA Status', ur: 'پی ٹی اے سٹیٹس' },
  storage: { en: 'Storage (ROM)', ur: 'سٹوریج' },
  ram: { en: 'RAM', ur: 'ریم' },
  boxAccessories: { en: 'Box / Accessories', ur: 'باکس اور سامان' },
  batteryHealth: { en: 'Battery / Condition', ur: 'بیٹری / حالت' },
};

export function formatDetailsSummary(details?: AdDetails): string[] {
  if (!details) return [];
  const parts: string[] = [];
  if (details.make && details.model) parts.push(`${details.make} ${details.model}`);
  else if (details.make) parts.push(details.make);
  else if (details.model) parts.push(details.model);

  if (details.year) parts.push(details.year);
  if (details.mileage) parts.push(details.mileage);
  if (details.transmission) parts.push(details.transmission);
  if (details.ptaStatus) parts.push(details.ptaStatus);
  if (details.storage) parts.push(details.storage);
  if (details.registeredIn) parts.push(`Reg: ${details.registeredIn}`);
  return parts.slice(0, 4);
}
