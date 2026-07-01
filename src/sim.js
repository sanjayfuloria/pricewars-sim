// PriceWars simulation engine — multinomial-logit competitive pricing model.

export const DEFAULT_CONFIG = {
  teamNames: ["Team Alpha", "Team Bravo", "Team Cyclone", "Team Delta"],
  numRounds: 8,
  unitCost: 150,
  fixedCostPerRound: 5000,
  baseMarketDemand: 10000,
  referencePrice: 250,
  categoryElasticity: 1.5,
  brandSensitivity: 0.03,
  demandNoiseSd: 0.06,
  currency: "Rs.",
};

export const MARKET_EVENTS = {
  3: { headline: "Raw material prices spike — production costs rise 15% this round.", icon: "alert", costMult: 1.15, demandMult: 1.0 },
  5: { headline: "Festive season! Category demand jumps 20% this round.", icon: "up", costMult: 1.0, demandMult: 1.2 },
  7: { headline: "Economic slowdown hits consumer spending — demand falls 15% this round.", icon: "down", costMult: 1.0, demandMult: 0.85 },
};

function gaussianNoise(sd) {
  // Box-Muller
  const u1 = Math.random() || 1e-9;
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  return 1 + z * sd;
}

export function simulateRound(config, roundNum, prices) {
  const event = MARKET_EVENTS[roundNum] || { headline: null, costMult: 1, demandMult: 1 };
  const effUnitCost = config.unitCost * event.costMult;

  const priceValues = Object.values(prices);
  const avgPrice = priceValues.reduce((a, b) => a + b, 0) / priceValues.length;

  const demandFromElasticity =
    config.baseMarketDemand * Math.pow(avgPrice / config.referencePrice, -config.categoryElasticity);
  const noise = gaussianNoise(config.demandNoiseSd);
  const totalDemand = Math.max(0, demandFromElasticity * event.demandMult * noise);

  const attractiveness = {};
  let totalAttract = 0;
  for (const [team, price] of Object.entries(prices)) {
    const a = Math.exp(-config.brandSensitivity * price);
    attractiveness[team] = a;
    totalAttract += a;
  }

  const rows = Object.entries(prices).map(([team, price]) => {
    const share = attractiveness[team] / totalAttract;
    const units = totalDemand * share;
    const revenue = units * price;
    const cost = units * effUnitCost + config.fixedCostPerRound;
    const profit = revenue - cost;
    return {
      round: roundNum,
      team,
      price,
      sharePct: share * 100,
      units: Math.round(units),
      revenue: Math.round(revenue),
      cost: Math.round(cost),
      profit: Math.round(profit),
    };
  });

  rows.sort((a, b) => b.profit - a.profit);

  return { rows, event, totalDemand: Math.round(totalDemand) };
}

export function buildLeaderboard(history) {
  const byTeam = {};
  for (const round of history) {
    for (const r of round.rows) {
      if (!byTeam[r.team]) byTeam[r.team] = { team: r.team, totalProfit: 0, totalRevenue: 0, shareSum: 0, rounds: 0 };
      byTeam[r.team].totalProfit += r.profit;
      byTeam[r.team].totalRevenue += r.revenue;
      byTeam[r.team].shareSum += r.sharePct;
      byTeam[r.team].rounds += 1;
    }
  }
  return Object.values(byTeam)
    .map((t) => ({ ...t, avgShare: t.shareSum / t.rounds }))
    .sort((a, b) => b.totalProfit - a.totalProfit);
}

export function fillMissingPrices(config, submittedPrices) {
  const prices = {};
  config.teamNames.forEach((t) => {
    const p = submittedPrices?.[t];
    prices[t] = typeof p === "number" && p > 0 ? p : config.referencePrice;
  });
  return prices;
}

export function fmtMoney(n, currency = "Rs.") {
  return `${currency}${Math.round(n).toLocaleString("en-IN")}`;
}
