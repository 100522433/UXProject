(function initializeDealsScreen() {
  'use strict';

  const CATEGORIES = [
    { id: 'all', label: 'All Deals' },
    { id: 'restaurants', label: 'Restaurants' },
    { id: 'supermarkets', label: 'Supermarkets' },
    { id: 'shopping', label: 'Shopping' },
    { id: 'entertainment', label: 'Entertainment & Transit' }
  ];

  const filtersEl = document.getElementById('deals-filters');
  const gridEl = document.getElementById('deals-grid');
  const metaEl = document.getElementById('deals-meta-note');
  let activeCategory = 'all';

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function setupMobileDrawer() {
    const btn = document.getElementById('deals-mobile-menu-btn');
    const sidebar = document.getElementById('deals-sidebar');
    const backdrop = document.getElementById('deals-sidebar-backdrop');
    if (!btn || !sidebar || !backdrop) return;

    const close = () => {
      sidebar.classList.add('-translate-x-full');
      backdrop.hidden = true;
      btn.setAttribute('aria-expanded', 'false');
    };

    btn.addEventListener('click', () => {
      const opening = sidebar.classList.contains('-translate-x-full');
      sidebar.classList.toggle('-translate-x-full', !opening);
      backdrop.hidden = !opening;
      btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
    });

    backdrop.addEventListener('click', close);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
    });
  }

  function renderDeals() {
    const dataApi = window.NaviStudentData;
    const allDeals = dataApi && Array.isArray(dataApi.STUDENT_DEALS) ? dataApi.STUDENT_DEALS : [];
    const filtered = activeCategory === 'all'
      ? allDeals
      : allDeals.filter((d) => d.category === activeCategory);

    if (metaEl && dataApi) {
      metaEl.textContent = `${filtered.length} offer${filtered.length === 1 ? '' : 's'} · Last updated ${dataApi.DATA_META.lastUpdated}`;
    }

    gridEl.replaceChildren();
    if (!filtered.length) {
      gridEl.appendChild(makeEl('div', 'col-span-full bg-white rounded-2xl border border-slate-200 p-6 text-sm text-[#64748B]', 'No verified deals in this category yet.'));
      return;
    }

    filtered.forEach((deal) => {
      const card = makeEl('article', 'bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex flex-col justify-between gap-4 hover:shadow-md transition-shadow');
      const top = makeEl('div', 'space-y-2.5');

      const badges = makeEl('div', 'flex items-center justify-between gap-2');
      badges.appendChild(makeEl('span', 'px-2.5 py-1 rounded-full bg-[#FDE8E8] text-[#AC002B] text-xs font-extrabold', deal.discountBadge));
      badges.appendChild(makeEl('span', 'text-[11px] font-semibold text-[#64748B]', deal.verifiedLabel));
      top.appendChild(badges);

      top.appendChild(makeEl('h3', 'text-base font-bold text-[#1F2937] leading-snug', deal.title));
      top.appendChild(makeEl('p', 'text-xs font-semibold text-[#AC002B]', deal.partner));
      top.appendChild(makeEl('p', 'text-xs text-[#475569] leading-relaxed', deal.description));

      const details = makeEl('div', 'pt-2 border-t border-slate-100 space-y-1 text-xs text-[#64748B]');
      details.appendChild(makeEl('p', '', `Eligibility: ${deal.eligibility}`));
      details.appendChild(makeEl('p', '', `Validity: ${deal.expires}`));
      details.appendChild(makeEl('p', 'text-[#1F2937] font-medium', `Redeem: ${deal.howToRedeem}`));
      top.appendChild(details);
      card.appendChild(top);

      if (deal.sourceUrl) {
        const link = makeEl('a', 'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full bg-[#AC002B] hover:bg-[#800020] text-white text-xs font-bold no-underline transition-colors w-fit', 'Official Source');
        link.href = deal.sourceUrl;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        const icon = makeEl('span', 'material-symbols-outlined text-[15px]', 'north_east');
        icon.setAttribute('aria-hidden', 'true');
        link.appendChild(icon);
        card.appendChild(link);
      }

      gridEl.appendChild(card);
    });
  }

  function renderFilters() {
    filtersEl.replaceChildren();
    CATEGORIES.forEach((cat) => {
      const btn = makeEl('button', 'px-4 py-2 rounded-full text-xs font-bold border transition-colors cursor-pointer', cat.label);
      btn.type = 'button';
      const updateStyle = () => {
        const active = cat.id === activeCategory;
        btn.style.backgroundColor = active ? '#AC002B' : '#FFFFFF';
        btn.style.borderColor = active ? '#AC002B' : '#E5E7EB';
        btn.style.color = active ? '#FFFFFF' : '#1F2937';
      };
      updateStyle();
      btn.addEventListener('click', () => {
        activeCategory = cat.id;
        filtersEl.querySelectorAll('button').forEach((b, idx) => {
          const isAct = CATEGORIES[idx].id === activeCategory;
          b.style.backgroundColor = isAct ? '#AC002B' : '#FFFFFF';
          b.style.borderColor = isAct ? '#AC002B' : '#E5E7EB';
          b.style.color = isAct ? '#FFFFFF' : '#1F2937';
        });
        renderDeals();
      });
      filtersEl.appendChild(btn);
    });
  }

  setupMobileDrawer();
  renderFilters();
  renderDeals();
})();
