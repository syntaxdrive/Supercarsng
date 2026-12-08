import type {
  AvailabilityStatus,
  PriceType,
  VehicleCondition,
  VerificationType,
} from '../types/supercars';

export const NIGERIAN_STATES: readonly string[] = [
  'Lagos',
  'FCT Abuja',
  'Rivers',
  'Ogun',
  'Oyo',
  'Enugu',
  'Anambra',
  'Delta',
  'Edo',
  'Imo',
  'Abia',
  'Akwa Ibom',
  'Cross River',
  'Kano',
  'Kaduna',
  'Kwara',
  'Osun',
  'Ondo',
  'Ekiti',
  'Bayelsa',
  'Plateau',
  'Benue',
  'Kogi',
  'Nasarawa',
  'Niger',
  'Ebonyi',
  'Adamawa',
  'Bauchi',
  'Borno',
  'Gombe',
  'Jigawa',
  'Katsina',
  'Kebbi',
  'Sokoto',
  'Taraba',
  'Yobe',
  'Zamfara',
];

export function formatAskingPrice(
  price?: number,
  currency: 'NGN' | 'USD' = 'NGN',
  priceType: PriceType = 'fixed'
): string {
  const numericPrice = typeof price === 'number' && Number.isFinite(price) ? price : 0;
  if (priceType === 'price_on_request' || numericPrice <= 0) {
    return 'Price on Request';
  }
  const formatted =
    currency === 'NGN'
      ? `₦${Math.round(numericPrice).toLocaleString('en-NG')}`
      : `$${Math.round(numericPrice).toLocaleString('en-US')}`;
  return priceType === 'negotiable' ? `${formatted} (Negotiable)` : formatted;
}

export function formatCompactNgn(price?: number): string {
  const numericPrice = typeof price === 'number' && Number.isFinite(price) ? price : 0;
  if (numericPrice <= 0) return 'On Request';
  if (numericPrice >= 1_000_000_000) {
    return `₦${(numericPrice / 1_000_000_000).toFixed(2)}B`;
  }
  if (numericPrice >= 1_000_000) {
    return `₦${Math.round(numericPrice / 1_000_000)}M`;
  }
  return `₦${numericPrice.toLocaleString('en-NG')}`;
}

export function formatConditionLabel(condition?: VehicleCondition): string {
  switch (condition) {
    case 'brand_new':
      return 'Brand New';
    case 'foreign_used':
      return 'Foreign Used';
    case 'nigeria_used':
      return 'Nigerian Used';
    default:
      return 'Verified Spec';
  }
}

export function formatAvailabilityLabel(status?: AvailabilityStatus): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'reserved':
      return 'Reserved';
    case 'sold':
      return 'Sold';
    case 'unavailable':
      return 'Unavailable';
    default:
      return 'Available';
  }
}

export function formatVerificationLabel(type: VerificationType): string {
  switch (type) {
    case 'seller_identity':
      return 'Seller Identity Verified';
    case 'dealer_business':
      return 'Registered Dealership Verified';
    case 'vehicle_identity':
      return 'VIN & Chassis Checked';
    case 'ownership_documentation':
      return 'Customs & Title Papers Checked';
    case 'physical_inspection':
      return 'Physical Inspection Completed';
    default:
      return 'Verification Check';
  }
}

export function formatMileage(mileageKm?: number): string {
  const numericMileage = typeof mileageKm === 'number' && Number.isFinite(mileageKm) ? mileageKm : 0;
  if (numericMileage <= 50) return 'Delivery mileage';
  return `${numericMileage.toLocaleString('en-NG')} km`;
}

export function slugify(input: string): string {
  return (input || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function buildWhatsappUrl(phone: string | undefined, message: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return null;
  const normalized = digits.startsWith('0') ? `234${digits.slice(1)}` : digits;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export function formatDateDisplay(value: unknown): string {
  if (!value) return 'November 2026';
  try {
    if (typeof value === 'string') {
      const date = new Date(value);
      if (!Number.isNaN(date.getTime())) {
        return date.toLocaleDateString('en-NG', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
      return value;
    }
    if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
      return (value as { toDate: () => Date }).toDate().toLocaleDateString('en-NG', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  } catch {
    return 'November 2026';
  }
  return 'November 2026';
}
