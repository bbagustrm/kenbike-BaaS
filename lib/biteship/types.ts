/** Area from the Biteship Maps API (`GET /v1/maps/areas`). */
export type BiteshipArea = {
  id: string;
  name: string;
  country_code: string;
  administrative_division_level_1_name: string;
  administrative_division_level_2_name: string;
  administrative_division_level_3_name: string;
  postal_code: number;
};

/** Area normalized for the address form. */
export type Area = {
  id: string;
  /** e.g. "Kebayoran Baru, Jakarta Selatan, DKI Jakarta. 12110" */
  label: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
};

/** Item for rate checks (Biteship units: grams and cm, value in IDR). */
export type RateItem = {
  name: string;
  value: number;
  quantity: number;
  weight: number;
  length: number;
  width: number;
  height: number;
};

/** One entry of the Rates API `pricing` (only the fields we use). */
export type BiteshipPricing = {
  courier_name: string;
  courier_code: string;
  courier_service_name: string;
  courier_service_code: string;
  description?: string;
  duration: string;
  shipment_duration_range?: string;
  shipment_duration_unit?: string;
  price: number;
};

/** Shipping option shown to the buyer. */
export type ShippingRate = {
  courierCode: string;
  courierName: string;
  serviceCode: string;
  serviceName: string;
  description: string;
  duration: ShippingDuration;
  price: number;
};

/** Delivery estimate as a range, or Biteship's own text when it gives none. */
export type ShippingDuration =
  { from: number; to: number; unit: "day" | "hour" } | { text: string };
