const STORAGE = {
    read(key) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return { ok: true, exists: false, value: null, raw: null };
            try {
                return { ok: true, exists: true, value: JSON.parse(raw), raw };
            } catch (error) {
                return { ok: false, exists: true, value: null, raw, error };
            }
        } catch (e) {
            return { ok: false, exists: false, value: null, raw: null, error: e };
        }
    },
    get(key, defaultValue = null) {
        const result = this.read(key);
        return result.ok && result.exists ? result.value : defaultValue;
    },
    set(key, value) {
        const current = this.read(key);
        if (!current.ok) {
            console.error(`Storage write skipped for ${key}: existing data could not be read.`);
            return false;
        }
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.error(`Storage write failed for ${key}.`, e);
            return false;
        }
    },
    remove(key) {
        try {
            localStorage.removeItem(key);
            return true;
        } catch (e) {
            return false;
        }
    },
    clear() {
        const keys = Object.keys(localStorage).filter(k => k.startsWith('wot_web_'));
        keys.forEach(k => localStorage.removeItem(k));
    }
};

const DB = {
    PREFIX: CONFIG.STORAGE_PREFIX,

    async init() {
        const players = STORAGE.get(CONFIG.KEYS.PLAYERS, {});
        const tanksDict = STORAGE.get(CONFIG.KEYS.TANKS_DICT, {});
        const sessions = STORAGE.get(CONFIG.KEYS.SESSIONS, {});
        if (!players) STORAGE.set(CONFIG.KEYS.PLAYERS, {});
        if (!tanksDict) STORAGE.set(CONFIG.KEYS.TANKS_DICT, {});
        if (!sessions) STORAGE.set(CONFIG.KEYS.SESSIONS, {});
    },

    getApiKey() {
        return STORAGE.get(CONFIG.KEYS.API_KEY, '');
    },
    setApiKey(key) {
        STORAGE.set(CONFIG.KEYS.API_KEY, key);
    },

    getPlayers() {
        return STORAGE.get(CONFIG.KEYS.PLAYERS, {});
    },
    upsertPlayer(accountId, nickname, stats = {}) {
        const players = this.getPlayers();
        const existing = players[accountId] || {};
        players[accountId] = {
            ...existing,
            account_id: accountId,
            nickname,
            wtr: stats.wtr ?? existing.wtr ?? 0,
            max_damage: stats.max_damage ?? existing.max_damage ?? 0,
            max_damage_tank_id: stats.max_damage_tank_id ?? existing.max_damage_tank_id ?? 0,
            max_frags: stats.max_frags ?? existing.max_frags ?? 0,
            max_frags_tank_id: stats.max_frags_tank_id ?? existing.max_frags_tank_id ?? 0,
            max_xp: stats.max_xp ?? existing.max_xp ?? 0,
            max_xp_tank_id: stats.max_xp_tank_id ?? existing.max_xp_tank_id ?? 0,
            dashboard_stats: stats.dashboard_stats ?? existing.dashboard_stats ?? null,
        };
        STORAGE.set(CONFIG.KEYS.PLAYERS, players);
        STORAGE.set(CONFIG.KEYS.LAST_PLAYER, accountId);
    },
    getLastPlayer() {
        const accountId = STORAGE.get(CONFIG.KEYS.LAST_PLAYER);
        if (!accountId) return null;
        const players = this.getPlayers();
        const p = players[accountId];
        if (!p) return null;
        return [p.account_id, p.nickname, p.wtr, p.max_damage, p.max_damage_tank_id, p.max_frags, p.max_frags_tank_id, p.max_xp, p.max_xp_tank_id, p.dashboard_stats];
    },
    deletePlayer(accountId) {
        const players = this.getPlayers();
        if (!players[accountId]) return;
        delete players[accountId];
        STORAGE.set(CONFIG.KEYS.PLAYERS, players);

        const allTanks = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        delete allTanks[accountId];
        STORAGE.set(CONFIG.KEYS.PLAYER_TANKS, allTanks);

        const sessions = STORAGE.get(CONFIG.KEYS.SESSIONS, {});
        delete sessions[accountId];
        STORAGE.set(CONFIG.KEYS.SESSIONS, sessions);

        const seen = STORAGE.get(CONFIG.KEYS.SEEN_TANKS, {});
        delete seen[accountId];
        STORAGE.set(CONFIG.KEYS.SEEN_TANKS, seen);

        STORAGE.remove(`wot_web_tier_lists_${accountId}`);
        STORAGE.remove(`wot_web_active_tier_list_id_${accountId}`);
    },

    getTanksDict() {
        return STORAGE.get(CONFIG.KEYS.TANKS_DICT, {});
    },
    insertTanksDict(data) {
        const dict = this.getTanksDict();
        const entries = Object.entries(data).filter(([, d]) => d !== null && d !== undefined);
        const records = entries.map(([tid, d]) => [
            parseInt(tid),
            d.name || null,
            d.tier || null,
            d.type || null,
            d.nation || null,
            (d.images && d.images.contour_icon) || '',
            (d.images && d.images.big_icon) || '',
            (d.images && d.images.contour_icon) || '',
            d.is_premium
        ]);
        records.forEach(([tid, name, tier, type, nation, imageUrl, imageBigUrl, imageContourUrl, isPremium]) => {
            if (!tid) return;
            const existing = dict[tid] || { tank_id: tid };
            dict[tid] = {
                ...existing,
                name: name || existing.name || `Tank ${tid}`,
                tier: tier || existing.tier || null,
                type: type || existing.type || null,
                nation: nation || existing.nation || null,
                image_url: imageUrl || existing.image_url || '',
                image_big_url: imageBigUrl || existing.image_big_url || '',
                image_contour_url: imageContourUrl || existing.image_contour_url || '',
                is_premium: typeof isPremium === 'boolean' ? isPremium : existing.is_premium,
                premium_known: typeof isPremium === 'boolean' || existing.premium_known === true
            };
        });
        STORAGE.set(CONFIG.KEYS.TANKS_DICT, dict);
    },
    getTankInfo(tankId) {
        const dict = this.getTanksDict();
        const t = dict[tankId];
        if (!t) return null;
        return [t.name, t.image_url];
    },
    getMissingTankIds(tankIds) {
        const dict = this.getTanksDict();
        return [...new Set(tankIds)].filter(tid => !dict[tid] || !dict[tid].name || !dict[tid].image_big_url || !dict[tid].image_contour_url || !dict[tid].premium_known);
    },

    getPlayerTanks(accountId) {
        const all = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        return all[accountId] || {};
    },
    getSeenTankIds(accountId) {
        const seen = STORAGE.get(CONFIG.KEYS.SEEN_TANKS, {});
        return new Set(seen[accountId] || []);
    },
    markTanksSeen(accountId, tankIds) {
        const seen = STORAGE.get(CONFIG.KEYS.SEEN_TANKS, {});
        seen[accountId] = [...new Set([...(seen[accountId] || []), ...tankIds])];
        STORAGE.set(CONFIG.KEYS.SEEN_TANKS, seen);
    },
    upsertPlayerTanks(accountId, tanksList) {
        const all = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        tanksList.forEach(tank => {
            if (!tank.tank_id) return;
            const stats = tank.all || {};
            all[accountId] = all[accountId] || {};
            const existing = all[accountId][tank.tank_id] || {};
            all[accountId][tank.tank_id] = {
                tank_id: tank.tank_id,
                battles: stats.battles || 0,
                wins: stats.wins || 0,
                damage: stats.damage_dealt || 0,
                frags: stats.frags || 0,
                spotted: stats.spotted || 0,
                def_pts: stats.dropped_capture_points || 0,
                fun_rating: existing.fun_rating !== undefined ? existing.fun_rating : 0,
                comp_rating: existing.comp_rating !== undefined ? existing.comp_rating : 0,
                is_favourite: existing.is_favourite !== undefined ? existing.is_favourite : 0,
                moe: existing.moe !== undefined ? existing.moe : 0,
            };
        });
        STORAGE.set(CONFIG.KEYS.PLAYER_TANKS, all);
    },
    upsertMoE(accountId, moeDict) {
        const all = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        if (!all[accountId]) return;
        Object.entries(moeDict).forEach(([tankId, moe]) => {
            if (all[accountId][tankId]) {
                all[accountId][tankId].moe = moe;
            }
        });
        STORAGE.set(CONFIG.KEYS.PLAYER_TANKS, all);
    },
    getAllPlayerTanks(accountId) {
        const tanks = this.getPlayerTanks(accountId);
        return Object.values(tanks).map(t => [
            t.tank_id, t.battles, t.wins, t.damage, t.frags, t.spotted, t.def_pts,
            t.fun_rating, t.comp_rating, t.is_favourite, t.moe
        ]);
    },
    updateRating(accountId, tankId, category, rating) {
        const all = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        if (!all[accountId] || !all[accountId][tankId]) return;
        const col = category === 'fun' ? 'fun_rating' : 'comp_rating';
        all[accountId][tankId][col] = rating;
        STORAGE.set(CONFIG.KEYS.PLAYER_TANKS, all);
    },
    updateFavourite(accountId, tankId, isFav) {
        const all = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        if (!all[accountId] || !all[accountId][tankId]) return;
        all[accountId][tankId].is_favourite = isFav ? 1 : 0;
        STORAGE.set(CONFIG.KEYS.PLAYER_TANKS, all);
    },
    updateMoE(accountId, tankId, moe) {
        const all = STORAGE.get(CONFIG.KEYS.PLAYER_TANKS, {});
        if (!all[accountId] || !all[accountId][tankId]) return;
        all[accountId][tankId].moe = moe;
        STORAGE.set(CONFIG.KEYS.PLAYER_TANKS, all);
    },

    saveSessionSnapshot(accountId, totalBattles, totalWins, totalWn8, tanksDataJson) {
        const sessions = STORAGE.get(CONFIG.KEYS.SESSIONS, {});
        sessions[accountId] = sessions[accountId] || [];
        sessions[accountId].unshift({
            id: Date.now(),
            account_id: accountId,
            timestamp: new Date().toISOString(),
            total_battles: totalBattles,
            total_wins: totalWins,
            total_wn8: totalWn8,
            tanks_data_json: tanksDataJson
        });
        sessions[accountId] = sessions[accountId].slice(0, 20);
        STORAGE.set(CONFIG.KEYS.SESSIONS, sessions);
    },
    getSessionSnapshots(accountId, limit = 20) {
        const sessions = STORAGE.get(CONFIG.KEYS.SESSIONS, {});
        const list = sessions[accountId] || [];
        return list.slice(0, limit).map(s => [
            s.id, s.account_id, s.timestamp, s.total_battles, s.total_wins, s.total_wn8, s.tanks_data_json
        ]);
    },
    getLatestSnapshot(accountId) {
        const snaps = this.getSessionSnapshots(accountId, 1);
        if (!snaps.length) return null;
        const row = snaps[0];
        return {
            id: row[0], account_id: row[1], timestamp: row[2],
            total_battles: row[3], total_wins: row[4], total_wn8: row[5],
            tanks_data_json: row[6]
        };
    }
};
