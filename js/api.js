const API = {
    async searchPlayer(nick) {
        const apiKey = DB.getApiKey();
        if (!apiKey) throw new Error('API key not set. Enter it in the Settings → API Configuration tab.');

        console.log('[API] searchPlayer:', nick);

        const url = `${CONFIG.API_URL}/account/list/?application_id=${encodeURIComponent(apiKey)}&search=${encodeURIComponent(nick)}`;
        console.log('[API] GET', url);

        const res = await fetch(url);
        console.log('[API] searchPlayer status:', res.status);

        if (!res.ok) throw new Error(`API error (${res.status}): ${res.statusText}`);

        const data = await res.json();
        console.log('[API] searchPlayer response:', data);

        if (!data.data || data.data.length === 0) throw new Error('Player not found.');

        const accId = data.data[0].account_id;
        const fetchedNick = data.data[0].nickname;
        DB.upsertPlayer(accId, fetchedNick);

        return { accountId: accId, nickname: fetchedNick };
    },

    async syncPlayer(accountId, nickname) {
        const apiKey = DB.getApiKey();
        if (!apiKey) throw new Error('API key not set.');

        console.log('[API] syncPlayer:', accountId, nickname);

        const urls = [
            `${CONFIG.API_URL}/account/info/?application_id=${encodeURIComponent(apiKey)}&account_id=${accountId}&fields=statistics.all`,
            `${CONFIG.API_URL}/account/wtr/?application_id=${encodeURIComponent(apiKey)}&account_id=${accountId}`,
            `${CONFIG.API_URL}/tanks/stats/?application_id=${encodeURIComponent(apiKey)}&account_id=${accountId}`,
            `${CONFIG.API_URL}/tanks/achievements/?application_id=${encodeURIComponent(apiKey)}&account_id=${accountId}`
        ];

        console.log('[API] GET urls:', urls);

        const responses = await Promise.all(urls.map(u => fetch(u)));
        console.log('[API] statuses:', responses.map(r => r.status));

        for (const r of responses) {
            if (!r.ok) throw new Error(`API error (${r.status}): ${r.statusText}`);
        }

        const [infoData, wtrData, tanksData, achData] = await Promise.all(responses.map(r => r.json()));

        const playerInfo = infoData.data[String(accountId)];
        if (!playerInfo) throw new Error('No player data.');

        const stats = playerInfo.statistics.all;
        const tanks = tanksData.data[String(accountId)] || [];

        const tankIds = tanks.map(t => t.tank_id).filter(Boolean);
        if (stats.max_damage_tank_id) tankIds.push(stats.max_damage_tank_id);
        if (stats.max_frags_tank_id) tankIds.push(stats.max_frags_tank_id);
        if (stats.max_xp_tank_id) tankIds.push(stats.max_xp_tank_id);

        const missing = DB.getMissingTankIds(tankIds);
        if (missing.length > 0) {
            console.log('[API] missing tank ids:', missing);
            for (let i = 0; i < missing.length; i += 100) {
                const chunk = missing.slice(i, i + 100).join(',');
                const detailsRes = await fetch(`${CONFIG.API_URL}/encyclopedia/vehicles/?application_id=${encodeURIComponent(apiKey)}&tank_id=${chunk}&fields=name,tier,type,nation,is_premium,images.big_icon,images.contour_icon`);
                if (!detailsRes.ok) throw new Error(`Encyclopedia error (${detailsRes.status})`);
                const details = await detailsRes.json();
                if (details.data) DB.insertTanksDict(details.data);
            }
        }

        DB.upsertPlayerTanks(accountId, tanks);

        const currentTankIds = tanks.map(t => t.tank_id).filter(Boolean);
        DB.markTanksSeen(accountId, currentTankIds);

        const moeDict = {};
        const achievements = achData.data[String(accountId)] || [];
        for (const item of achievements) {
            const tankId = item.tank_id;
            const moe = item.achievements?.marksOnGun;
            if (tankId && moe !== undefined) moeDict[tankId] = moe;
        }
        if (Object.keys(moeDict).length > 0) {
            DB.upsertMoE(accountId, moeDict);
        }

        const wtrObj = wtrData.data[String(accountId)];
        const wtr = wtrObj?.rating || 0;

        const allTanks = DB.getAllPlayerTanks(accountId);
        const expectedValues = await loadExpectedValues();
        const globalWn8 = calculateGlobalWn8(stats, tanks, expectedValues);

        const totalBattles = stats.battles || 0;
        const totalWins = stats.wins || 0;
        const winRate = totalBattles > 0 ? (totalWins / totalBattles * 100) : 0;

        const maxDmg = stats.max_damage || 0;
        const maxDmgTankId = stats.max_damage_tank_id || 0;
        const maxDmgTank = maxDmgTankId ? (DB.getTankInfo(maxDmgTankId)?.[0] || '-') : '-';

        const maxFrags = stats.max_frags || 0;
        const maxFragsTankId = stats.max_frags_tank_id || 0;
        const maxFragsTank = maxFragsTankId ? (DB.getTankInfo(maxFragsTankId)?.[0] || '-') : '-';
        const maxXp = stats.max_xp || 0;
        const maxXpTankId = stats.max_xp_tank_id || 0;

        DB.upsertPlayer(accountId, nickname, {
            wtr, max_damage: maxDmg, max_damage_tank_id: maxDmgTankId,
            max_frags: maxFrags, max_frags_tank_id: maxFragsTankId,
            max_xp: maxXp, max_xp_tank_id: maxXpTankId,
            dashboard_stats: {
                battles: stats.battles || 0,
                wins: stats.wins || 0,
                damage_dealt: stats.damage_dealt || 0,
                xp: stats.xp || 0,
                hits: stats.hits || 0,
                shots: stats.shots || 0,
                hits_percents: stats.hits_percents || 0,
                frags: stats.frags || 0,
                survived_battles: stats.survived_battles || 0,
                radio_assisted_damage: stats.radio_assisted_damage || 0,
                track_assisted_damage: stats.track_assisted_damage || 0,
                stun_assisted_damage: stats.stun_assisted_damage || 0
            }
        });

        const snapshotData = JSON.stringify(tanks.map(t => ({
            tank_id: t.tank_id || 0,
            battles: (t.all && t.all.battles) || 0
        })));

        DB.saveSessionSnapshot(accountId, totalBattles, totalWins, globalWn8, snapshotData);

        console.log('[API] sync complete:', { account_id: accountId, nickname, wtr, global_wn8: globalWn8 });

        return {
            account_id: accountId,
            nickname,
            info_data: stats,
            wtr,
            tanks,
            player_tanks_from_db: allTanks,
            total_battles: totalBattles,
            total_wins: totalWins,
            global_wn8: globalWn8,
            win_rate: winRate,
            max_damage: maxDmg,
            max_damage_tank: maxDmgTank,
            max_damage_tank_image: maxDmgTankId ? (DB.getTanksDict()[maxDmgTankId]?.image_big_url || DB.getTankInfo(maxDmgTankId)?.[1] || '') : '',
            max_frags: maxFrags,
            max_frags_tank: maxFragsTank,
            max_frags_tank_image: maxFragsTankId ? (DB.getTanksDict()[maxFragsTankId]?.image_big_url || DB.getTankInfo(maxFragsTankId)?.[1] || '') : '',
            max_xp: maxXp,
            max_xp_tank: maxXpTankId ? (DB.getTankInfo(maxXpTankId)?.[0] || '-') : '-',
            max_xp_tank_image: maxXpTankId ? (DB.getTanksDict()[maxXpTankId]?.image_big_url || DB.getTankInfo(maxXpTankId)?.[1] || '') : '',
            dashboard_stats: stats
        };
    }
};
