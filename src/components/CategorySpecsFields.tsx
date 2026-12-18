import { Car, Bike, Smartphone, Truck } from 'lucide-react';
import {
  ASSEMBLY_TYPES,
  BIKE_ENGINE_OPTIONS,
  BIKE_IGNITION_OPTIONS,
  BIKE_MAKES_MODELS,
  CAR_COLORS,
  CAR_MAKES_MODELS,
  DOCUMENT_STATUS_OPTIONS,
  FUEL_TYPES,
  MOBILE_BOX_OPTIONS,
  MOBILE_MAKES_MODELS,
  MOBILE_PTA_OPTIONS,
  MOBILE_RAM_OPTIONS,
  MOBILE_STORAGE_OPTIONS,
  OTHER_VEHICLE_MAKES_MODELS,
  REGISTRATION_CITIES,
  TRANSMISSION_TYPES,
  getYearsList,
  resolveSpecProfile,
  type AdDetails,
} from '../data/categorySpecs';
import { useApp } from '../contexts/AppContext';

interface CategorySpecsFieldsProps {
  categoryId: string;
  subcategory: string;
  details: AdDetails;
  onChange: (next: AdDetails) => void;
}

export function sanitizeAdDetails(details: AdDetails): AdDetails | undefined {
  const clean: Record<string, string> = {};
  const maxMap: Record<keyof AdDetails, number> = {
    make: 60,
    model: 80,
    year: 20,
    mileage: 40,
    fuel: 40,
    transmission: 40,
    registeredIn: 60,
    assembly: 40,
    color: 40,
    documents: 80,
    engineCc: 30,
    ignition: 40,
    ptaStatus: 60,
    storage: 30,
    ram: 30,
    boxAccessories: 80,
    batteryHealth: 60,
  };
  (Object.keys(maxMap) as Array<keyof AdDetails>).forEach((key) => {
    const val = details[key];
    if (typeof val === 'string') {
      const trimmed = val.trim().slice(0, maxMap[key]);
      if (trimmed) clean[key] = trimmed;
    }
  });
  return Object.keys(clean).length > 0 ? (clean as AdDetails) : undefined;
}

