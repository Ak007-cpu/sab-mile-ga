import {
  Bike,
  Briefcase,
  Building2,
  Car,
  Dumbbell,
  Factory,
  Home,
  Package,
  PawPrint,
  Shirt,
  Smartphone,
  Sofa,
  Truck,
  Tv,
  Wrench,
} from 'lucide-react';

export function BrandLogo({ showUrdu = false }: { showUrdu?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <svg
        width="34"
        height="34"
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="36" height="36" rx="9" fill="#047857" />
        <path
          d="M10.5 14.5C10.5 12.2909 12.2909 10.5 14.5 10.5H23.5L26.5 13.5V21.5C26.5 23.7091 24.7091 25.5 22.5 25.5H14.5C12.2909 25.5 10.5 23.7091 10.5 21.5V14.5Z"
          stroke="white"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <circle cx="21" cy="16" r="2.2" fill="#F59E0B" />
        <path d="M14 21L17.5 17.5L20.5 20.5" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight text-slate-900">
        {showUrdu ? 'سب ملے گا' : 'SAB MILE GA'}
      </span>
    </span>
  );
}

export function CategoryIcon({ name, className = 'w-5 h-5' }: { name: string; className?: string }) {
  switch (name) {
    case 'Smartphone':
      return <Smartphone className={className} />;
    case 'Tv':
      return <Tv className={className} />;
    case 'Truck':
      return <Truck className={className} />;
    case 'Car':
      return <Car className={className} />;
    case 'Bike':
      return <Bike className={className} />;
    case 'Home':
      return <Home className={className} />;
    case 'Building2':
      return <Building2 className={className} />;
    case 'Sofa':
      return <Sofa className={className} />;
    case 'Shirt':
      return <Shirt className={className} />;
    case 'Briefcase':
      return <Briefcase className={className} />;
    case 'Wrench':
      return <Wrench className={className} />;
    case 'PawPrint':
      return <PawPrint className={className} />;
    case 'Dumbbell':
      return <Dumbbell className={className} />;
    case 'Factory':
      return <Factory className={className} />;
    default:
      return <Package className={className} />;
  }
}
