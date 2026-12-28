export type DeliveryCarrier = "g4s" | "fargo";
export type AvailableCarrier = "g4s" | "fargo" | "both";
export type TransitWindow = "Same-Day / Next-Day" | "1–2 Days" | "2–3 Days";

export type DeliveryHub = {
  county: string;
  pickupTown: string;
  availableCarrier: AvailableCarrier;
  transitWindow: TransitWindow;
};

export const deliveryHubs: DeliveryHub[] = [
  { county: "Baringo", pickupTown: "Kabarnet", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Bomet", pickupTown: "Bomet", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Bungoma", pickupTown: "Bungoma", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Busia", pickupTown: "Busia", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Elgeyo-Marakwet", pickupTown: "Iten", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Embu", pickupTown: "Embu", availableCarrier: "both", transitWindow: "1–2 Days" },
  { county: "Garissa", pickupTown: "Garissa", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Homa Bay", pickupTown: "Homa Bay", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Isiolo", pickupTown: "Isiolo", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Kajiado", pickupTown: "Kajiado", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Kakamega", pickupTown: "Kakamega", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Kericho", pickupTown: "Kericho", availableCarrier: "both", transitWindow: "1–2 Days" },
  { county: "Kiambu", pickupTown: "Kiambu", availableCarrier: "g4s", transitWindow: "Same-Day / Next-Day" },
  { county: "Kilifi", pickupTown: "Kilifi", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Kirinyaga", pickupTown: "Kerugoya", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Kisii", pickupTown: "Kisii", availableCarrier: "both", transitWindow: "1–2 Days" },
  { county: "Kisumu", pickupTown: "Kisumu", availableCarrier: "both", transitWindow: "Same-Day / Next-Day" },
  { county: "Kitui", pickupTown: "Kitui", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Kwale", pickupTown: "Kwale", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Laikipia", pickupTown: "Nanyuki", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Lamu", pickupTown: "Lamu", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Machakos", pickupTown: "Machakos", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Makueni", pickupTown: "Wote", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Mandera", pickupTown: "Mandera", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Marsabit", pickupTown: "Marsabit", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Meru", pickupTown: "Meru", availableCarrier: "both", transitWindow: "1–2 Days" },
  { county: "Migori", pickupTown: "Migori", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Mombasa", pickupTown: "Mombasa", availableCarrier: "both", transitWindow: "Same-Day / Next-Day" },
  { county: "Murang'a", pickupTown: "Murang'a", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Nairobi", pickupTown: "Nairobi CBD / Embakasi", availableCarrier: "both", transitWindow: "Same-Day / Next-Day" },
  { county: "Nakuru", pickupTown: "Nakuru", availableCarrier: "both", transitWindow: "Same-Day / Next-Day" },
  { county: "Nandi", pickupTown: "Kapsabet", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Narok", pickupTown: "Narok", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Nyamira", pickupTown: "Nyamira", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Nyandarua", pickupTown: "Ol Kalou", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Nyeri", pickupTown: "Nyeri", availableCarrier: "both", transitWindow: "1–2 Days" },
  { county: "Samburu", pickupTown: "Maralal", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Siaya", pickupTown: "Siaya", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Taita-Taveta", pickupTown: "Voi", availableCarrier: "g4s", transitWindow: "1–2 Days" },
  { county: "Tana River", pickupTown: "Hola", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Tharaka-Nithi", pickupTown: "Chuka", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Trans Nzoia", pickupTown: "Kitale", availableCarrier: "both", transitWindow: "1–2 Days" },
  { county: "Turkana", pickupTown: "Lodwar", availableCarrier: "both", transitWindow: "2–3 Days" },
  { county: "Uasin Gishu", pickupTown: "Eldoret", availableCarrier: "both", transitWindow: "Same-Day / Next-Day" },
  { county: "Vihiga", pickupTown: "Mbale", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "Wajir", pickupTown: "Wajir", availableCarrier: "g4s", transitWindow: "2–3 Days" },
  { county: "West Pokot", pickupTown: "Kapenguria", availableCarrier: "both", transitWindow: "2–3 Days" },
];

export const countyOptions = deliveryHubs.map((hub) => hub.county);

export function carrierLabel(carrier: DeliveryCarrier) {
  return carrier === "g4s" ? "G4S" : "Fargo Courier";
}

export function carriersForHub(hub: DeliveryHub | undefined): DeliveryCarrier[] {
  if (!hub) return [];
  if (hub.availableCarrier === "both") return ["g4s", "fargo"];
  return [hub.availableCarrier];
}