export function CategorySpecsFields({
  categoryId,
  subcategory,
  details,
  onChange,
}: CategorySpecsFieldsProps) {
  const { lang } = useApp();
  const profile = resolveSpecProfile(categoryId, subcategory);
  if (!profile) return null;

  const setField = (key: keyof AdDetails, value: string) => {
    onChange({ ...details, [key]: value });
  };

  const makesModelsMap =
    profile === 'car'
      ? CAR_MAKES_MODELS
      : profile === 'bike'
      ? BIKE_MAKES_MODELS
      : profile === 'mobile'
      ? MOBILE_MAKES_MODELS
      : OTHER_VEHICLE_MAKES_MODELS;

  const makeList = Object.keys(makesModelsMap);
  const selectedMake = details.make || '';
  const modelOptions = selectedMake && makesModelsMap[selectedMake] ? makesModelsMap[selectedMake] : [];
  const currentModel = details.model || '';
  const isCustomModel =
    Boolean(selectedMake) &&
    (currentModel === 'Other' || (currentModel !== '' && modelOptions.length > 0 && !modelOptions.includes(currentModel)));

  const years = getYearsList(profile === 'bike' ? 1990 : 1980);

  const heading =
    profile === 'car'
      ? lang === 'ur'
        ? 'گاڑی کی تفصیلات (OLX اسٹائل · اختیاری)'
        : 'Car Specifications (Optional · Like OLX)'
      : profile === 'bike'
      ? lang === 'ur'
        ? 'موٹر سائیکل کی تفصیلات (اختیاری)'
        : 'Motorcycle Specifications (Optional)'
      : profile === 'mobile'
      ? lang === 'ur'
        ? 'موبائل کی تفصیلات (اختیاری)'
        : 'Mobile Phone Specifications (Optional)'
      : lang === 'ur'
      ? 'گاڑی کی تفصیلات (اختیاری)'
      : 'Vehicle Specifications (Optional)';

  const IconComp =
    profile === 'car' ? Car : profile === 'bike' ? Bike : profile === 'mobile' ? Smartphone : Truck;

  return (
    <div className="p-4 sm:p-5 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <IconComp className="w-4 h-4 text-emerald-700 shrink-0" />
          <h3 className={`text-xs sm:text-sm font-bold text-slate-900 ${lang === 'ur' ? 'font-urdu' : ''}`}>
            {heading}
          </h3>
        </div>
        <span className="text-[11px] text-slate-500">
          {lang === 'ur' ? 'ضروری تفصیلات منتخب کریں' : 'Select brand, model & details'}
        </span>
      </div>

      {/* Make & Model */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            {profile === 'mobile' ? 'Brand / کمپنی' : 'Make / کمپنی'}
          </label>
          <select
            value={selectedMake}
            onChange={(e) => {
              const nextMake = e.target.value;
              onChange({ ...details, make: nextMake, model: '' });
            }}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            <option value="">
              {profile === 'car'
                ? 'Select Make (Suzuki, Honda, Toyota...)'
                : profile === 'bike'
                ? 'Select Brand (Honda, Yamaha, Suzuki...)'
                : profile === 'mobile'
                ? 'Select Brand (Apple, Samsung, Infinix...)'
                : 'Select Make'}
            </option>
            {makeList.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">Model / ماڈل</label>
          {modelOptions.length > 0 ? (
            <div className="space-y-2">
              <select
                value={isCustomModel ? 'Other' : currentModel}
                onChange={(e) => {
                  const val = e.target.value;
                  setField('model', val === 'Other' ? '' : val);
                }}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
              >
                <option value="">Select Model</option>
                {modelOptions.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>
              {isCustomModel && (
                <input
                  type="text"
                  maxLength={80}
                  value={currentModel === 'Other' ? '' : currentModel}
                  onChange={(e) => setField('model', e.target.value)}
                  placeholder="Type model name..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              )}
            </div>
          ) : (
            <input
              type="text"
              maxLength={80}
              value={currentModel}
              onChange={(e) => setField('model', e.target.value)}
              placeholder={
                profile === 'car'
                  ? 'e.g. Mehran VXR, Wagon R, Civic...'
                  : profile === 'bike'
                  ? 'e.g. CD 70, CG 125, YBR 125G...'
                  : profile === 'mobile'
                  ? 'e.g. iPhone 15 Pro, Spark 30...'
                  : 'Enter model / variant'
              }
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          )}
        </div>
      </div>

      {/* Car Specifications */}
      {profile === 'car' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Model Year / سال</label>
            <select
              value={details.year || ''}
              onChange={(e) => setField('year', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Year</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">KM Driven / مائلیج</label>
            <input
              type="text"
              maxLength={40}
              value={details.mileage || ''}
              onChange={(e) => setField('mileage', e.target.value)}
              placeholder="e.g. 65,000 km"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Registered In / رجسٹریشن</label>
            <select
              value={details.registeredIn || ''}
              onChange={(e) => setField('registeredIn', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select City / Unregistered</option>
              {REGISTRATION_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type / ایندھن</label>
            <select
              value={details.fuel || ''}
              onChange={(e) => setField('fuel', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Fuel</option>
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Transmission / گیئر</label>
            <select
              value={details.transmission || ''}
              onChange={(e) => setField('transmission', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Transmission</option>
              {TRANSMISSION_TYPES.map((tr) => (
                <option key={tr} value={tr}>
                  {tr}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Assembly / اسمبلی</label>
            <select
              value={details.assembly || ''}
              onChange={(e) => setField('assembly', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Assembly</option>
              {ASSEMBLY_TYPES.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Color / رنگ</label>
            <select
              value={details.color || ''}
              onChange={(e) => setField('color', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Color</option>
              {CAR_COLORS.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Documents / کاغذات و سمارٹ کارڈ</label>
            <select
              value={details.documents || ''}
              onChange={(e) => setField('documents', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Document Status</option>
              {DOCUMENT_STATUS_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Bike Specifications */}
      {profile === 'bike' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Model Year / سال</label>
            <select
              value={details.year || ''}
              onChange={(e) => setField('year', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Year</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Engine / سی سی</label>
            <select
              value={details.engineCc || ''}
              onChange={(e) => setField('engineCc', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Engine CC</option>
              {BIKE_ENGINE_OPTIONS.map((cc) => (
                <option key={cc} value={cc}>
                  {cc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ignition / اسٹارٹ</label>
            <select
              value={details.ignition || ''}
              onChange={(e) => setField('ignition', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Start Type</option>
              {BIKE_IGNITION_OPTIONS.map((ig) => (
                <option key={ig} value={ig}>
                  {ig}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Registered In / رجسٹریشن</label>
            <select
              value={details.registeredIn || ''}
              onChange={(e) => setField('registeredIn', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select City / Open Letter</option>
              {REGISTRATION_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">KM Driven / چلی ہوئی</label>
            <input
              type="text"
              maxLength={40}
              value={details.mileage || ''}
              onChange={(e) => setField('mileage', e.target.value)}
              placeholder="e.g. 12,000 km"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Documents / کاغذات</label>
            <select
              value={details.documents || ''}
              onChange={(e) => setField('documents', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Document Status</option>
              {DOCUMENT_STATUS_OPTIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Other Commercial / Heavy Vehicles */}
      {profile === 'vehicle_other' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Year / سال</label>
            <select
              value={details.year || ''}
              onChange={(e) => setField('year', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Year</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Registered In / رجسٹریشن</label>
            <select
              value={details.registeredIn || ''}
              onChange={(e) => setField('registeredIn', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select City / Unregistered</option>
              {REGISTRATION_CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type / ایندھن</label>
            <select
              value={details.fuel || ''}
              onChange={(e) => setField('fuel', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Fuel</option>
              {FUEL_TYPES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {/* Mobile Specifications */}
      {profile === 'mobile' && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">PTA Status / پی ٹی اے</label>
            <select
              value={details.ptaStatus || ''}
              onChange={(e) => setField('ptaStatus', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select PTA Status</option>
              {MOBILE_PTA_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Storage / میموری</label>
            <select
              value={details.storage || ''}
              onChange={(e) => setField('storage', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Storage</option>
              {MOBILE_STORAGE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">RAM / ریم</label>
            <select
              value={details.ram || ''}
              onChange={(e) => setField('ram', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select RAM</option>
              {MOBILE_RAM_OPTIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Box &amp; Warranty / باکس اور وارنٹی</label>
            <select
              value={details.boxAccessories || ''}
              onChange={(e) => setField('boxAccessories', e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              <option value="">Select Box / Warranty</option>
              {MOBILE_BOX_OPTIONS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Battery / Condition</label>
            <input
              type="text"
              maxLength={60}
              value={details.batteryHealth || ''}
              onChange={(e) => setField('batteryHealth', e.target.value)}
              placeholder="e.g. 92% / 10/10"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
        </div>
      )}
    </div>
  );
}
