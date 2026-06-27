// API abstractions for Supabase and AsyncStorage sync
export const LPDMS_SERVICES = [
  { id: "wash-fold", name: "Wash & Fold", pricePerKg: 35, duration: "24-48 Hours", description: "Standard wash, dry, and fold service." },
  { id: "wash-dry", name: "Wash & Dry", pricePerKg: 50, duration: "24-48 Hours", description: "Washed and dried, returned loose in bag." },
  { id: "dry-clean", name: "Dry Cleaning", pricePerKg: 150, duration: "72 Hours", description: "Premium dry cleaning for delicate garments." },
  { id: "ironing", name: "Ironing", pricePerKg: 30, duration: "24 Hours", description: "Professional ironing and steam pressing." }
];

export const AVAILABLE_SLOTS = [
  "09:00 AM - 11:00 AM",
  "11:00 AM - 01:00 PM",
  "01:00 PM - 03:00 PM",
  "03:00 PM - 05:00 PM",
  "05:00 PM - 07:00 PM"
];

export function getRecommendedSlot(): string {
  // Automatically suggest next morning slot
  return AVAILABLE_SLOTS[0];
}
