import { serializePublicFoundItem } from './serializer.js';

const STOP_WORDS = new Set([
  'the',
  'and',
  'for',
  'with',
  'that',
  'this',
  'from',
  'near',
  'lost',
  'found',
  'item',
  'have',
  'has',
  'was',
  'were',
  'been',
  'very',
  'some',
  'into',
  'inside',
  'outside',
  'campus',
  'building',
]);

function tokenize(text) {
  if (!text || typeof text !== 'string') return [];
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

function jaccardSimilarity(tokensA, tokensB) {
  if (!tokensA.length || !tokensB.length) return 0;
  const setA = new Set(tokensA);
  const setB = new Set(tokensB);
  let intersection = 0;
  for (const token of setA) {
    if (setB.has(token)) intersection += 1;
  }
  const union = new Set([...setA, ...setB]).size;
  return union === 0 ? 0 : intersection / union;
}

function nameSimilarity(nameA, nameB) {
  const a = (nameA || '').trim().toLowerCase();
  const b = (nameB || '').trim().toLowerCase();
  if (!a || !b) return 0;
  if (a === b) return 1;
  if (a.includes(b) || b.includes(a)) return 0.85;
  return jaccardSimilarity(tokenize(a), tokenize(b));
}

export function scoreLostAgainstFound(lostItem, foundItem) {
  let score = 0;
  const reasons = [];

  // 1. Item name similarity (up to 40 pts)
  const nSim = nameSimilarity(lostItem.itemName, foundItem.itemName);
  const namePoints = Math.round(nSim * 40);
  if (namePoints >= 15) {
    reasons.push('Similar item name');
  }
  score += namePoints;

  // 2. Category match (25 pts)
  if (lostItem.category && foundItem.category && lostItem.category === foundItem.category) {
    score += 25;
    reasons.push(`Same category (${foundItem.category})`);
  }

  // 3. Location proximity (up to 15 pts)
  const locA = (lostItem.locationLost || '').toLowerCase().trim();
  const locB = (foundItem.approximateLocation || '').toLowerCase().trim();
  if (locA && locB) {
    if (locA === locB) {
      score += 15;
      reasons.push(`Same campus area (${foundItem.approximateLocation})`);
    } else {
      const locSim = jaccardSimilarity(tokenize(locA), tokenize(locB));
      if (locSim > 0) {
        score += Math.round(locSim * 12);
        reasons.push(`Nearby campus area (${foundItem.approximateLocation})`);
      }
    }
  }

  // 4. Date proximity (up to 10 pts)
  if (lostItem.dateLost && foundItem.dateFound) {
    const lostMs = new Date(lostItem.dateLost).getTime();
    const foundMs = new Date(foundItem.dateFound).getTime();
    const diffDays = (foundMs - lostMs) / (1000 * 60 * 60 * 24);
    if (diffDays >= -1 && diffDays <= 7) {
      score += 10;
      reasons.push('Found shortly after lost date');
    } else if (diffDays >= -2 && diffDays <= 21) {
      score += 5;
      reasons.push('Date within 3 weeks');
    }
  }

  // 5. Description keyword overlap (up to 10 pts)
  const descTokensA = tokenize(lostItem.description);
  const descTokensB = tokenize(foundItem.publicDescription);
  const descSim = jaccardSimilarity(descTokensA, descTokensB);
  const descPoints = Math.min(10, Math.round(descSim * 25));
  if (descPoints >= 4) {
    reasons.push('Matching description keywords');
  }
  score += descPoints;

  const clampedScore = Math.min(100, Math.max(0, score));
  let matchLevel = 'Low Match';
  if (clampedScore >= 65) matchLevel = 'High Match';
  else if (clampedScore >= 45) matchLevel = 'Good Match';
  else if (clampedScore >= 28) matchLevel = 'Possible Match';

  return {
    score: clampedScore,
    matchLevel,
    reasons,
  };
}

export function findMatchesForLostItem(lostItem, foundItems, minScore = 28, limit = 6) {
  return foundItems
    .map((found) => {
      const { score, matchLevel, reasons } = scoreLostAgainstFound(lostItem, found);
      return {
        score,
        matchLevel,
        reasons,
        foundItem: serializePublicFoundItem(found),
      };
    })
    .filter((entry) => entry.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
