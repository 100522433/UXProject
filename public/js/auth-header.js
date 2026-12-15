(function initializeAuthHeader(global) {
  'use strict';

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function renderProfileSlot(slot, session) {
    const wrapper = makeEl('div', 'relative');
    slot.replaceWith(wrapper);

    if (!session || !session.user) {
      const signInBtn = makeEl(
        'a',
        'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#B60035] hover:bg-[#850025] text-white text-xs font-bold no-underline transition-colors',
        'Sign In'
      );
      signInBtn.href = 'login.html';
      wrapper.appendChild(signInBtn);
      return;
    }

    const user = session.user;
    const meta = user.user_metadata || {};
    const firstName = String(meta.first_name || meta.full_name || user.email || 'Student').split(' ')[0];
    const initial = firstName.charAt(0).toUpperCase() || 'S';

    const trigger = makeEl(
      'button',
      'inline-flex items-center gap-2 pl-2 pr-1 py-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer border-0 bg-transparent'
    );
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');

    const nameSpan = makeEl('span', 'hidden sm:inline text-xs font-bold text-[#192333]', firstName);
    const avatar = makeEl(
      'span',
      'w-8 h-8 rounded-full bg-[#FCE8ED] text-[#B60035] flex items-center justify-center text-xs font-extrabold ring-2 ring-[#B60035]/20',
      initial
    );
    const chev = makeEl('span', 'material-symbols-outlined text-[16px] text-[#64748B]', 'expand_more');
    trigger.append(nameSpan, avatar, chev);
    wrapper.appendChild(trigger);

    const menu = makeEl('div', 'hidden');
    menu.setAttribute('role', 'menu');
    menu.hidden = true;
    menu.style.cssText = [
      'position:absolute',
      'top:calc(100% + 8px)',
      'right:0',
      'width:220px',
      'background:#FFFFFF',
      'border:1px solid #E2E8F0',
      'border-radius:16px',
      'box-shadow:0 14px 32px rgba(15,23,42,0.12)',
      'padding:8px',
      'z-index:90'
    ].join(';');

    const items = [
      { label: 'My profile', icon: 'person', href: 'onboarding.html' },
      { label: 'Connect profile', icon: 'groups', href: 'connect.html#profile' },
      { label: 'Saved places', icon: 'bookmark', href: 'shopping%20screen.html#shopping-favourites-section' },
      { label: 'My reviews', icon: 'rate_review', href: 'restaurnt%20screen.html' },
      { label: 'Budget preferences', icon: 'payments', href: 'onboarding.html#step-3' }
    ];

    items.forEach((item) => {
      const a = makeEl('a', 'flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#192333] hover:bg-[#FCE8ED] hover:text-[#B60035] no-underline transition-colors');
      a.href = item.href;
      a.setAttribute('role', 'menuitem');
      a.appendChild(makeEl('span', 'material-symbols-outlined text-[17px]', item.icon));
      a.appendChild(document.createTextNode(item.label));
      menu.appendChild(a);
    });

    const langItem = makeEl('button', 'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-[#192333] hover:bg-[#FCE8ED] hover:text-[#B60035] border-0 bg-transparent cursor-pointer text-left');
    langItem.type = 'button';
    langItem.setAttribute('role', 'menuitem');
    langItem.appendChild(makeEl('span', 'material-symbols-outlined text-[17px]', 'language'));
    langItem.appendChild(document.createTextNode('Language settings'));
    langItem.addEventListener('click', () => {
      menu.hidden = true;
      menu.classList.add('hidden');
      document.querySelector('[data-navi-lang-toggle]')?.click();
    });
    menu.appendChild(langItem);

    const divider = makeEl('div', 'my-1 border-t border-slate-100');
    menu.appendChild(divider);

    const logoutBtn = makeEl('button', 'w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-[#B60035] hover:bg-[#FCE8ED] border-0 bg-transparent cursor-pointer text-left');
    logoutBtn.type = 'button';
    logoutBtn.setAttribute('role', 'menuitem');
    logoutBtn.appendChild(makeEl('span', 'material-symbols-outlined text-[17px]', 'logout'));
    logoutBtn.appendChild(document.createTextNode('Logout'));
    logoutBtn.addEventListener('click', () => {
      if (global.NaviAuth) void global.NaviAuth.signOut();
    });
    menu.appendChild(logoutBtn);

    wrapper.appendChild(menu);

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.hidden;
      menu.hidden = !willOpen;
      menu.classList.toggle('hidden', !willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    document.addEventListener('click', (e) => {
      if (!menu.hidden && !wrapper.contains(e.target)) {
        menu.hidden = true;
        menu.classList.add('hidden');
        trigger.setAttribute('aria-expanded', 'false');
      }
    });
  }

  async function init() {
    const slot = document.querySelector('header a[aria-label*="Student"], header div[aria-label="Student"]');
    if (!slot) return;

    let session = null;
    if (global.NaviAuth) {
      try {
        session = await global.NaviAuth.getSession();
      } catch {
        session = null;
      }
    }
    renderProfileSlot(slot, session);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void init());
  } else {
    void init();
  }
})(window);
