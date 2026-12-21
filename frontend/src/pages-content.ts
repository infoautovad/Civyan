import gisEngineer from '../../backend/content/gis-engineer.json' with { type: 'json' }

// Explicit public allowlist. Do not populate this from SQLite or private attachments.
export const pagesContent = [{ id: 1, ...gisEngineer }] as const
