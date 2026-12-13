export const RESPONSE_POLICIES = [
  "UNLIMITED",
  "ONE_PER_BROWSER",
  "ONE_PER_IP",
] as const;

export type FormResponsePolicy = (typeof RESPONSE_POLICIES)[number];
