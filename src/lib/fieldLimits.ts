/**
 * Longest value each lead field accepts. Name, phone, email and message match LeadDesk's
 * API limits (its server/input.ts and server/v1.ts), so a lead taken here fits there.
 */
export const MAX_LENGTH = {
  name: 120,
  phone: 30,
  email: 200,
  website: 200,
  shortText: 120,
  message: 2000,
  note: 1000,
} as const;
