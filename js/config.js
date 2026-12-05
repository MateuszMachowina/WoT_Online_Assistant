const CONFIG = {
    API_URL: 'https://api.worldoftanks.eu/wot',
    WN8_URL: 'https://static.modxvm.com/wn8-data-exp/json/wg/wn8exp.json',
    STORAGE_PREFIX: 'wot_web_',
    KEYS: {
        API_KEY: 'wot_web_api_key',
        PLAYERS: 'wot_web_players',
        TANKS_DICT: 'wot_web_tanks_dict',
        PLAYER_TANKS: 'wot_web_player_tanks',
        SESSIONS: 'wot_web_sessions',
        LAST_PLAYER: 'wot_web_last_player',
        SEEN_TANKS: 'wot_web_seen_tanks',
        FILTERS: 'wot_web_filters',
        CHOOSE_FILTERS: 'wot_web_choose_filters',
    },
    TIER_MAP: {1:'I', 2:'II', 3:'III', 4:'IV', 5:'V', 6:'VI', 7:'VII', 8:'VIII', 9:'IX', 10:'X', 11:'XI'},
    TIER_MAP_REVERSE: {'I':1, 'II':2, 'III':3, 'IV':4, 'V':5, 'VI':6, 'VII':7, 'VIII':8, 'IX':9, 'X':10, 'XI':11},
    TYPE_MAP: {'lightTank': 'Light Tank', 'mediumTank': 'Medium Tank', 'heavyTank': 'Heavy Tank', 'AT-SPG': 'Tank Destroyer', 'SPG': 'Artillery'},
    TYPE_MAP_REVERSE: {'Light Tank': 'lightTank', 'Medium Tank': 'mediumTank', 'Heavy Tank': 'heavyTank', 'Tank Destroyer': 'AT-SPG', 'Artillery': 'SPG'},
    NATION_LIST: ['USA', 'USSR', 'UK', 'Germany', 'France', 'Japan', 'China', 'Poland', 'Sweden', 'Italy', 'Czech', 'Norway'],
    WN8_THRESHOLDS: [
        [2450, '#a855f7', 'Unicum'],
        [2000, '#3b82f6', 'Great'],
        [1600, '#22c55e', 'Good'],
        [1140, '#eab308', 'Average'],
        [650, '#f97316', 'Below Average'],
        [0, '#ef4444', 'Bad'],
    ]
};

function getWn8Color(wn8) {
    for (const [threshold, color] of CONFIG.WN8_THRESHOLDS) {
        if (wn8 >= threshold) return color;
    }
    return '#ef4444';
}

function getWn8Label(wn8) {
    const labels = ['Unicum','Great','Good','Average','Below Average','Bad'];
    const thresholds = [2450, 2000, 1600, 1140, 650, 0];
    for (let i = 0; i < thresholds.length; i++) {
        if (wn8 >= thresholds[i]) return labels[i];
    }
    return 'Bad';
}
