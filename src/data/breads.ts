import type { Bread, BreadType, Move, Rarity } from '../domain/types'
import { MOVES as M } from './moves'

type MoveSet = [Move, Move, Move, Move]

const crustyMoves: MoveSet = [M.crustSlam, M.yeastRise, M.crumbShower, M.butterShield]
const baguetteMoves: MoveSet = [M.crustSlam, M.yeastRise, M.crumbShower, M.butterShield]
const longMoves: MoveSet = [M.longJab, M.crustSlam, M.yeastRise, M.butterShield]
const softMoves: MoveSet = [M.softBounce, M.crumbShower, M.proofing, M.butterShield]
const premiumMoves: MoveSet = [M.crustSlam, M.seedBarrage, M.proofing, M.goldenGlaze]

function bread(
  id: string, name: string, type: BreadType, rarity: Rarity, level: number,
  maxHp: number, weightG: number, moves: MoveSet, premium = false,
): Bread {
  return { id, name, type, rarity, level, maxHp, weightG, moves, premium }
}

export const BREADS: Bread[] = [
  bread('le-baguette', 'Le Baguette', 'Long', 'Rare', 14, 94, 250, baguetteMoves),
  bread('rustic-sourdough', 'Rustic Sourdough', 'Crusty', 'Rare', 12, 90, 800, crustyMoves),
  bread('bloomer', 'Bloomer', 'Crusty', 'Common', 9, 70, 800, crustyMoves),
  bread('ficelle', 'Ficelle', 'Long', 'Common', 7, 55, 120, longMoves),
  bread('cottage-loaf', 'Cottage Loaf', 'Soft', 'Legendary', 11, 85, 700, softMoves),
  bread('bap', 'Bap', 'Soft', 'Common', 4, 40, 90, softMoves),
  bread('cornish-split', 'Cornish Split', 'Soft', 'Common', 5, 45, 80, softMoves),
  bread('tin-loaf', 'Tin Loaf', 'Soft', 'Common', 6, 60, 800, softMoves),
  bread('sourdough-starter-reserve', 'Sourdough Starter Reserve', 'Crusty', 'Legendary', 20, 130, 900, premiumMoves, true),
  bread('brioche-doree', 'Brioche Doré', 'Soft', 'Legendary', 18, 120, 500, premiumMoves, true),
  bread('pain-de-campagne-noir', 'Pain de Campagne Noir', 'Crusty', 'Rare', 16, 110, 1000, premiumMoves, true),
  bread('ciabatta-gran-riserva', 'Ciabatta Gran Riserva', 'Long', 'Rare', 15, 105, 450, premiumMoves, true),
  bread('seeded-rye', 'Seeded Rye', 'Crusty', 'Rare', 13, 100, 750, premiumMoves, true),
  bread('baguette-tradition-or', "Baguette Tradition d'Or", 'Long', 'Legendary', 19, 125, 300, premiumMoves, true),
]

export const BREAD_BY_ID: Record<string, Bread> = Object.fromEntries(BREADS.map((b) => [b.id, b]))

export function getBread(id: string): Bread {
  const found = BREAD_BY_ID[id]
  if (!found) throw new Error(`Unknown bread: ${id}`)
  return found
}

/** Bread the player always starts with. */
export const STARTER_BREAD_ID = 'le-baguette'

/** Denominator for "N of M breads found". */
export const TOTAL_BREADS = BREADS.length
