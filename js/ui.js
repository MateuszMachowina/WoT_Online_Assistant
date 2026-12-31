const UI = {
    _updatingCombo: false,
    currentAccountId: null,
    seenTankIds: null,
    currentNickname: null,
    filters: {
        search: '',
        tiers: [],
        types: [],
        nations: [],
        favOnly: false,
        newOnly: false,
        minBattles: 0,
        maxBattles: 0
    },
    chooseFilters: {
        tiers: [],
        types: [],
        nations: [],
        favOnly: true,
        minBattles: 0
    },
    tierListFilters: { search: '', tiers: [], types: [], nations: [], favOnly: false, minBattles: 0, maxBattles: 0, premium: 'all' },
    tierListSortDirection: 'desc',

    init() {
        this.bindEvents();
        this.initFilterCombos();
        this.loadFilters();
        this.loadTierListSort();
        this.loadStoredApiKey();
        this.restoreLastPlayer().then(() => {
            const lastPage = STORAGE.get('wot_web_last_page', 'dashboard');
            const page = document.querySelector(`.nav-btn[data-page="${lastPage}"]`) ? lastPage : 'dashboard';
            this.switchPage(page);
        });
    },

    defaultFilters() {
        return {
            search: '',
            tiers: [],
            types: [],
            nations: [],
            favOnly: false,
            newOnly: false,
            minBattles: 0,
            maxBattles: 0
        };
    },

    defaultChooseFilters() {
        return {
            tiers: [],
            types: [],
            nations: [],
            favOnly: true,
            minBattles: 0,
            maxBattles: 49
        };
    },

    battlesSelectValue(f) {
        if (f.minBattles === 50) return 'ge50';
        if (f.minBattles === 0 && f.maxBattles === 49) return 'lt50';
        return 'all';
    },

    loadTierListSort() {
        this.tierListSortDirection = STORAGE.get('wot_web_tier_list_sort_direction', 'desc') === 'asc' ? 'asc' : 'desc';
        this.updateTierListSortButton();
    },
    updateTierListSortButton() {
        const button = document.getElementById('tierListBattlesSort');
        if (!button) return;
        const descending = this.tierListSortDirection === 'desc';
        const order = descending ? 'most to least' : 'least to most';
        button.innerHTML = `<span aria-hidden="true">${descending ? '↓' : '↑'}</span><span>Battles</span>`;
        button.setAttribute('aria-label', `Sort battles from ${order}`);
        button.title = `Sort by battles: ${order}`;
        button.dataset.direction = this.tierListSortDirection;
    },
    toggleTierListSort() {
        this.tierListSortDirection = this.tierListSortDirection === 'desc' ? 'asc' : 'desc';
        STORAGE.set('wot_web_tier_list_sort_direction', this.tierListSortDirection);
        this.updateTierListSortButton();
        this.renderTierList();
    },

    setComboSelection(id, values) {
        const container = document.getElementById(id);
        if (!container) return;
        const checkboxes = container.querySelectorAll('input[type="checkbox"]');
        if (!checkboxes.length) return;
        const first = checkboxes[0];
        const individuals = Array.from(checkboxes).slice(1);
        const input = container.querySelector('input[type="text"]');
        if (!values || values.length === 0) {
            first.checked = true;
            individuals.forEach(cb => cb.checked = false);
            if (input) { input.value = first.value; input.dataset.checked = 'all'; }
        } else {
            first.checked = false;
            individuals.forEach(cb => cb.checked = values.includes(cb.value));
            if (input) { input.value = values.join(', '); input.dataset.checked = 'custom'; }
        }
    },

    loadFilters() {
        const stored = STORAGE.get(CONFIG.KEYS.FILTERS, null);
        this.filters = Object.assign(this.defaultFilters(), stored || {});

        document.getElementById('filterSearch').value = this.filters.search;
        document.getElementById('filterFav').value = this.filters.favOnly ? 'fav' : 'all';
        document.getElementById('filterNew').value = this.filters.newOnly ? 'new' : 'all';
        document.getElementById('filterBattles').value = this.battlesSelectValue(this.filters);
        this.setComboSelection('filterTiers', this.filters.tiers);
        this.setComboSelection('filterTypes', this.filters.types);
        this.setComboSelection('filterNations', this.filters.nations);
    },

    saveFilters() {
        STORAGE.set(CONFIG.KEYS.FILTERS, this.filters);
    },

    loadChooseFilters() {
        const stored = STORAGE.get(CONFIG.KEYS.CHOOSE_FILTERS, null);
        this.chooseFilters = Object.assign(this.defaultChooseFilters(), stored || {});

        this.setComboSelection('chooseTiers', this.chooseFilters.tiers);
        this.setComboSelection('chooseTypes', this.chooseFilters.types);
        this.setComboSelection('chooseNations', this.chooseFilters.nations);
        document.getElementById('chooseFav').value = this.chooseFilters.favOnly ? 'fav' : 'all';
        document.getElementById('chooseBattles').value = this.battlesSelectValue(this.chooseFilters);
    },

    saveChooseFilters() {
        STORAGE.set(CONFIG.KEYS.CHOOSE_FILTERS, this.chooseFilters);
    },

    bindEvents() {
        const nickInput = document.getElementById('nickInput');
        const syncBtn = document.getElementById('syncBtn');
        syncBtn.addEventListener('click', () => this.handleSync(nickInput.value));
        nickInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.handleSync(nickInput.value);
        });

        document.querySelectorAll('th.sortable').forEach(th => {
            th.addEventListener('click', () => {
                const colIdx = parseInt(th.dataset.sortCol);
                if (!isNaN(colIdx)) this.sortTable(colIdx);
            });
        });

        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', () => this.switchPage(btn.dataset.page));
        });
        document.getElementById('tierListNew').addEventListener('click', () => this.newTierList());
        document.getElementById('tierListDelete').addEventListener('click', () => this.deleteTierList());
        document.getElementById('tierListSort').addEventListener('click', () => this.sortTierListByType());
        const tierListName = document.getElementById('tierListName');
        const tierListOptions = document.getElementById('tierListOptions');
        const tierListOptionsToggle = document.getElementById('tierListOptionsToggle');
        tierListName.addEventListener('focus', () => this.showTierListOptions());
        tierListName.addEventListener('input', e => this.showTierListOptions(e.target.value));
        tierListName.addEventListener('change', e => { this.updateTierListName(e.target.value); this.hideTierListOptions(); });
        tierListName.addEventListener('keydown', e => {
            if (e.key === 'Escape') { this.hideTierListOptions(); return; }
            if (e.key === 'ArrowDown') { e.preventDefault(); if (tierListOptions.hidden) this.showTierListOptions(tierListName.value); tierListOptions.querySelector('[data-tier-list-id]')?.focus(); return; }
            if (e.key === 'Enter' && !tierListOptions.hidden) {
                const firstOption = tierListOptions.querySelector('[data-tier-list-id]');
                if (firstOption) { e.preventDefault(); this.selectTierList(firstOption.dataset.tierListId); this.hideTierListOptions(); }
            }
        });
        tierListOptionsToggle.addEventListener('mousedown', e => e.preventDefault());
        tierListOptionsToggle.addEventListener('click', () => tierListOptions.hidden ? this.showTierListOptions() : this.hideTierListOptions());
        tierListOptions.addEventListener('mousedown', e => e.preventDefault());
        tierListOptions.addEventListener('click', e => {
            const option = e.target.closest('[data-tier-list-id]');
            if (!option) return;
            this.selectTierList(option.dataset.tierListId);
            this.hideTierListOptions();
        });
        document.addEventListener('click', e => {
            if (!e.target.closest('.tierlist-name-picker')) this.hideTierListOptions();
        });
        window.addEventListener('storage', e => {
            if (e.key === this.tierListStorageKey() && e.key === this.tierListStorageKeyLoaded) {
                this.blockTierListStorage('Tier list data changed in another tab. Reload this page before continuing.');
            }
        });
        document.addEventListener('dragover', e => {
            if (!this.activeTierDrag?.sourceTier) return;
            if (e.target.closest?.('#tierListBoard, .tierlist-drop-target, #tierTankPicker')) return;
            e.preventDefault();
        });
        document.addEventListener('drop', e => {
            const drag = this.activeTierDrag;
            if (!drag) return;
            this.activeTierDrag = null;
            if (e.target.closest?.('#tierListBoard, .tierlist-drop-target, #tierTankPicker')) return;
            if (drag.sourceTier) this.removeTierTankFromList(drag);
        });
        document.getElementById('tierListBattlesSort').addEventListener('click', () => this.toggleTierListSort());
        document.getElementById('tankTableBody').addEventListener('click', e => {
            const starDiv = e.target.closest('.stars');
            if (!starDiv || !e.currentTarget.contains(starDiv)) return;
            const star = e.target.closest('.star');
            const stars = Array.from(starDiv.querySelectorAll('.star'));
            const rating = star && stars.includes(star)
                ? stars.indexOf(star) + 1
                : Math.min(5, Math.max(1, Math.ceil((e.clientX - starDiv.getBoundingClientRect().left) / (starDiv.getBoundingClientRect().width / 5))));
            const tankId = Number(starDiv.dataset.tank);
            const category = starDiv.dataset.col;
            if (!Number.isFinite(tankId) || !['fun','comp'].includes(category)) return;
            const activeStars = '<span class="star active">★</span>'.repeat(rating);
            const inactiveStars = '<span class="star">☆</span>'.repeat(5 - rating);
            starDiv.dataset.rating = rating;
            starDiv.style.setProperty('--star-color', this.ratingColor(rating));
            starDiv.innerHTML = activeStars + inactiveStars;
            DB.updateRating(this.currentAccountId, tankId, category, rating);
        });

        // Filter toggle buttons for mobile
        const filterToggleBtn = document.getElementById('filterToggleBtn');
        const filterBarContent = document.getElementById('filterBarContent');
        if (filterToggleBtn && filterBarContent) {
            filterToggleBtn.addEventListener('click', () => {
                const isExpanded = filterBarContent.classList.toggle('expanded');
                filterToggleBtn.setAttribute('aria-expanded', isExpanded);
                filterToggleBtn.querySelector('.hamburger-icon').style.display = isExpanded ? 'none' : 'block';
                filterToggleBtn.querySelector('.close-icon').style.display = isExpanded ? 'block' : 'none';
            });
        }

        const chooseFilterToggleBtn = document.getElementById('chooseFilterToggleBtn');
        const chooseFilterContent = document.getElementById('chooseFilterContent');
        if (chooseFilterToggleBtn && chooseFilterContent) {
            chooseFilterToggleBtn.addEventListener('click', () => {
                const isExpanded = chooseFilterContent.classList.toggle('expanded');
                chooseFilterToggleBtn.setAttribute('aria-expanded', isExpanded);
                chooseFilterToggleBtn.querySelector('.hamburger-icon').style.display = isExpanded ? 'none' : 'block';
                chooseFilterToggleBtn.querySelector('.close-icon').style.display = isExpanded ? 'block' : 'none';
            });
        }

        const tierListFilterToggleBtn = document.getElementById('tierListFilterToggleBtn');
        const tierListFilterContent = document.getElementById('tierListFilterContent');
        tierListFilterToggleBtn.addEventListener('click', () => {
            const controls = document.getElementById('tierListControls');
            const isExpanded = controls.classList.toggle('is-collapsed') === false;
            tierListFilterContent.classList.toggle('expanded', isExpanded);
            tierListFilterToggleBtn.setAttribute('aria-expanded', isExpanded);
            tierListFilterToggleBtn.setAttribute('aria-label', isExpanded ? 'Hide tank selection controls' : 'Show tank selection controls');
            tierListFilterToggleBtn.querySelector('.hamburger-icon').style.display = isExpanded ? 'none' : 'block';
            tierListFilterToggleBtn.querySelector('.close-icon').style.display = isExpanded ? 'block' : 'none';
            tierListFilterToggleBtn.querySelector('.filter-toggle-text').textContent = isExpanded ? 'Hide tank selection' : 'Show tank selection';
        });
        document.getElementById('tierTankSearch').addEventListener('input', e => {
            this.tierListFilters.search = e.target.value;
            this.saveTierListFilters();
            this.renderTierList();
        });
        document.getElementById('tierListFav').addEventListener('change', e => {
            this.tierListFilters.favOnly = e.target.value === 'fav';
            this.saveTierListFilters();
            this.renderTierList();
        });
        document.getElementById('tierListBattles').addEventListener('change', e => {
            const value = e.target.value;
            this.tierListFilters.minBattles = value === 'ge50' ? 50 : 0;
            this.tierListFilters.maxBattles = value === 'lt50' ? 49 : 0;
            this.saveTierListFilters();
            this.renderTierList();
        });
        document.getElementById('tierListPremium').addEventListener('change', e => {
            this.tierListFilters.premium = e.target.value;
            this.saveTierListFilters();
            this.renderTierList();
        });
        [['tierListTiers','tiers'],['tierListTypes','types'],['tierListNations','nations']].forEach(([id,key]) => {
            document.getElementById(id).addEventListener('change', () => this.onTierListComboChange(id,key));
        });

        const filterInputs = [
            { id: 'filterSearch', event: 'input', key: 'search' },
            { id: 'filterFav', event: 'change', key: 'favOnly' },
            { id: 'filterNew', event: 'change', key: 'newOnly' }
        ];
        filterInputs.forEach(({ id, event, key }) => {
            const el = document.getElementById(id);
            el.addEventListener(event, () => {
                if (key === 'favOnly') this.filters[key] = el.value === 'fav';
                else if (key === 'newOnly') this.filters[key] = el.value === 'new';
                else this.filters[key] = el.value;
                this.saveFilters();
                if (this.currentAccountId) this.loadTankTable();
            });
        });

        document.getElementById('filterBattles').addEventListener('change', (e) => {
            const val = e.target.value;
            if (val === 'all') { this.filters.minBattles = 0; this.filters.maxBattles = 0; }
            else if (val === 'lt50') { this.filters.minBattles = 0; this.filters.maxBattles = 49; }
            else if (val === 'ge50') { this.filters.minBattles = 50; this.filters.maxBattles = 0; }
            this.saveFilters();
            if (this.currentAccountId) this.loadTankTable();
        });

        document.querySelectorAll('.checkable-combo').forEach(combo => {
            combo.addEventListener('change', () => this.onFilterComboChange(combo));
        });

        const chooseFilterInputs = [
            { id: 'chooseFav', event: 'change', key: 'favOnly' }
        ];
        chooseFilterInputs.forEach(({ id, event, key }) => {
            const el = document.getElementById(id);
            el.addEventListener(event, () => {
                if (key === 'favOnly') this.chooseFilters[key] = el.value === 'fav';
                else this.chooseFilters[key] = el.value;
                this.saveChooseFilters();
            });
        });

        document.getElementById('chooseBattles').addEventListener('change', (e) => {
            const val = e.target.value;
            if (val === 'all') { this.chooseFilters.minBattles = 0; this.chooseFilters.maxBattles = 0; }
            else if (val === 'lt50') { this.chooseFilters.minBattles = 0; this.chooseFilters.maxBattles = 49; }
            else if (val === 'ge50') { this.chooseFilters.minBattles = 50; this.chooseFilters.maxBattles = 0; }
            this.saveChooseFilters();
        });

        document.getElementById('chooseTiers').addEventListener('change', () => this.onChooseComboChange('chooseTiers', 'tiers'));
        document.getElementById('chooseTypes').addEventListener('change', () => this.onChooseComboChange('chooseTypes', 'types'));
        document.getElementById('chooseNations').addEventListener('change', () => this.onChooseComboChange('chooseNations', 'nations'));

        document.getElementById('chooseRandomBtn').addEventListener('click', () => this.chooseRandomTank());

        document.getElementById('saveApiKeyBtn').addEventListener('click', () => {
            const key = document.getElementById('apiKeyInput').value.trim();
            if (!key) {
                this.showApiKeyStatus('Enter API key', 'error');
                return;
            }
            DB.setApiKey(key);
            this.showApiKeyStatus('Key saved in browser', 'success');
        });

        document.getElementById('clearStorageBtn').addEventListener('click', () => {
            if (confirm('Are you sure you want to delete all data from the browser?')) {
                STORAGE.clear();
                location.reload();
            }
        });
    },

    loadStoredApiKey() {
        const key = DB.getApiKey();
        if (key) {
            document.getElementById('apiKeyInput').value = key;
            this.showApiKeyStatus('API key set', 'success');
        }
    },

    showApiKeyStatus(msg, type) {
        const el = document.getElementById('apiKeyStatus');
        el.textContent = msg;
        el.className = `setting-hint ${type}`;
    },

    initFilterCombos() {
        const tierItems = ['All Tiers', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
        const typeItems = ['All Types', 'Light Tank', 'Medium Tank', 'Heavy Tank', 'Tank Destroyer', 'Artillery'];
        const nationItems = ['All Nations', ...CONFIG.NATION_LIST];

        this.buildCheckableCombo('filterTiers', tierItems);
        this.buildCheckableCombo('filterTypes', typeItems);
        this.buildCheckableCombo('filterNations', nationItems);
    },

    buildCheckableCombo(id, items) {
        const container = document.getElementById(id);
        container.innerHTML = '';
        const input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.className = 'checkable-combo';
        input.placeholder = 'Select...';
        input.value = items[0];
        input.dataset.checked = 'all';

        const options = document.createElement('div');
        options.className = 'checkable-options';
        options.style.display = 'none';

        items.forEach((item, idx) => {
            const label = document.createElement('label');
            label.className = 'checkable-option';
            const cb = document.createElement('input');
            cb.type = 'checkbox';
            cb.value = item;
            cb.checked = idx === 0;
            const isFirst = idx === 0;
            cb.addEventListener('change', (e) => this.updateComboState(id, isFirst));
            label.appendChild(cb);
            label.appendChild(document.createTextNode(item));
            options.appendChild(label);
        });

        input.addEventListener('click', (e) => {
            e.stopPropagation();
            options.style.display = options.style.display === 'none' ? 'block' : 'none';
        });

        document.addEventListener('click', (e) => {
            if (!container.contains(e.target)) options.style.display = 'none';
        });

        container.appendChild(input);
        container.appendChild(options);
    },

    updateComboState(id, isFirst = false) {
        if (this._updatingCombo) return;
        this._updatingCombo = true;
        try {
            const container = document.getElementById(id);
            const input = container.querySelector('input[type="text"]');
            const checkboxes = container.querySelectorAll('input[type="checkbox"]');
            const first = checkboxes[0];
            const individuals = Array.from(checkboxes).slice(1);

            if (isFirst) {
                individuals.forEach(cb => cb.checked = false);
                input.value = 'All';
                input.dataset.checked = 'all';
            } else {
                first.checked = false;
                const checkedIndividuals = individuals.filter(cb => cb.checked);
                if (checkedIndividuals.length === 0) {
                    first.checked = true;
                    input.value = 'All';
                    input.dataset.checked = 'all';
                } else if (checkedIndividuals.length === individuals.length) {
                    first.checked = true;
                    input.value = 'All';
                    input.dataset.checked = 'all';
                } else {
                    input.value = checkedIndividuals.map(cb => cb.value).join(', ');
                    input.dataset.checked = 'custom';
                }
            }

            this.applyComboFilter(id);
        } finally {
            this._updatingCombo = false;
        }
    },

    applyComboFilter(id) {
        if (id === 'filterTiers') {
            const val = document.getElementById('filterTiers').querySelector('input[type="text"]').dataset.checked;
            if (val === 'all' || val === 'none') this.filters.tiers = [];
            else this.filters.tiers = Array.from(document.getElementById('filterTiers').querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
        } else if (id === 'filterTypes') {
            const val = document.getElementById('filterTypes').querySelector('input[type="text"]').dataset.checked;
            if (val === 'all' || val === 'none') this.filters.types = [];
            else this.filters.types = Array.from(document.getElementById('filterTypes').querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
        } else if (id === 'filterNations') {
            const val = document.getElementById('filterNations').querySelector('input[type="text"]').dataset.checked;
            if (val === 'all' || val === 'none') this.filters.nations = [];
            else this.filters.nations = Array.from(document.getElementById('filterNations').querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
        }
        this.saveFilters();
        if (this.currentAccountId) this.loadTankTable();
    },

    onFilterComboChange(combo) {
        const id = combo.closest('.checkable-combo')?.id || combo.id;
        this.applyComboFilter(id);
    },

    async switchPage(page) {
        const navButton = document.querySelector(`.nav-btn[data-page="${page}"]`);
        const pageElement = document.getElementById(`page-${page}`);
        if (!navButton || !pageElement) return;

        STORAGE.set('wot_web_last_page', page);
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
        navButton.classList.add('active');
        document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
        pageElement.classList.add('active');

        if (page === 'dashboard' && this.currentAccountId) this.updateDashboard();
        if (page === 'session' && this.currentAccountId) this.updateSessionView();
        if (page === 'tanks' && this.currentAccountId) {
            this.seenTankIds = DB.getSeenTankIds(this.currentAccountId);
            await this.refreshTierTankDetails();
            this.loadTankTable();
        }
        if (page === 'settings') this.renderProfilesList();
        if (page === 'choose-tank') { await this.refreshTierTankDetails(); this.initChooseTank(); }
        if (page === 'tier-list') await this.initTierLists();
    },

    tierLists: [], activeTierListId: null, tierNames: ['S','A','B','C','D','E'], tierListStorageKeyLoaded: null, tierListStorageRaw: null, tierListStorageBlocked: false, activeTierDrag: null,
    defaultTierListFilters() { return {search:'',tiers:[],types:[],nations:[],favOnly:false,minBattles:0,maxBattles:0,premium:'all'}; },
    initTierListFilters() { const legacy=STORAGE.get('wot_web_tier_list_filters',null); this.tierLists.forEach(list=>{list.filters=Object.assign(this.defaultTierListFilters(),list.filters||(list.id===this.activeTierListId&&legacy?legacy:{}));}); STORAGE.remove('wot_web_tier_list_filters'); this.buildCheckableCombo('tierListTiers',['All Tiers','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']); this.buildCheckableCombo('tierListTypes',['All Types','Light Tank','Medium Tank','Heavy Tank','Tank Destroyer','Artillery']); this.buildCheckableCombo('tierListNations',['All Nations',...CONFIG.NATION_LIST]); this.loadActiveTierListFilters(); },
    loadActiveTierListFilters() { const list=this.activeTierList(); this.tierListFilters=Object.assign(this.defaultTierListFilters(),list?.filters||{}); if(list)list.filters=this.tierListFilters; this.setComboSelection('tierListTiers',this.tierListFilters.tiers); this.setComboSelection('tierListTypes',this.tierListFilters.types); this.setComboSelection('tierListNations',this.tierListFilters.nations); document.getElementById('tierTankSearch').value=this.tierListFilters.search; document.getElementById('tierListFav').value=this.tierListFilters.favOnly?'fav':'all'; document.getElementById('tierListBattles').value=this.battlesSelectValue(this.tierListFilters); document.getElementById('tierListPremium').value=['all','yes','no'].includes(this.tierListFilters.premium)?this.tierListFilters.premium:'all'; },
    saveTierListFilters() { const list=this.activeTierList(); if(!list)return; list.filters=Object.assign({},this.tierListFilters); this.persistTierLists(); },
    onTierListComboChange(id,key) { const input=document.getElementById(id).querySelector('input[type="text"]'); const value=input?.dataset.checked; this.tierListFilters[key]=value==='all'||value==='none'?[]:Array.from(document.getElementById(id).querySelectorAll('input[type="checkbox"]:checked')).map(cb=>cb.value); this.saveTierListFilters(); this.renderTierList(); },
    async initTierLists() {
        const accountId = this.currentAccountId;
        const listsKey = this.tierListsStorageKey();
        const activeKey = this.activeTierListStorageKey();
        const savedResult = STORAGE.read(listsKey);
        const activeResult = STORAGE.read(activeKey);
        let saved = savedResult.value;
        let savedActiveId = activeResult.ok ? activeResult.value : null;
        let migratedLegacy = false;
        if (!savedResult.ok || (savedResult.exists && !Array.isArray(saved))) {
            this.blockTierListStorage('Saved tier list data could not be read. The original data was left untouched.');
            return;
        }
        if (!savedResult.exists) {
            const legacyResult = STORAGE.read('wot_web_tier_lists');
            if (!legacyResult.ok || (legacyResult.exists && !Array.isArray(legacyResult.value))) {
                this.blockTierListStorage('Older tier list data could not be read. The original data was left untouched.');
                return;
            }
            if (legacyResult.exists && this.currentAccountId) {
                saved = legacyResult.value;
                migratedLegacy = true;
                const legacyActive = STORAGE.read('wot_web_active_tier_list_id');
                if (!savedActiveId && legacyActive.ok) savedActiveId = legacyActive.value;
            }
        }

        this.tierListStorageBlocked = false;
        this.tierListStorageKeyLoaded = listsKey;
        this.tierListStorageRaw = savedResult.raw;
        this.tierLists = Array.isArray(saved) ? saved.filter(list => list && typeof list === 'object') : [];
        this.activeTierListId = savedActiveId === null || savedActiveId === undefined ? null : String(savedActiveId);
        const usedIds = new Set();
        this.tierLists.forEach(list => {
            if (list.name === 'Moja tier lista') list.name = 'My Tier List';
            list.name = typeof list.name === 'string' ? list.name : '';
            let id = String(list.id || this.createTierListId());
            while (usedIds.has(id)) id = this.createTierListId();
            list.id = id;
            usedIds.add(id);
            const oldTiers = list.tiers && typeof list.tiers === 'object' ? list.tiers : {};
            const assigned = new Set();
            list.tiers = Object.fromEntries(this.tierNames.map(tier => {
                const values = Array.isArray(oldTiers[tier]) ? oldTiers[tier] : [];
                const ids = values.map(Number).filter(id => Number.isSafeInteger(id) && id > 0 && !assigned.has(id));
                ids.forEach(id => assigned.add(id));
                return [tier, [...new Set(ids)]];
            }));
        });
        if (!this.tierLists.length && !savedResult.exists && !migratedLegacy) {
            this.tierLists = [{ id: this.createTierListId(), name: 'My Tier List', tiers: Object.fromEntries(this.tierNames.map(tier => [tier, []])) }];
        }
        if (!this.tierLists.some(list => list.id === this.activeTierListId)) this.activeTierListId = this.tierLists[0]?.id || null;

        if (!this.persistTierLists()) return;
        if (migratedLegacy) {
            STORAGE.remove('wot_web_tier_lists');
            STORAGE.remove('wot_web_active_tier_list_id');
        }
        if (!STORAGE.set(activeKey, this.activeTierListId)) this.setStatus('Could not save the selected tier list.', 'error');
        this.initTierListFilters();
        await this.refreshTierTankDetails();
        if (accountId !== this.currentAccountId || this.tierListStorageKeyLoaded !== this.tierListsStorageKey()) return;
        this.populateTierFilters();
        this.renderTierList();
    },
    async refreshTierTankDetails() { if (!this.currentAccountId || !DB.getApiKey()) return; const ids=DB.getAllPlayerTanks(this.currentAccountId).map(r=>r[0]); const missing=DB.getMissingTankIds(ids); for(let i=0;i<missing.length;i+=100){try{const url=`${CONFIG.API_URL}/encyclopedia/vehicles/?application_id=${encodeURIComponent(DB.getApiKey())}&tank_id=${missing.slice(i,i+100).join(',')}&fields=name,tier,type,nation,is_premium,images.big_icon,images.contour_icon`;const res=await fetch(url);if(!res.ok)continue;const data=await res.json();if(data.data)DB.insertTanksDict(data.data)}catch(e){console.warn('Tier list tank details unavailable',e)}} },
    blockTierListStorage(message){this.tierListStorageBlocked=true;this.tierLists=[];this.activeTierListId=null;this.tierListStorageKeyLoaded=this.tierListsStorageKey();this.tierListStorageRaw=null;this.populateTierFilters();this.renderTierList();this.setStatus(message,'error')},
    tierDropInsertionIndex(container,x,y,draggedId){if(!container)return 0;const cards=Array.from(container.querySelectorAll(':scope > .tier-tank-card')).filter(card=>Number(card.dataset.tank)!==Number(draggedId));if(!cards.length)return 0;const rows=[];cards.forEach((card,index)=>{const rect=card.getBoundingClientRect();let row=rows[rows.length-1];if(!row||Math.abs(row.top-rect.top)>4){row={top:rect.top,bottom:rect.bottom,items:[]};rows.push(row)}row.bottom=Math.max(row.bottom,rect.bottom);row.items.push({index,rect})});if(y<rows[0].top)return 0;if(y>rows[rows.length-1].bottom)return cards.length;let targetRow=rows.find(row=>y>=row.top&&y<=row.bottom);if(!targetRow)targetRow=rows.reduce((best,row)=>Math.abs(y-(row.top+row.bottom)/2)<Math.abs(y-(best.top+best.bottom)/2)?row:best,rows[0]);for(const item of targetRow.items)if(x<item.rect.left+item.rect.width/2)return item.index;return targetRow.items[targetRow.items.length-1].index+1},
    placeTierDropPlaceholder(container,index,draggedId){if(!container)return;document.querySelectorAll('.tier-drop-placeholder').forEach(item=>{if(item.parentElement!==container)item.remove()});const cards=Array.from(container.querySelectorAll(':scope > .tier-tank-card')).filter(card=>Number(card.dataset.tank)!==Number(draggedId));let placeholder=container.querySelector(':scope > .tier-drop-placeholder');if(!placeholder){placeholder=document.createElement('div');placeholder.className='tier-drop-placeholder';placeholder.setAttribute('aria-hidden','true');placeholder.style.height=`${this.activeTierDrag?.cardHeight||cards[0]?.getBoundingClientRect().height||150}px`}const safeIndex=Math.max(0,Math.min(index,cards.length));if(placeholder.parentElement===container&&Number(placeholder.dataset.index)===safeIndex)return;const before=new Map(cards.map(card=>[card,card.getBoundingClientRect()]));container.insertBefore(placeholder,cards[safeIndex]||null);placeholder.dataset.index=String(safeIndex);cards.forEach(card=>{if(card.classList.contains('drag-source-hidden'))return;const oldRect=before.get(card),newRect=card.getBoundingClientRect(),dx=oldRect.left-newRect.left,dy=oldRect.top-newRect.top;if(!dx&&!dy)return;card.style.transition='none';card.style.transform=`translate(${dx}px, ${dy}px)`;card.getBoundingClientRect();requestAnimationFrame(()=>{card.style.transition='transform 160ms ease';card.style.transform=''})})},
    clearTierDropPreviews(){document.querySelectorAll('.tier-drop-placeholder').forEach(item=>item.remove());document.querySelectorAll('.tier-row.drag-over,.tierlist-drop-target.drag-over,.tierlist-picker.drag-over').forEach(item=>item.classList.remove('drag-over'))},
    removeTierTankFromList(drag){if(!drag?.sourceTier||this.tierListStorageBlocked||String(this.currentAccountId||'')!==drag.accountId||String(this.activeTierListId||'')!==drag.listId)return;const list=this.activeTierList(),tankId=Number(drag.tankId);if(!list||!Number.isSafeInteger(tankId)||!list.tiers[drag.sourceTier]?.some(id=>Number(id)===tankId))return;this.tierNames.forEach(tier=>{list.tiers[tier]=list.tiers[tier].filter(id=>Number(id)!==tankId)});if(this.persistTierLists())this.renderTierList()},
    createTierListId(){return globalThis.crypto?.randomUUID?globalThis.crypto.randomUUID():`${Date.now()}-${Math.random().toString(36).slice(2,10)}`},
    tierListsStorageKey() { return `wot_web_tier_lists_${this.currentAccountId || 'unassigned'}`; },
    activeTierListStorageKey() { return `wot_web_active_tier_list_id_${this.currentAccountId || 'unassigned'}`; },
    activeTierList(){return this.tierLists.find(x=>x.id===this.activeTierListId)}, persistTierLists(){if(this.tierListStorageBlocked)return false;const key=this.tierListsStorageKey();if(this.tierListStorageKeyLoaded&&key!==this.tierListStorageKeyLoaded){this.blockTierListStorage('Account changed while tier lists were open. Reload the tier list before saving.');return false}const current=STORAGE.read(key);if(!current.ok||current.raw!==this.tierListStorageRaw){this.blockTierListStorage('Tier list data changed in another tab. Reload before continuing to avoid overwriting it.');return false}if(!STORAGE.set(key,this.tierLists)){this.blockTierListStorage('Could not save tier lists in browser storage. The existing saved data was left untouched.');return false}this.tierListStorageKeyLoaded=key;this.tierListStorageRaw=STORAGE.read(key).raw;return true},
    updateTierListName(name){const list=this.activeTierList();if(!list)return;list.name=name;this.persistTierLists();this.populateTierFilters()},
    newTierList(){if(this.tierListStorageBlocked)return;const l={id:this.createTierListId(),name:'',tiers:Object.fromEntries(this.tierNames.map(t=>[t,[]])),filters:this.defaultTierListFilters()};this.tierLists.push(l);this.activeTierListId=l.id;this.tierListFilters=l.filters;if(!this.persistTierLists())return;if(!STORAGE.set(this.activeTierListStorageKey(),l.id))this.setStatus('Could not save the selected tier list.','error');this.populateTierFilters();this.loadActiveTierListFilters();this.renderTierList();document.getElementById('tierListName').focus()},
    deleteTierList(){if(this.tierListStorageBlocked||!this.activeTierListId)return;const previous=this.tierLists,previousActiveId=this.activeTierListId;this.tierLists=this.tierLists.filter(x=>x.id!==this.activeTierListId);this.activeTierListId=this.tierLists[0]?.id||null;if(!this.persistTierLists()){if(!this.tierListStorageBlocked){this.tierLists=previous;this.activeTierListId=previousActiveId}return}if(!STORAGE.set(this.activeTierListStorageKey(),this.activeTierListId))this.setStatus('Could not save the selected tier list.','error');this.populateTierFilters();this.loadActiveTierListFilters();this.renderTierList()},
    sortTierListByType(){const list=this.activeTierList();if(!list||this.tierListStorageBlocked)return;const typeOrder={'heavyTank':0,'Heavy Tank':0,'mediumTank':1,'Medium Tank':1,'AT-SPG':2,'Tank Destroyer':2,'lightTank':3,'Light Tank':3,'SPG':4,'Artillery':4},dict=DB.getTanksDict();this.tierNames.forEach(tier=>{list.tiers[tier]=list.tiers[tier].map((tankId,index)=>({tankId,index,rank:typeOrder[dict[tankId]?.type]??99})).sort((a,b)=>a.rank-b.rank||a.index-b.index).map(item=>item.tankId)});if(this.persistTierLists())this.renderTierList()},
    selectTierList(id){if(!this.tierLists.some(list=>list.id===id))return;this.activeTierListId=id;STORAGE.set(this.activeTierListStorageKey(),id);this.loadActiveTierListFilters();this.renderTierList()},
    populateTierFilters(){const input=document.getElementById('tierListName');const active=this.activeTierList();input.value=active?.name||'';input.disabled=!active;this.showTierListOptions(input.value,false)},
    showTierListOptions(query='',open=true){const input=document.getElementById('tierListName'),options=document.getElementById('tierListOptions'),toggle=document.getElementById('tierListOptionsToggle'),needle=String(query||'').trim().toLowerCase(),matches=this.tierLists.filter(list=>(list.name||'Untitled List').toLowerCase().includes(needle)),counts=new Map();options.innerHTML=matches.map(list=>{const name=list.name||'Untitled List',number=(counts.get(name)||0)+1;counts.set(name,number);const duplicate=this.tierLists.filter(item=>(item.name||'Untitled List')===name).length>1;return '<button type="button" class="tierlist-name-option'+(list.id===this.activeTierListId?' active':'')+'" role="option" aria-selected="'+(list.id===this.activeTierListId)+'" data-tier-list-id="'+this.escapeTierText(list.id)+'">'+this.escapeTierText(name)+(duplicate?' ('+number+')':'')+'</button>'}).join('');options.hidden=!open||!matches.length;input.setAttribute('aria-expanded',String(!options.hidden));toggle.setAttribute('aria-expanded',String(!options.hidden))},
    hideTierListOptions(){const options=document.getElementById('tierListOptions'),input=document.getElementById('tierListName'),toggle=document.getElementById('tierListOptionsToggle');if(!options||!input||!toggle)return;options.hidden=true;input.setAttribute('aria-expanded','false');toggle.setAttribute('aria-expanded','false')},
    escapeTierText(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))},
    tierTankCard(t,row,tanksDict){const[id,b,w]=row,d=tanksDict[id]||{},n=d.name||'Tank '+id,vehicleTier=CONFIG.TIER_MAP[d.tier]||d.tier||'?',moe=Number(row[10])||0,winRate=b?(w/b*100):0,avgDamage=b?(Number(row[3])||0)/b:0,typeColor=d.is_premium?'#e9b949':'#8b949e',moeLines=moe>0?'<div class="moe-line"></div>'.repeat(moe):'<span class="moe-empty">-</span>';return '<article class="tier-tank-card" draggable="true" data-tank="'+id+'"><img class="tier-tank-icon" src="'+(d.image_big_url||d.image_url||'')+'" alt="Tank icon: '+this.escapeTierText(n)+'" onerror="this.style.display=\'none\'"><div class="tier-tank-heading '+(d.is_premium?'premium-tank-heading':'')+'"><span class="tier-tank-vehicle-tier">'+this.escapeTierText(vehicleTier)+'</span><span class="tier-tank-type">'+this.typeSvg(d.type,typeColor)+'</span><span class="tier-tank-name">'+this.escapeTierText(n)+'</span></div><div class="tier-tank-card-stats"><div class="wr-bar"><div class="wr-fill" style="width:'+winRate+'%;background:'+getWn8Color(Math.round(winRate*40))+'"></div><div class="wr-text"><span class="wr-label">WR:</span>&nbsp;<span class="wr-value">'+winRate.toFixed(1)+'%</span></div></div><div class="tier-tank-detail-card tier-tank-avg-dmg"><span class="tier-tank-stat-title">AVG. DMG:&nbsp;</span><span class="tier-tank-stat-value">'+Math.round(avgDamage).toLocaleString('en-US')+'</span></div><div class="tier-tank-card-stat-row"><div class="tier-tank-detail-card"><div class="tier-tank-stat-title">Battles</div><div class="tier-tank-stat-value">'+b+'</div></div><div class="tier-tank-detail-card"><div class="tier-tank-stat-title">MoE</div><div class="moe-lines moe-'+moe+'">'+moeLines+'</div></div></div></div></article>'},
    renderTierList() {
        const list=this.activeTierList();
        if(!list){document.getElementById('tierListName').value='';document.getElementById('tierListName').disabled=true;document.getElementById('tierListNew').disabled=this.tierListStorageBlocked;document.getElementById('tierListSort').disabled=true;document.getElementById('tierTankPicker').innerHTML='<div class="tierlist-empty">'+(this.tierListStorageBlocked?'Saved tier list data was preserved, but could not be opened. Check the status message above.':'Create a tier list to get started.')+'</div>';document.getElementById('tierListBoard').innerHTML='';document.getElementById('tierListDelete').disabled=true;return;}
        document.getElementById('tierListNew').disabled=false;
        document.getElementById('tierListSort').disabled=this.tierListStorageBlocked;
        document.getElementById('tierListName').disabled=false;document.getElementById('tierListDelete').disabled=false;
        document.getElementById('tierListName').value=list.name||'';
        const rows=this.currentAccountId?DB.getAllPlayerTanks(this.currentAccountId):[];
        const dict=DB.getTanksDict(), assigned=new Set(Object.values(list.tiers).flat().map(Number));
        const f=this.tierListFilters, typeCodes=f.types.map(type=>CONFIG.TYPE_MAP_REVERSE[type]||type), nationCodes=f.nations.map(nation=>nation.toLowerCase());
        const matches=rows.filter(row=>{
            const tankId=row[0], tank=dict[tankId]||{}, name=(tank.name||'').toLowerCase();
            const tier=CONFIG.TIER_MAP[tank.tier]||tank.tier;
            if(assigned.has(Number(tankId))) return false;
            if(f.search&&!name.includes(f.search.trim().toLowerCase())) return false;
            if(f.tiers.length&&!f.tiers.includes(tier)) return false;
            if(f.types.length&&!typeCodes.includes(tank.type)) return false;
            if(f.nations.length&&!nationCodes.includes((tank.nation||'').toLowerCase())) return false;
            if(f.premium==='yes'&&tank.is_premium!==true) return false;
            if(f.premium==='no'&&tank.is_premium!==false) return false;
            if(f.favOnly&&!row[9]) return false;
            if(f.minBattles>0&&row[1]<f.minBattles) return false;
            if(f.maxBattles>0&&row[1]>f.maxBattles) return false;
            return true;
        });
        matches.sort((a,b)=>this.tierListSortDirection==='desc'?(Number(b[1])||0)-(Number(a[1])||0):(Number(a[1])||0)-(Number(b[1])||0));
        const picker=document.getElementById('tierTankPicker');
        picker.innerHTML=matches.length?matches.map(row=>this.tierTankCard('',row,dict)).join(''):'<div class="tierlist-empty">'+(rows.length?'No tanks match the filters.':'Sync an account to load tanks.')+'</div>';
        document.getElementById('tierListBoard').innerHTML=this.tierNames.map(tier=>'<section class="tier-row tier-row-'+tier.toLowerCase()+'" data-drop-tier="'+tier+'"><h2>'+tier+'</h2><div class="tier-row-cards">'+(list.tiers[tier]||[]).map(id=>{const row=rows.find(item=>Number(item[0])===Number(id));return row?this.tierTankCard(tier,row,dict):''}).join('')+'</div></section>').join('');
        picker.dataset.dropTier='';
        const renderedAccountId=String(this.currentAccountId||''),renderedListId=String(list.id),renderedStorageKey=this.tierListsStorageKey();
        const zones=[picker,...document.querySelectorAll('.tierlist-drop-target, .tier-row')];
        document.querySelectorAll('.tier-tank-card[draggable="true"]').forEach(card=>{
            card.addEventListener('dragstart',event=>{const sourceTier=card.closest('.tier-row')?.dataset.dropTier||null;const drag={accountId:renderedAccountId,listId:renderedListId,tankId:card.dataset.tank,sourceTier,cardHeight:card.getBoundingClientRect().height};this.activeTierDrag=drag;event.dataTransfer.setData('text/plain',JSON.stringify(drag));event.dataTransfer.effectAllowed='move';card.classList.add('dragging');if(sourceTier)requestAnimationFrame(()=>{if(card.isConnected&&this.activeTierDrag?.tankId===drag.tankId)card.classList.add('drag-source-hidden')})});
            card.addEventListener('dragend',()=>{if(this.activeTierDrag?.listId===renderedListId)this.activeTierDrag=null;this.clearTierDropPreviews();card.classList.remove('dragging','drag-source-hidden')});
        });
        zones.forEach(zone=>{
            zone.addEventListener('dragover',event=>{event.preventDefault();zone.classList.add('drag-over');if(zone.classList.contains('tier-row')){const cards=zone.querySelector('.tier-row-cards'),draggedId=this.activeTierDrag?.tankId;const index=this.tierDropInsertionIndex(cards,event.clientX,event.clientY,draggedId);this.placeTierDropPlaceholder(cards,index,draggedId)}});
            zone.addEventListener('dragleave',event=>{if(!zone.contains(event.relatedTarget))zone.classList.remove('drag-over')});
            zone.addEventListener('drop',event=>{
                event.preventDefault();
                zone.classList.remove('drag-over');
                if(String(this.currentAccountId||'')!==renderedAccountId||String(this.activeTierListId||'')!==renderedListId||this.tierListsStorageKey()!==renderedStorageKey){this.renderTierList();return}
                const activeList=this.activeTierList();
                if(!activeList||String(activeList.id)!==renderedListId)return;
                let dragData;
                try { dragData=JSON.parse(event.dataTransfer.getData('text/plain')); } catch { return; }
                if(dragData.accountId!==renderedAccountId||dragData.listId!==renderedListId)return;
                this.activeTierDrag=null;
                const id=Number(dragData.tankId);
                if(!id)return;
                const targetCards=zone.classList.contains('tier-row')?zone.querySelector('.tier-row-cards'):null;
                const placeholder=targetCards?.querySelector('.tier-drop-placeholder');
                const insertionIndex=placeholder?Number(placeholder.dataset.index):(targetCards?this.tierDropInsertionIndex(targetCards,event.clientX,event.clientY,id):null);
                this.clearTierDropPreviews();
                this.tierNames.forEach(tier=>activeList.tiers[tier]=activeList.tiers[tier].filter(item=>Number(item)!==id));
                const target=zone.dataset.dropTier;
                if(target){
                    if(zone.classList.contains('tier-row')){
                        const destination=activeList.tiers[target],index=Number.isInteger(insertionIndex)?Math.max(0,Math.min(insertionIndex,destination.length)):destination.length;
                        destination.splice(index,0,id);
                    }else activeList.tiers[target].push(id);
                }

                if(zone.classList.contains('tierlist-drop-target')&&target){
                    const card=document.querySelector('.tier-tank-card.dragging')||document.querySelector(`.tier-tank-card[data-tank="${id}"]`);
                    const targetRowCards=document.querySelector(`.tier-row[data-drop-tier="${target}"] .tier-row-cards`);
                    if(card&&targetRowCards){targetRowCards.appendChild(card);card.classList.remove('dragging','drag-source-hidden');this.persistTierLists();return;}
                }
                this.persistTierLists();
                this.renderTierList();
            });
        });
    },
    async restoreLastPlayer() {
        await DB.init();
        const last = DB.getLastPlayer();
        if (last) {
            const [accountId, nickname] = last;
            this.currentAccountId = accountId;
            this.currentNickname = nickname;
            document.getElementById('nickInput').value = nickname;
            document.getElementById('dashNickname').textContent = nickname;
            this.loadTankTable();
            this.updateDashboard();
            this.updateSessionView();
        }
    },

    async handleSync(nick) {
        console.log('[UI] handleSync:', nick);
        if (!nick.trim()) return;
        if (!DB.getApiKey()) {
            this.setStatus('Set API key in settings', 'error');
            return;
        }

        this.setStatus('Synchronizing...');
        document.getElementById('syncBtn').disabled = true;

        try {
            let accountId, nickname;
            const existing = this.getPlayerByNick(nick);
            if (existing) {
                accountId = existing.account_id;
                nickname = existing.nickname;
            } else {
                const res = await API.searchPlayer(nick);
                accountId = res.accountId;
                nickname = res.nickname;
            }

            const result = await API.syncPlayer(accountId, nickname);
            this.currentAccountId = result.account_id;
            this.currentNickname = result.nickname;

            if (!document.getElementById('nickInput').value) {
                document.getElementById('nickInput').value = nickname;
            }
            document.getElementById('dashNickname').textContent = nickname;

            this.updateDashboard(result);
            this.loadTankTable();
            this.updateSessionView();
            if (document.getElementById('page-tier-list').classList.contains('active')) await this.initTierLists();
            this.setStatus(`Logged in: ${nickname}`);
        } catch (e) {
            this.setStatus(`Error: ${e.message}`, 'error');
        } finally {
            document.getElementById('syncBtn').disabled = false;
        }
    },

    getPlayerByNick(nick) {
        const players = DB.getPlayers();
        for (const [id, p] of Object.entries(players)) {
            if (p.nickname === nick) return { account_id: id, nickname: p.nickname };
        }
        return null;
    },

    deletePlayer(accountId) {
        const players = DB.getPlayers();
        const p = players[accountId];
        if (!p) return;
        const nickname = p.nickname;
        if (!confirm(`Are you sure you want to delete player '${nickname}' and all their data?`)) return;

        DB.deletePlayer(accountId);

        this.currentAccountId = null;
        this.currentNickname = null;
        document.getElementById('nickInput').value = '';
        document.getElementById('dashNickname').textContent = '-';
        document.getElementById('dashNickname').style.color = '';
        document.getElementById('valWtr').textContent = '-';
        document.getElementById('valBattles').textContent = '-';
        document.getElementById('valWn8').textContent = '-';
        document.getElementById('wn8Class').textContent = '-';
        document.getElementById('valWinrate').textContent = '-';
        document.getElementById('winRateMeter').style.width = '0%';
        document.getElementById('valAvgDamage').textContent = '-';
        document.getElementById('valSurvival').textContent = '-';
        document.getElementById('valAvgXp').textContent = '-';
        document.getElementById('valAccuracy').textContent = '-';
        document.getElementById('valFragsPerBattle').textContent = '-';
        document.getElementById('valMaxDmg').textContent = '-';
        document.getElementById('subMaxDmg').textContent = '';
        document.getElementById('valMaxFrags').textContent = '-';
        document.getElementById('subMaxFrags').textContent = '';
        document.getElementById('valMaxXp').textContent = '-';
        document.getElementById('subMaxXp').textContent = '';
        document.getElementById('dashboardSessionContent').innerHTML = '<span class="dashboard-session-empty">Sync again after playing to see how your stats changed.</span>';
        document.getElementById('dashboardTankHighlights').innerHTML = '<div class="dashboard-session-empty">Sync your account to discover your standout tanks.</div>';
        document.getElementById('tankTableBody').innerHTML = '';
        document.getElementById('sessionSummary').textContent = 'No session data';
        document.getElementById('sessionHistory').innerHTML = '';
        this.setStatus(`Player ${nickname} deleted`);
        this.renderProfilesList();
    },

    setStatus(msg, type = 'info') {
        const el = document.getElementById('statusLabel');
        el.textContent = `Status: ${msg}`;
        el.style.color = type === 'error' ? '#f85149' : type === 'success' ? '#3fb950' : '#8b949e';
    },

    renderProfilesList() {
        const container = document.getElementById('profilesList');
        const players = DB.getPlayers();
        const entries = Object.entries(players);

        if (entries.length === 0) {
            container.innerHTML = '<p class="setting-hint">No synchronized profiles.</p>';
            return;
        }

        const rows = entries.map(([accountId, p]) => {
            const isActive = accountId === this.currentAccountId ? ' (active)' : '';
            return `
                <div class="profile-entry">
                    <span class="profile-nick" data-account="${accountId}" style="cursor:pointer">${p.nickname}${isActive}</span>
                    <span class="profile-id">ID: ${accountId}</span>
                    <button class="setting-btn danger profile-delete-btn" data-account="${accountId}" title="Delete player and all data">Delete</button>
                </div>
            `;
        }).join('');

        container.innerHTML = `${rows}`;

        document.querySelectorAll('.profile-delete-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.deletePlayer(btn.dataset.account);
            });
        });

        document.querySelectorAll('.profile-nick').forEach(span => {
            span.addEventListener('click', () => {
                this.switchPlayer(span.dataset.account);
            });
        });
    },

    initChooseTank() {
        const tiersContainer = document.getElementById('chooseTiers');
        const typesContainer = document.getElementById('chooseTypes');
        const nationsContainer = document.getElementById('chooseNations');

        this.buildCheckableCombo('chooseTiers', ['All Tiers', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']);
        this.buildCheckableCombo('chooseTypes', ['All Types', 'Light Tank', 'Medium Tank', 'Heavy Tank', 'Tank Destroyer', 'Artillery']);
        this.buildCheckableCombo('chooseNations', ['All Nations', 'USA', 'USSR', 'UK', 'Germany', 'France', 'Japan', 'China', 'Poland', 'Sweden', 'Italy', 'Czech', 'Norway']);

        this.loadChooseFilters();
    },

    onChooseComboChange(id, key) {
        const container = document.getElementById(id);
        const val = container.querySelector('input[type="text"]').dataset.checked;
        if (val === 'all' || val === 'none') {
            this.chooseFilters[key] = [];
        } else {
            this.chooseFilters[key] = Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map(cb => cb.value);
        }
        this.saveChooseFilters();
    },

    async chooseRandomTank() {
        if (!this.currentAccountId) return;

        const btn = document.getElementById('chooseRandomBtn');
        const result = document.getElementById('chooseResult');
        const resultContainer = document.getElementById('chooseResult');

        btn.classList.add('loading');
        btn.disabled = true;

        try {
            const rows = DB.getAllPlayerTanks(this.currentAccountId);
            const tanksDict = DB.getTanksDict();
            const expectedValues = await loadExpectedValues();

            const typeFilterMapped = this.chooseFilters.types.map(t => CONFIG.TYPE_MAP_REVERSE[t] || t);
            const nationFilterMapped = this.chooseFilters.nations.map(n => n.toLowerCase());

            const filtered = rows.filter(row => {
                const tankId = row[0];
                const dict = tanksDict[tankId];
                if (!dict) return false;

                if (this.chooseFilters.tiers.length > 0 && this.chooseFilters.tiers.length < 11) {
                    if (!this.chooseFilters.tiers.includes(CONFIG.TIER_MAP[dict.tier])) return false;
                }
                if (this.chooseFilters.types.length > 0 && this.chooseFilters.types.length < 5) {
                    if (!typeFilterMapped.includes(dict.type)) return false;
                }
                if (this.chooseFilters.nations.length > 0 && this.chooseFilters.nations.length < CONFIG.NATION_LIST.length) {
                    if (!nationFilterMapped.includes(dict.nation?.toLowerCase())) return false;
                }
                if (this.chooseFilters.favOnly && row[9] !== 1) return false;
                if (this.chooseFilters.minBattles > 0 && row[1] < this.chooseFilters.minBattles) return false;
                if (this.chooseFilters.maxBattles > 0 && row[1] > this.chooseFilters.maxBattles) return false;
                return true;
            });

            if (filtered.length === 0) {
                resultContainer.innerHTML = '<div class="choose-tank-no-result">No tanks match the filters.</div>';
                resultContainer.className = 'choose-tank-result visible';
                return;
            }

            const randomRow = filtered[Math.floor(Math.random() * filtered.length)];
            const [tankId, battles, wins, damage, frags, spotted, defPts, funRating, compRating, isFavourite, moe] = randomRow;
            const dict = tanksDict[tankId] || {};
            const name = dict.name || `Tank ${tankId}`;
            const tier = CONFIG.TIER_MAP[dict.tier] || dict.tier || '?';
            const imageUrl = dict.image_big_url || dict.image_url || '';

            const winRate = battles > 0 ? (wins / battles * 100) : 0;
            const avgDmg = battles > 0 ? (damage / battles) : 0;
            const tankWn8 = calculateTankWn8(tankId, battles, wins, damage, frags, spotted, defPts, expectedValues);
            const moeLines = moe > 0 ? '<div class="moe-line"></div>'.repeat(moe) : '<span class="moe-empty">-</span>';

            resultContainer.innerHTML = `
                <div class="choose-tank-tank-info">
                    <img src="${imageUrl}" class="choose-tank-tank-icon" alt="${name}" onerror="this.style.display='none'">
                    <div class="tier-tank-heading choose-tank-tank-heading ${dict.is_premium ? 'premium-tank-heading' : ''}">
                        <span class="tier-tank-vehicle-tier">${tier}</span>
                        <span class="tier-tank-type">${this.typeSvg(dict.type, dict.is_premium ? '#e9b949' : '#8b949e')}</span>
                        <span class="tier-tank-name">${name}</span>
                    </div>
                </div>
                <div class="tier-tank-card-stats choose-tank-card-stats">
                    <div class="wr-bar"><div class="wr-fill" style="width:${winRate}%;background:${getWn8Color(Math.round(winRate * 40))}"></div><div class="wr-text">WR ${winRate.toFixed(1)}%</div></div>
                    <div class="tier-tank-card-stat-row">
                        <div class="tier-tank-detail-card"><div class="tier-tank-stat-title">Battles</div><div class="tier-tank-stat-value">${battles}</div></div>
                        <div class="tier-tank-detail-card"><div class="tier-tank-stat-title">WN8</div><div class="tier-tank-stat-value" style="color:${getWn8Color(tankWn8 >= 0 ? tankWn8 : 0)}">${tankWn8 >= 0 ? tankWn8 : '-'}</div></div>
                    </div>
                    <div class="tier-tank-card-stat-row">
                        <div class="tier-tank-detail-card"><div class="tier-tank-stat-title">Avg DMG</div><div class="tier-tank-stat-value">${avgDmg.toFixed(0)}</div></div>
                        <div class="tier-tank-detail-card"><div class="tier-tank-stat-title">MoE</div><div class="moe-lines moe-${moe}">${moeLines}</div></div>
                    </div>
                </div>
            `;
            resultContainer.className = 'choose-tank-result visible';
        } catch (e) {
            console.error('chooseRandomTank error:', e);
            resultContainer.innerHTML = '<div class="choose-tank-no-result">Error while picking a random tank.</div>';
            resultContainer.className = 'choose-tank-result visible';
        } finally {
            btn.classList.remove('loading');
            btn.disabled = false;
        }
    },

    async switchPlayer(accountId) {
        const players = DB.getPlayers();
        const p = players[accountId];
        if (!p) return;

        this.currentAccountId = accountId;
        this.currentNickname = p.nickname;
        document.getElementById('nickInput').value = p.nickname;
        document.getElementById('dashNickname').textContent = p.nickname;

        // zapisz jako ostatnio uĹĽywanego gracza
        STORAGE.set(CONFIG.KEYS.LAST_PLAYER, accountId);

        this.seenTankIds = DB.getSeenTankIds(accountId);
        this.loadTankTable();
        this.updateDashboard();
        this.updateSessionView();
        this.setStatus(`Switched to player ${p.nickname}`);

        // przejdĹş na zakĹ‚adkÄ™ tanks ĹĽeby zobaczyÄ‡ dane
        this.switchPage('tanks');

        this.renderProfilesList();
    },

    updateDashboard(data = null) {
        if (!this.currentAccountId) return;
        if (!data) {
            const last = DB.getLastPlayer();
            if (!last) return;
            const tanksDict = DB.getTanksDict();
            const dmgTankId = last[4] || 0;
            const fragsTankId = last[6] || 0;
            const xpTankId = last[8] || 0;
            const dmgTankName = dmgTankId ? (tanksDict[dmgTankId]?.name || `Tank ${dmgTankId}`) : '-';
            const fragsTankName = fragsTankId ? (tanksDict[fragsTankId]?.name || `Tank ${fragsTankId}`) : '-';
            const dmgTankImage = dmgTankId ? tanksDict[dmgTankId]?.image_big_url || tanksDict[dmgTankId]?.image_url || '' : '';
            const fragsTankImage = fragsTankId ? tanksDict[fragsTankId]?.image_big_url || tanksDict[fragsTankId]?.image_url || '' : '';
            const xpTankName = xpTankId ? (tanksDict[xpTankId]?.name || `Tank ${xpTankId}`) : '-';
            const xpTankImage = xpTankId ? tanksDict[xpTankId]?.image_big_url || tanksDict[xpTankId]?.image_url || '' : '';
            const tankRows = DB.getAllPlayerTanks(this.currentAccountId);
            const tankTotals = tankRows.reduce((totals, row) => ({
                battles: totals.battles + (Number(row[1]) || 0),
                wins: totals.wins + (Number(row[2]) || 0),
                damage_dealt: totals.damage_dealt + (Number(row[3]) || 0),
                frags: totals.frags + (Number(row[4]) || 0)
            }), { battles: 0, wins: 0, damage_dealt: 0, frags: 0 });
            const dashboardStats = { ...tankTotals, ...(last[9] || {}) };
            data = {
                nickname: this.currentNickname,
                wtr: last[2] || 0,
                battles: dashboardStats.battles || 0,
                wn8: 0,
                win_rate: dashboardStats.battles ? (dashboardStats.wins || 0) / dashboardStats.battles * 100 : 0,
                max_damage: last[3] || 0,
                max_damage_tank: dmgTankName,
                max_damage_tank_image: dmgTankImage,
                max_frags: last[5] || 0,
                max_frags_tank: fragsTankName,
                max_frags_tank_image: fragsTankImage,
                max_xp: last[7] || 0,
                max_xp_tank: xpTankName,
                max_xp_tank_image: xpTankImage,
                dashboard_stats: dashboardStats
            };
            const snap = DB.getLatestSnapshot(this.currentAccountId);
            if (snap) {
                data.battles = snap.total_battles;
                data.win_rate = snap.total_battles > 0 ? (snap.total_wins / snap.total_battles * 100) : 0;
                data.wn8 = snap.total_wn8;
            }
        }

        const stats = data.info_data || data.dashboard_stats || {};
        const battles = Number(data.total_battles ?? data.battles ?? stats.battles) || 0;
        const wins = Number(data.total_wins ?? stats.wins) || 0;
        const winRate = battles ? (Number(data.win_rate ?? (wins / battles * 100)) || 0) : 0;
        const displayedWn8 = Number(data.wn8 ?? data.global_wn8) || 0;
        const statValue = (value, decimals = 0) => Number(value) > 0 ? new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value) : '-';
        const setTankRecord = (valueId, subId, value, tankName, image) => {
            document.getElementById(valueId).textContent = statValue(value);
            document.getElementById(subId).innerHTML = image
                ? `<img src="${image}" alt="${this.escapeTierText(tankName || 'Tank')}" onerror="this.style.display='none'"><span>${this.escapeTierText(tankName || '-')}</span>`
                : this.escapeTierText(tankName || '-');
        };

        document.getElementById('valWtr').textContent = statValue(data.wtr);
        document.getElementById('valBattles').textContent = statValue(battles);
        document.getElementById('valWn8').textContent = statValue(displayedWn8);
        document.getElementById('valWn8').style.color = getWn8Color(displayedWn8);
        document.getElementById('wn8Class').textContent = getWn8Label(displayedWn8);
        document.getElementById('valWinrate').textContent = battles ? `${winRate.toFixed(2)}%` : '-';
        document.getElementById('winRateMeter').style.width = `${Math.max(0, Math.min(100, winRate))}%`;
        document.getElementById('valAvgDamage').textContent = battles ? statValue((Number(stats.damage_dealt) || 0) / battles) : '-';
        document.getElementById('valSurvival').textContent = battles ? `${((Number(stats.survived_battles) || 0) / battles * 100).toFixed(1)}%` : '-';
        document.getElementById('valAvgXp').textContent = battles ? statValue((Number(stats.xp) || 0) / battles) : '-';
        const accuracy = Number(stats.hits_percents) || (Number(stats.shots) ? (Number(stats.hits) || 0) / Number(stats.shots) * 100 : 0);
        document.getElementById('valAccuracy').textContent = Number(stats.shots) ? `${accuracy.toFixed(1)}%` : '-';
        document.getElementById('valFragsPerBattle').textContent = battles ? (Number(stats.frags) / battles).toFixed(2) : '-';

        setTankRecord('valMaxDmg', 'subMaxDmg', data.max_damage, data.max_damage_tank, data.max_damage_tank_image);
        setTankRecord('valMaxFrags', 'subMaxFrags', data.max_frags, data.max_frags_tank, data.max_frags_tank_image);
        setTankRecord('valMaxXp', 'subMaxXp', data.max_xp, data.max_xp_tank, data.max_xp_tank_image);
        this.renderDashboardSession();
        this.renderDashboardTankHighlights();
    },

    renderDashboardSession() {
        const container = document.getElementById('dashboardSessionContent');
        const snapshots = DB.getSessionSnapshots(this.currentAccountId, 2);
        if (snapshots.length < 2) {
            container.innerHTML = '<span class="dashboard-session-empty">Sync again after playing to see how your stats changed.</span>';
            return;
        }
        const latest = snapshots[0], previous = snapshots[1];
        const battles = Math.max(0, latest[3] - previous[3]);
        const wins = Math.max(0, latest[4] - previous[4]);
        const winRate = battles ? wins / battles * 100 : 0;
        const wn8Change = latest[5] - previous[5];
        const signed = value => `${value > 0 ? '+' : ''}${new Intl.NumberFormat('en-US').format(value)}`;
        const checkedAt = new Date(latest[2]);
        const dateLabel = Number.isNaN(checkedAt.getTime()) ? '' : checkedAt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
        container.innerHTML = `<div class="dashboard-session-stats"><div><strong>${signed(battles)}</strong><span>battles</span></div><div><strong>${battles ? `${winRate.toFixed(1)}%` : '—'}</strong><span>session WR</span></div><div><strong class="${wn8Change >= 0 ? 'is-positive' : 'is-negative'}">${signed(wn8Change)}</strong><span>WN8 change</span></div></div><div class="dashboard-session-date">Snapshot ${this.escapeTierText(dateLabel)}</div>`;
    },

    renderDashboardTankHighlights() {
        const container = document.getElementById('dashboardTankHighlights');
        const rows = this.currentAccountId ? DB.getAllPlayerTanks(this.currentAccountId) : [];
        const pool = rows.filter(row => row[1] >= 50);
        if (!pool.length) {
            container.innerHTML = '<div class="dashboard-session-empty">Play 50 battles on a tank to unlock garage highlights.</div>';
            return;
        }
        const tanks = DB.getTanksDict();
        const definitions = [
            { label: 'Most played', pick: list => [...list].sort((a, b) => b[1] - a[1])[0], metric: row => `${new Intl.NumberFormat('en-US').format(row[1])} battles` },
            { label: 'Reliable Damage Dealer', pick: list => [...list].sort((a, b) => (b[3] / b[1]) - (a[3] / a[1]))[0], metric: row => `${Math.round(row[3] / row[1]).toLocaleString('en-US')} avg. damage` },
            { label: 'Battle Impact', pick: list => [...list].sort((a, b) => (b[2] / b[1]) - (a[2] / a[1]))[0], metric: row => `${(row[2] / row[1] * 100).toFixed(1)}% win rate` }
        ];
        container.innerHTML = definitions.map(definition => {
            const row = definition.pick(pool);
            const tank = tanks[row[0]] || {};
            const name = this.escapeTierText(tank.name || `Tank ${row[0]}`);
            const image = tank.image_big_url || tank.image_url || '';
            return `<article class="dashboard-tank-card"><div class="dashboard-tank-stat"><span class="dashboard-tank-label">${definition.label}</span><strong class="dashboard-tank-metric">${definition.metric(row)}</strong></div><div class="dashboard-tank-visual">${image ? `<img src="${image}" alt="" onerror="this.style.display='none'">` : ''}<span>${name}</span></div></article>`;
        }).join('');
    },

    ratingColor(rating) {
        return ['#3d444d', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#a855f7'][Math.max(0, Math.min(5, Number(rating) || 0))];
    },

    typeSvg(t, color = '#8b949e') {
        const c = color;
        const svg = (body) =>
            `<svg viewBox="0 0 17 17" width="17" height="17" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
        const R2 = Math.SQRT2;
        const f = (n) => +n.toFixed(3);

        // Romb o szerokoĹ›ci W (przekÄ…tna), podzielony na n rĂłwnych pasĂłw
        // (obrĂłconych prostokÄ…tĂłw) rĂłwnolegĹ‚ych do lewego gĂłrnego boku.
        const diamond = (n, W, gap) => {
            const s = W / R2;                       // bok rombu
            const w = (s - (n - 1) * gap) / n;      // szerokoĹ›Ä‡ jednego pasa
            // wspĂłĹ‚rzÄ™dne obrĂłcone (u: prawo-dĂłĹ‚, v: prawo-gĂłra) -> ekran
            const P = (u, v) =>
                f(8.5 + (u + v) / R2) + ' ' + f(8.5 + (u - v) / R2);
            let body = '';
            for (let i = 0; i < n; i++) {
                const u0 = -s / 2 + i * (w + gap);
                const u1 = u0 + w;
                body += `<path d="M${P(u0, -s / 2)} L${P(u1, -s / 2)} ` +
                        `L${P(u1, s / 2)} L${P(u0, s / 2)} Z" fill="${c}"/>`;
            }
            return svg(body);
        };

        const GAP = 1.5;

    if (t === 'lightTank')  return diamond(1, 16,        GAP);  // peĹ‚ny romb
    if (t === 'mediumTank') return diamond(2, 16,        GAP);  // 2 pasy
    if (t === 'heavyTank')  return diamond(3, 16,        GAP);  // 3 pasy

    if (t === 'AT-SPG') {
        return svg(`<path d="M2.1 3.4 L14.9 3.4 L8.5 13.6 Z" fill="${c}"/>`);
    }
        if (t === 'SPG') {
            return svg(`<rect x="4" y="4" width="9" height="9" fill="${c}"/>`);
        }
        return svg(`<rect width="17" height="17" fill="${c}"/>`);
    },

    async sortTable(colIdx, forceDir = null) {
        if (!this.currentAccountId) return;

        const lastSort = this._sortState || { col: -1, dir: 'asc' };
        if (forceDir !== null) {
            lastSort.col = colIdx;
            lastSort.dir = forceDir;
        } else if (lastSort.col === colIdx) {
            lastSort.dir = lastSort.dir === 'asc' ? 'desc' : 'asc';
        } else {
            lastSort.col = colIdx;
            lastSort.dir = 'asc';
        }
        this._sortState = lastSort;

        this.updateSortIndicators(colIdx, lastSort.dir);

        const rows = DB.getAllPlayerTanks(this.currentAccountId);
        const expectedValues = await loadExpectedValues();
        const tanksDict = DB.getTanksDict();
        const tbody = document.getElementById('tankTableBody');
        tbody.innerHTML = '';

        const typeFilterMapped = this.filters.types.map(t => CONFIG.TYPE_MAP_REVERSE[t] || t);
        const nationFilterMapped = this.filters.nations.map(n => n.toLowerCase());

        let filtered = rows.filter(row => {
            const tankId = row[0];
            const dict = tanksDict[tankId];
            if (!dict) return false;

            if (this.filters.search && !dict.name?.toLowerCase().includes(this.filters.search.toLowerCase())) return false;
            if (this.filters.tiers.length > 0 && this.filters.tiers.length < 11) {
                const tierVal = CONFIG.TIER_MAP[dict.tier];
                if (!this.filters.tiers.includes(tierVal)) return false;
            }
            if (this.filters.types.length > 0 && this.filters.types.length < 5) {
                if (!typeFilterMapped.includes(dict.type)) return false;
            }
            if (this.filters.nations.length > 0 && this.filters.nations.length < CONFIG.NATION_LIST.length) {
                if (!nationFilterMapped.includes(dict.nation?.toLowerCase())) return false;
            }
            if (this.filters.favOnly && row[9] !== 1) return false;
            if (this.filters.newOnly && this.seenTankIds && this.seenTankIds.has(tankId)) return false;
            if (this.filters.minBattles > 0 && row[1] < this.filters.minBattles) return false;
            if (this.filters.maxBattles > 0 && row[1] > this.filters.maxBattles) return false;
            return true;
        });

        const getSortValue = (row) => {
            const tankId = row[0];
            const dict = tanksDict[tankId] || {};
            switch (colIdx) {
                case 1: return row[9];
                case 2: return row[10];
                case 3: return dict.nation || '';
                case 4: return dict.type || '';
                case 5: return CONFIG.TIER_MAP[dict.tier] || dict.tier || '';
                case 6: return dict.name || `Tank ${tankId}`;
                case 7: return row[1];
                case 8: return row[1] > 0 ? row[2] / row[1] * 100 : 0;
                case 9: return calculateTankWn8(tankId, row[1], row[2], row[3], row[4], row[5], row[6], expectedValues);
                case 10: return row[1] > 0 ? row[3] / row[1] : 0;
                case 11: return row[1] > 0 ? row[4] / row[1] : 0;
                case 12: return row[7];
                case 13: return row[8];
                default: return 0;
            }
        };

        const numericCols = [1, 2, 7, 8, 9, 10, 11, 12, 13];

        filtered.sort((a, b) => {
            let av = getSortValue(a);
            let bv = getSortValue(b);

            if (numericCols.includes(colIdx)) {
                av = parseFloat(av) || 0;
                bv = parseFloat(bv) || 0;
            }

            if (av < bv) return lastSort.dir === 'asc' ? -1 : 1;
            if (av > bv) return lastSort.dir === 'asc' ? 1 : -1;
            return 0;
        });

        for (const row of filtered) {
            const [tankId, battles, wins, damage, frags, spotted, defPts, funRating, compRating, isFavourite, moe] = row;
            const dict = tanksDict[tankId] || {};
            const name = dict.name || `Tank ${tankId}`;
            const tier = CONFIG.TIER_MAP[dict.tier] || dict.tier || '?';
            const type = dict.type || '?';
            const nation = dict.nation || '?';
            const imageUrl = dict.image_url || '';

            const winRate = battles > 0 ? (wins / battles * 100) : 0;
            const avgDmg = battles > 0 ? (damage / battles) : 0;
            const avgFrags = battles > 0 ? (frags / battles) : 0;
            const tankWn8 = calculateTankWn8(tankId, battles, wins, damage, frags, spotted, defPts, expectedValues);

            const tr = document.createElement('tr');
            const moeLines = moe > 0 ? '<div class="moe-line"></div>'.repeat(moe) : '';
            tr.innerHTML = `
                <td style="display:none">${tankId}</td>
                <td><input type="checkbox" class="fav-checkbox" ${isFavourite ? 'checked' : ''} data-tank="${tankId}"></td>
                <td><div class="moe-lines moe-${moe}">${moeLines}</div></td>
                <td><img src="assets/nations/${nation.toLowerCase()}.png" class="nation-flag" alt="${nation}" onerror="this.style.display='none';this.nextElementSibling.style.display='inline'"><span style="font-size:11px;display:none">${nation.substring(0,3).toUpperCase()}</span></td>
                <td><div class="type-shape">${this.typeSvg(type, dict.is_premium ? '#e9b949' : '#8b949e')}</div></td>
                    <td><span class="${dict.is_premium ? 'premium-tank-label' : ''}">${tier}</span></td>
                <td><div class="tank-cell"><img src="${imageUrl}" class="tank-icon" alt="${name}" onerror="this.style.display='none'"><span class="tank-name ${dict.is_premium ? 'premium-tank-label' : ''}">${name}</span></div></td>
                <td>${battles}</td>
                <td><div class="wr-bar"><div class="wr-fill" style="width:${winRate}%;background:${getWn8Color(Math.round(winRate * 40))}"></div><div class="wr-text">${winRate.toFixed(1)}%</div></div></td>
                <td><div class="wn8-badge" style="background:${tankWn8 >= 0 ? getWn8Color(tankWn8) : '#3d444d'};color:white">${tankWn8 >= 0 ? tankWn8 : '-'}</div></td>
                <td>${avgDmg.toFixed(0)}</td>
                <td>${avgFrags.toFixed(2)}</td>
                <td><div class="stars" data-tank="${tankId}" data-col="fun" data-rating="${funRating}" style="--star-color:${this.ratingColor(funRating)}">${'★'.repeat(funRating).replace(/★/g, '<span class="star active">★</span>')}${'☆'.repeat(5 - funRating).replace(/☆/g, '<span class="star">☆</span>')}</div></td>
                <td><div class="stars" data-tank="${tankId}" data-col="comp" data-rating="${compRating}" style="--star-color:${this.ratingColor(compRating)}">${'★'.repeat(compRating).replace(/★/g, '<span class="star active">★</span>')}${'☆'.repeat(5 - compRating).replace(/☆/g, '<span class="star">☆</span>')}</div></td>
            `;
            tbody.appendChild(tr);
        }

        this.bindTableEvents();
    },

    updateSortIndicators(colIdx, dir) {
        document.querySelectorAll('.sort-dir').forEach(el => el.textContent = '');
        const dirEl = document.getElementById(`sort-dir-${colIdx}`);
        if (dirEl) dirEl.textContent = dir === 'asc' ? '▲' : '▼';
        dirEl.className = `sort-dir ${dir}`;
    },

    bindTableEvents() {
        document.querySelectorAll('.fav-checkbox').forEach(cb => {
            cb.addEventListener('change', (e) => {
                const tankId = parseInt(e.target.dataset.tank);
                DB.updateFavourite(this.currentAccountId, tankId, e.target.checked ? 1 : 0);
            });
        });

    },

    async loadTankTable() {
        if (!this.currentAccountId) return;
        await this.sortTable(7, 'desc');
    },

    updateSessionView() {
        if (!this.currentAccountId) return;
        const snaps = DB.getSessionSnapshots(this.currentAccountId);
        const container = document.getElementById('sessionHistory');
        container.innerHTML = '';

        if (!snaps.length) {
            document.getElementById('sessionSummary').textContent = 'No session data';
            return;
        }

        const last = snaps[0];
        const curr = { battles: last[3], wins: last[4], wn8: last[5] };
        const prev = snaps[1];

        let summary = 'No previous session data.';
        if (prev) {
            const dBattles = curr.battles - prev[3];
            const lastWr = prev[3] > 0 ? (prev[4] / prev[3] * 100) : 0;
            const currWr = curr.battles > 0 ? (curr.wins / curr.battles * 100) : 0;
            const dWr = currWr - lastWr;
            const dWn8 = curr.wn8 - prev[5];
            summary = `Battles: ${dBattles >= 0 ? '+' : ''}${dBattles} | Win Rate: ${dWr >= 0 ? '+' : ''}${dWr.toFixed(2)}% | WN8: ${dWn8 >= 0 ? '+' : ''}${dWn8}`;
            const summaryEl = document.getElementById('sessionSummary');
            summaryEl.textContent = summary;
            summaryEl.style.color = dWn8 > 0 ? '#3fb950' : dWn8 < 0 ? '#f85149' : '#e6edf3';
        } else {
            document.getElementById('sessionSummary').textContent = summary;
            document.getElementById('sessionSummary').style.color = '#e6edf3';
        }

        snaps.forEach(snap => {
            const card = document.createElement('div');
            card.className = 'session-card';
            const ts = new Date(snap[2]).toLocaleString('en-US');
            const wr = snap[3] > 0 ? (snap[4] / snap[3] * 100) : 0;
            card.innerHTML = `<strong>Profile:</strong> ${this.currentNickname} | <strong>Date:</strong> ${ts} | <strong>Battles:</strong> ${snap[3]} | <strong>WN8:</strong> ${snap[5]} | <strong>WR:</strong> ${wr.toFixed(2)}%`;
            container.appendChild(card);
        });
    }
};

window.UI = UI;
