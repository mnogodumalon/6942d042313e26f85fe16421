// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export interface Notiz {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    titel?: string;
    notizinhalt?: string;
    datum?: string; // Format: YYYY-MM-DD oder ISO String
  };
}

export const APP_IDS = {
  NOTIZ: '6942d02dd29f044f24dfc80b',
} as const;

// Helper Types for creating new records
export type CreateNotiz = Notiz['fields'];