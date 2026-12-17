import type { Bakery } from '../domain/types'

export const DEFAULT_CENTRE = { lat: 51.5074, lng: -0.1278 } as const

export const SPAWNS: Bakery[] = [
  { id: 's1', breadId: 'rustic-sourdough', lat: 51.5094, lng: -0.1301, partnerBakery: 'Crumb & Co.' },
  { id: 's2', breadId: 'bloomer', lat: 51.5051, lng: -0.1245, partnerBakery: 'The Daily Loaf' },
  { id: 's3', breadId: 'ficelle', lat: 51.5102, lng: -0.1229, partnerBakery: 'Maison Ficelle' },
  { id: 's4', breadId: 'cottage-loaf', lat: 51.5063, lng: -0.1331, partnerBakery: 'Hearth & Home Bakery' },
  { id: 's5', breadId: 'bap', lat: 51.5037, lng: -0.1296, partnerBakery: 'Soho Bap Shop' },
  { id: 's6', breadId: 'brioche-doree', lat: 51.5118, lng: -0.1275, partnerBakery: 'Patisserie Doré' },
  { id: 's7', breadId: 'seeded-rye', lat: 51.5029, lng: -0.1203, partnerBakery: 'Rye & Shine' },
  { id: 's8', breadId: 'cornish-split', lat: 51.5081, lng: -0.1362, partnerBakery: 'Tregenna Bakehouse' },
  { id: 's9', breadId: 'sourdough-starter-reserve', lat: 51.5008, lng: -0.1259, partnerBakery: 'The Starter Room' },
]
