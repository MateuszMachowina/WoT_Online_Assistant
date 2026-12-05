function calculateGlobalWn8(infoData, playerTanks, expectedValues) {
    if (!expectedValues || !playerTanks || playerTanks.length === 0) return 0;

    let expDmg = 0, expSpot = 0, expFrag = 0, expDef = 0, expWin = 0;
    let actDmg = 0, actSpot = 0, actFrag = 0, actDef = 0, actWin = 0;

    for (const tank of playerTanks) {
        const tid = tank.tank_id;
        const stats = tank.all || {};
        const battles = stats.battles || 0;

        if (expectedValues[tid] && battles > 0) {
            const exp = expectedValues[tid];
            expDmg += exp.expDamage * battles;
            expSpot += exp.expSpot * battles;
            expFrag += exp.expFrag * battles;
            expDef += exp.expDef * battles;
            expWin += (exp.expWinRate / 100.0) * battles;

            actDmg += stats.damage_dealt || 0;
            actSpot += stats.spotted || 0;
            actFrag += stats.frags || 0;
            actDef += stats.dropped_capture_points || 0;
            actWin += stats.wins || 0;
        }
    }

    if (expDmg === 0) return 0;

    const rDAMAGE = actDmg / expDmg;
    const rSPOT = expSpot > 0 ? actSpot / expSpot : 0;
    const rFRAG = expFrag > 0 ? actFrag / expFrag : 0;
    const rDEF = expDef > 0 ? actDef / expDef : 0;
    const rWIN = expWin > 0 ? actWin / expWin : 0;

    const rWINc = Math.max(0, (rWIN - 0.71) / (1 - 0.71));
    const rDAMAGEc = Math.max(0, (rDAMAGE - 0.22) / (1 - 0.22));
    const rFRAGc = Math.max(0, Math.min(rDAMAGEc + 0.2, (rFRAG - 0.12) / (1 - 0.12)));
    const rSPOTc = Math.max(0, Math.min(rDAMAGEc + 0.1, (rSPOT - 0.38) / (1 - 0.38)));
    const rDEFc = Math.max(0, Math.min(rDAMAGEc + 0.1, (rDEF - 0.10) / (1 - 0.10)));

    const wn8 = 980 * rDAMAGEc + 210 * rDAMAGEc * rFRAGc + 155 * rFRAGc * rSPOTc + 75 * rDEFc * rFRAGc + 145 * rWINc;
    return Math.round(wn8);
}

function calculateTankWn8(tankId, battles, wins, damage, frags, spotted, defPts, expectedValues) {
    if (!expectedValues[tankId] || battles <= 0) return -1;
    const exp = expectedValues[tankId];
    const eDmg = exp.expDamage * battles;
    if (eDmg === 0) return 0;

    const rDAMAGE = damage / eDmg;
    const rSPOT = exp.expSpot > 0 ? spotted / (exp.expSpot * battles) : 0;
    const rFRAG = exp.expFrag > 0 ? frags / (exp.expFrag * battles) : 0;
    const rDEF = exp.expDef > 0 ? defPts / (exp.expDef * battles) : 0;
    const rWIN = exp.expWinRate > 0 ? wins / ((exp.expWinRate / 100.0) * battles) : 0;

    const rWINc = Math.max(0, (rWIN - 0.71) / (1 - 0.71));
    const rDAMAGEc = Math.max(0, (rDAMAGE - 0.22) / (1 - 0.22));
    const rFRAGc = Math.max(0, Math.min(rDAMAGEc + 0.2, (rFRAG - 0.12) / (1 - 0.12)));
    const rSPOTc = Math.max(0, Math.min(rDAMAGEc + 0.1, (rSPOT - 0.38) / (1 - 0.38)));
    const rDEFc = Math.max(0, Math.min(rDAMAGEc + 0.1, (rDEF - 0.10) / (1 - 0.10)));

    const wn8 = 980 * rDAMAGEc + 210 * rDAMAGEc * rFRAGc + 155 * rFRAGc * rSPOTc + 75 * rDEFc * rFRAGc + 145 * rWINc;
    return Math.round(wn8);
}

let expectedValuesCache = null;

async function loadExpectedValues() {
    if (expectedValuesCache) return expectedValuesCache;
    try {
        const res = await fetch(CONFIG.WN8_URL);
        const data = await res.json();
        expectedValuesCache = {};
        for (const item of data.data) {
            expectedValuesCache[item.IDNum] = item;
        }
        return expectedValuesCache;
    } catch (e) {
        console.error('WN8 expected values load error:', e);
        return {};
    }
}
