export function buildSubjectLine(name: string): string {
  const safeName = name.trim() || "Recipient";
  return `URGENT: Legal Notice - Subpoena for ${safeName}`;
}
