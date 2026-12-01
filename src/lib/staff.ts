/**
 * ABC Co's staff, for the demo. Each person signs in to the staff portal with the shared demo passcode; production
 * uses SSO and takes the department from the identity provider. Names match the Citizen Development console's personas
 * so "Priya in Pricing Ops" is the same person in both apps. All names are fictional.
 */
export const DEPARTMENTS = {
  pricing: "Pricing Ops",
  support: "Customer Support",
  operations: "Operations",
  wholesale: "Wholesale Sales",
  product: "Product",
  engineering: "Engineering",
  quality: "Quality",
} as const;
export type Department = keyof typeof DEPARTMENTS;

export type Staff = { id: string; name: string; department: Department; title: string };

export const STAFF: readonly Staff[] = [
  { id: "priya", name: "Priya Shah", department: "pricing", title: "Pricing analyst" },
  { id: "maya", name: "Maya Lopez", department: "support", title: "Support lead" },
  { id: "leo", name: "Leo Martins", department: "operations", title: "Grading supervisor" },
  { id: "ivy", name: "Ivy Chen", department: "wholesale", title: "Wholesale account manager" },
  { id: "sam", name: "Sam Rivera", department: "product", title: "Product owner" },
  { id: "alex", name: "Alex Chen", department: "engineering", title: "Tech lead" },
  { id: "dana", name: "Dana Okafor", department: "engineering", title: "Developer" },
  { id: "taylor", name: "Taylor Brooks", department: "quality", title: "QA tester" },
] as const;

export const DEFAULT_STAFF_ID = "priya";

export function staffById(id: string | undefined | null): Staff | undefined {
  return STAFF.find((s) => s.id === id);
}
