(function initializeBudgetFilter(global) {
  'use strict';

  const SCREEN_CONFIGS = Object.freeze({
    restaurants: {
      title: 'Meal Budget',
      unitLabel: 'per meal / person',
      min: 0,
      max: 150,
      step: 5,
      defaultMax: 150,
      shortcuts: [25, 45, 75, 100, 150]
    },
    supermarkets: {
      title: 'Grocery Basket Budget',
      unitLabel: 'per basket',
      min: 0,
      max: 300,
      step: 10,
      defaultMax: 300,
      shortcuts: [50, 100, 150, 200, 300]
    },
    malls: {
      title: 'Shopping Budget',
      unitLabel: 'per visit',
      min: 0,
      max: 500,
      step: 25,
      defaultMax: 500,
      shortcuts: [100, 200, 350, 500]
    },
    nightlife: {
      title: 'Nightlife Budget',
      unitLabel: 'per person',
      min: 0,
      max: 200,
      step: 10,
      defaultMax: 200,
      shortcuts: [30, 60, 100, 150, 200]
    },
    events: {
      title: 'Event Ticket Budget',
      unitLabel: 'per ticket',
      min: 0,
      max: 300,
      step: 10,
      defaultMax: 300,
      shortcuts: [0, 50, 100, 200, 300]
    },
    transport: {
      title: 'Journey Budget',
      unitLabel: 'per journey',
      min: 0,
      max: 50,
      step: 2,
      defaultMax: 50,
      shortcuts: [5, 10, 20, 35, 50]
    }
  });

  // Transparent mapping from Google Places priceLevel to approximate PLN ceiling
  const GOOGLE_PRICE_TIERS = Object.freeze({
    PRICE_LEVEL_FREE: { ceilPln: 0, label: 'Free (0 PLN)', kind: 'tier' },
    PRICE_LEVEL_INEXPENSIVE: { ceilPln: 35, label: '$ (Google tier: ~0–35 PLN)', kind: 'tier' },
    PRICE_LEVEL_MODERATE: { ceilPln: 80, label: '$$ (Google tier: ~35–80 PLN)', kind: 'tier' },
    PRICE_LEVEL_EXPENSIVE: { ceilPln: 150, label: '$$$ (Google tier: ~80–150 PLN)', kind: 'tier' },
    PRICE_LEVEL_VERY_EXPENSIVE: { ceilPln: 300, label: '$$$$ (Google tier: 150+ PLN)', kind: 'tier' }
  });

  function storageKey(screenKey) {
    return `navi_wroclawska_budget_${screenKey}_v1`;
  }

  function loadPersistedState(screenKey, config) {
    const fallback = {
      maxBudget: config.defaultMax,
      includeUnknown: true,
      sortLowestFirst: false
    };
    try {
      const raw = global.localStorage.getItem(storageKey(screenKey));
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      const maxBudget = Number(parsed.maxBudget);
      return {
        maxBudget: Number.isFinite(maxBudget)
          ? Math.min(config.max, Math.max(config.min, maxBudget))
          : config.defaultMax,
        includeUnknown: typeof parsed.includeUnknown === 'boolean' ? parsed.includeUnknown : true,
        sortLowestFirst: typeof parsed.sortLowestFirst === 'boolean' ? parsed.sortLowestFirst : false
      };
    } catch {
      return fallback;
    }
  }

  function savePersistedState(screenKey, state) {
    try {
      global.localStorage.setItem(storageKey(screenKey), JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function parseNumericPln(priceString) {
    const match = String(priceString || '').replace(',', '.').match(/(\d+(?:\.\d+)?)/);
    return match ? Number(match[1]) : null;
  }

  // Resolves verified/reference price or Google Places tier without fabricating prices
  function resolvePlaceBudget(place, enrichment) {
    if (enrichment && Array.isArray(enrichment.menu) && enrichment.menu.length) {
      const nums = enrichment.menu
        .map((m) => parseNumericPln(m.price))
        .filter((n) => Number.isFinite(n));
      if (nums.length) {
        const minMeal = Math.min(...nums);
        return {
          known: true,
          valuePln: minMeal,
          kind: 'reference',
          label: `From ${minMeal.toFixed(0)} PLN (Reference menu)`
        };
      }
    }

    if (place && place.priceLevel && GOOGLE_PRICE_TIERS[place.priceLevel]) {
      const tier = GOOGLE_PRICE_TIERS[place.priceLevel];
      return {
        known: true,
        valuePln: tier.ceilPln,
        kind: tier.kind,
        label: tier.label
      };
    }

    return {
      known: false,
      valuePln: Number.POSITIVE_INFINITY,
      kind: 'unknown',
      label: 'Price unavailable'
    };
  }

  function resolveEventBudget(event) {
    if (event && event.isExplicitlyFree) {
      return { known: true, valuePln: 0, kind: 'verified', label: 'Free admission (0 PLN)' };
    }
    const range = event && event.priceRange;
    if (range && Number.isFinite(range.min)) {
      return {
        known: true,
        valuePln: range.min,
        kind: 'verified',
        label: `From ${range.min} ${range.currency || 'PLN'}`
      };
    }
    return { known: false, valuePln: Number.POSITIVE_INFINITY, kind: 'unknown', label: 'Price unavailable' };
  }

  function matchesBudget(priceInfo, filterState, config) {
    if (!priceInfo || !priceInfo.known) {
      return filterState.includeUnknown;
    }
    // If slider is at max ceiling, include all known prices
    if (filterState.maxBudget >= config.max) return true;
    return priceInfo.valuePln <= filterState.maxBudget;
  }

  function create(options) {
    const screenKey = options.screen || 'restaurants';
    const baseConfig = SCREEN_CONFIGS[screenKey] || SCREEN_CONFIGS.restaurants;
    const config = { ...baseConfig, ...(options.config || {}) };
    const container = typeof options.container === 'string'
      ? document.getElementById(options.container)
      : options.container;
    const onChange = typeof options.onChange === 'function' ? options.onChange : () => {};

    const state = loadPersistedState(screenKey, config);

    function makeEl(tag, className, text) {
      const el = document.createElement(tag);
      if (className) el.className = className;
      if (text !== undefined) el.textContent = text;
      return el;
    }

    let rangeInput;
    let numInput;
    let unknownCheck;
    let sortCheck;
    let summaryText;
    let shortcutButtons = [];

    function syncUi() {
      const pct = ((state.maxBudget - config.min) / (config.max - config.min || 1)) * 100;
      if (rangeInput) {
        rangeInput.value = String(state.maxBudget);
        rangeInput.style.setProperty('--budget-pct', `${pct}%`);
      }
      if (numInput) numInput.value = String(state.maxBudget);
      if (unknownCheck) unknownCheck.checked = state.includeUnknown;
      if (sortCheck) sortCheck.checked = state.sortLowestFirst;
      if (summaryText) {
        summaryText.textContent = state.maxBudget >= config.max
          ? `Up to ${config.max} PLN+ (${config.unitLabel})`
          : `Max ${state.maxBudget} PLN ${config.unitLabel}`;
      }
      shortcutButtons.forEach((btn) => {
        const val = Number(btn.dataset.budgetShortcut);
        btn.setAttribute('aria-pressed', val === state.maxBudget ? 'true' : 'false');
      });
    }

    function commitChange() {
      savePersistedState(screenKey, state);
      syncUi();
      onChange({ ...state }, config);
    }

    if (container) {
      container.replaceChildren();
      const bar = makeEl('div', 'budget-filter-bar');
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', config.title);

      const top = makeEl('div', 'budget-filter-top');
      const titleWrap = makeEl('div', 'budget-filter-title-wrap');
      const iconBox = makeEl('div', 'budget-filter-icon');
      const icon = makeEl('span', 'material-symbols-outlined text-[20px]', 'account_balance_wallet');
      icon.setAttribute('aria-hidden', 'true');
      iconBox.appendChild(icon);
      titleWrap.appendChild(iconBox);

      const titleText = makeEl('div');
      titleText.appendChild(makeEl('h3', 'budget-filter-title', config.title));
      summaryText = makeEl('p', 'budget-filter-subtitle', '');
      titleText.appendChild(summaryText);
      titleWrap.appendChild(titleText);
      top.appendChild(titleWrap);

      const controls = makeEl('div', 'budget-filter-controls');
      const sliderWrap = makeEl('div', 'budget-slider-wrap');
      rangeInput = document.createElement('input');
      rangeInput.type = 'range';
      rangeInput.className = 'budget-range-input';
      rangeInput.min = String(config.min);
      rangeInput.max = String(config.max);
      rangeInput.step = String(config.step);
      rangeInput.setAttribute('aria-label', `${config.title} slider in PLN`);
      rangeInput.addEventListener('input', () => {
        state.maxBudget = Number(rangeInput.value);
        commitChange();
      });
      sliderWrap.appendChild(rangeInput);
      controls.appendChild(sliderWrap);

      const numBox = makeEl('label', 'budget-num-box');
      numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.className = 'budget-num-input';
      numInput.min = String(config.min);
      numInput.max = String(config.max);
      numInput.step = String(config.step);
      numInput.setAttribute('aria-label', `${config.title} amount in PLN`);
      numInput.addEventListener('change', () => {
        const val = Number(numInput.value);
        state.maxBudget = Number.isFinite(val)
          ? Math.min(config.max, Math.max(config.min, val))
          : config.defaultMax;
        commitChange();
      });
      numBox.append(numInput, document.createTextNode('PLN'));
      controls.appendChild(numBox);

      const applyBtn = makeEl('button', 'budget-apply-btn');
      applyBtn.type = 'button';
      applyBtn.setAttribute('aria-label', 'Search within selected budget');
      const searchIcon = makeEl('span', 'material-symbols-outlined text-[16px]', 'search');
      searchIcon.setAttribute('aria-hidden', 'true');
      applyBtn.append(searchIcon, document.createTextNode('Search'));
      applyBtn.addEventListener('click', () => {
        const val = Number(numInput.value);
        state.maxBudget = Number.isFinite(val)
          ? Math.min(config.max, Math.max(config.min, val))
          : config.defaultMax;
        commitChange();
      });
      controls.appendChild(applyBtn);

      top.appendChild(controls);
      bar.appendChild(top);

      const bottom = makeEl('div', 'budget-filter-bottom');
      const shortcutsWrap = makeEl('div', 'budget-shortcuts');
      shortcutButtons = config.shortcuts.map((val) => {
        const btn = makeEl('button', 'budget-shortcut-btn', val === 0 ? 'Free (0 PLN)' : `≤ ${val} PLN`);
        btn.type = 'button';
        btn.dataset.budgetShortcut = String(val);
        btn.addEventListener('click', () => {
          state.maxBudget = val;
          commitChange();
        });
        shortcutsWrap.appendChild(btn);
        return btn;
      });
      bottom.appendChild(shortcutsWrap);

      const optsWrap = makeEl('div', 'budget-options');

      const sortLabel = makeEl('label', 'budget-check-label');
      sortCheck = document.createElement('input');
      sortCheck.type = 'checkbox';
      sortCheck.className = 'rounded text-[#AC002B] focus:ring-[#AC002B]';
      sortCheck.addEventListener('change', () => {
        state.sortLowestFirst = sortCheck.checked;
        commitChange();
      });
      sortLabel.append(sortCheck, document.createTextNode('Lowest price first'));
      optsWrap.appendChild(sortLabel);

      const unkLabel = makeEl('label', 'budget-check-label');
      unknownCheck = document.createElement('input');
      unknownCheck.type = 'checkbox';
      unknownCheck.className = 'rounded text-[#AC002B] focus:ring-[#AC002B]';
      unknownCheck.addEventListener('change', () => {
        state.includeUnknown = unknownCheck.checked;
        commitChange();
      });
      unkLabel.append(unknownCheck, document.createTextNode('Include unknown prices'));
      optsWrap.appendChild(unkLabel);

      const resetBtn = makeEl('button', 'budget-reset-btn', 'Reset');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', () => {
        state.maxBudget = config.defaultMax;
        state.includeUnknown = true;
        state.sortLowestFirst = false;
        commitChange();
      });
      optsWrap.appendChild(resetBtn);

      bottom.appendChild(optsWrap);
      bar.appendChild(bottom);
      container.appendChild(bar);
      syncUi();
    }

    return {
      getState: () => ({ ...state }),
      getConfig: () => ({ ...config }),
      reset: () => {
        state.maxBudget = config.defaultMax;
        state.includeUnknown = true;
        state.sortLowestFirst = false;
        commitChange();
      }
    };
  }

  global.NaviBudgetFilter = Object.freeze({
    SCREEN_CONFIGS,
    GOOGLE_PRICE_TIERS,
    create,
    resolvePlaceBudget,
    resolveEventBudget,
    matchesBudget
  });
})(window);
