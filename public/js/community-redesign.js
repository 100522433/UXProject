/* ==========================================================================
   Navi Wrocławska — Redesigned Student Community Controller
   ========================================================================== */
(function initCommunityRedesign(global) {
  'use strict';

  const data = global.NaviCommunityMockData;
  if (!data) return;

  const state = {
    activeTab: 'feed',
    posts: data.MOCK_POSTS.map((p) => ({ ...p, comments: [...p.comments] })),
    groups: data.MOCK_GROUPS.map((g) => ({ ...g })),
    people: data.MOCK_PEOPLE.map((p) => ({ ...p })),
    events: data.MOCK_EVENTS.map((e) => ({ ...e })),
    expandedComments: new Set()
  };

  function refreshIcons() {
    if (global.lucide && typeof global.lucide.createIcons === 'function') {
      global.lucide.createIcons();
    }
  }

  function safeImg(src, fallback) {
    return src || fallback;
  }

  function switchTab(tab) {
    state.activeTab = tab;
    document.querySelectorAll('.comm-tab').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.dataset.tab === tab ? 'true' : 'false');
    });
    renderActiveView();
  }

  function renderActiveView() {
    const container = document.getElementById('comm-main-content');
    if (!container) return;

    if (state.activeTab === 'feed') {
      renderFeedView(container);
    } else if (state.activeTab === 'people') {
      renderPeopleView(container);
    } else if (state.activeTab === 'groups') {
      renderGroupsView(container);
    } else if (state.activeTab === 'events') {
      renderEventsView(container);
    }
    refreshIcons();
  }

  function buildComposer() {
    const wrap = document.createElement('section');
    wrap.className = 'comm-composer';
    wrap.innerHTML = `
      <div class="comm-composer-top">
        <div class="comm-avatar-circle">S</div>
        <button type="button" class="comm-composer-input-btn" id="comm-open-composer-input">What's happening, student?</button>
      </div>
      <div class="comm-composer-actions">
        <div class="comm-composer-action-group">
          <button type="button" class="comm-composer-action-btn" data-open-modal="true">
            <i data-lucide="image" class="w-4 h-4"></i>
            <span>Photo</span>
          </button>
          <button type="button" class="comm-composer-action-btn" data-open-modal="true">
            <i data-lucide="calendar" class="w-4 h-4"></i>
            <span>Activity</span>
          </button>
          <button type="button" class="comm-composer-action-btn" data-open-modal="true">
            <i data-lucide="map-pin" class="w-4 h-4"></i>
            <span>Place</span>
          </button>
        </div>
        <button type="button" class="comm-post-submit-btn" data-open-modal="true">Post</button>
      </div>
    `;
    wrap.querySelector('#comm-open-composer-input').addEventListener('click', openCreatePostModal);
    wrap.querySelectorAll('[data-open-modal="true"]').forEach((btn) => {
      btn.addEventListener('click', openCreatePostModal);
    });
    return wrap;
  }

  function buildPostCard(post) {
    const card = document.createElement('article');
    card.className = 'comm-post-card';
    const isExpanded = state.expandedComments.has(post.id);

    card.innerHTML = `
      <div class="comm-post-header">
        <div class="comm-post-author-wrap">
          <img class="comm-avatar-circle" src="${safeImg(post.avatar, data.FALLBACK_AVATAR)}" alt="${post.author}" onerror="this.src='${data.FALLBACK_AVATAR}'" />
          <div>
            <h3 class="comm-post-author">${post.author}</h3>
            <p class="comm-post-meta">${post.university} · ${post.timeAgo}</p>
          </div>
        </div>
        <button type="button" class="comm-icon-btn" aria-label="Post options">
          <i data-lucide="more-horizontal" class="w-5 h-5"></i>
        </button>
      </div>
      <p class="comm-post-text">${post.content}</p>
      ${post.image ? `<img class="comm-post-image" src="${safeImg(post.image, data.FALLBACK_PHOTO)}" alt="${post.author} post" loading="lazy" onerror="this.src='${data.FALLBACK_PHOTO}'" />` : ''}
      <div class="comm-post-stats">
        <div class="comm-post-stats-left">
          <button type="button" class="comm-stat-btn comm-like-btn" aria-pressed="${post.liked ? 'true' : 'false'}">
            <i data-lucide="heart" class="w-4 h-4"></i>
            <span>${post.likes} likes</span>
          </button>
          <button type="button" class="comm-stat-btn comm-comment-toggle">
            <i data-lucide="message-circle" class="w-4 h-4"></i>
            <span>${post.commentCount} comments</span>
          </button>
        </div>
        <button type="button" class="comm-stat-btn comm-bookmark-btn" aria-pressed="${post.bookmarked ? 'true' : 'false'}" aria-label="Bookmark post">
          <i data-lucide="bookmark" class="w-4 h-4"></i>
        </button>
      </div>
      ${post.hasInterestButton ? `
        <button type="button" class="comm-interest-btn" aria-pressed="${post.interested ? 'true' : 'false'}">
          ${post.interested ? "You're interested ✓" : "I'm interested"}
        </button>
      ` : ''}
      ${isExpanded ? `
        <div class="comm-comments-box">
          ${post.comments.map((c) => `
            <div class="comm-comment-item"><strong>${c.author}:</strong> ${c.text}</div>
          `).join('')}
          <form class="comm-comment-form">
            <input type="text" class="comm-comment-input" placeholder="Write a comment..." required />
            <button type="submit" class="comm-post-submit-btn">Send</button>
          </form>
        </div>
      ` : ''}
    `;

    card.querySelector('.comm-like-btn').addEventListener('click', () => {
      post.liked = !post.liked;
      post.likes += post.liked ? 1 : -1;
      renderActiveView();
    });

    card.querySelector('.comm-bookmark-btn').addEventListener('click', () => {
      post.bookmarked = !post.bookmarked;
      renderActiveView();
    });

    card.querySelector('.comm-comment-toggle').addEventListener('click', () => {
      if (state.expandedComments.has(post.id)) {
        state.expandedComments.delete(post.id);
      } else {
        state.expandedComments.add(post.id);
      }
      renderActiveView();
    });

    card.querySelector('.comm-interest-btn')?.addEventListener('click', () => {
      post.interested = !post.interested;
      renderActiveView();
    });

    card.querySelector('.comm-comment-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = card.querySelector('.comm-comment-input');
      const text = input.value.trim();
      if (!text) return;
      post.comments.push({ author: 'You (Student)', text });
      post.commentCount += 1;
      renderActiveView();
    });

    return card;
  }

  function buildGroupCard(group) {
    const card = document.createElement('article');
    card.className = 'comm-group-card';
    card.innerHTML = `
      <img class="comm-group-cover" src="${safeImg(group.image, data.FALLBACK_PHOTO)}" alt="${group.name}" loading="lazy" onerror="this.src='${data.FALLBACK_PHOTO}'" />
      <div class="comm-group-body">
        <h3 class="comm-group-name">${group.name}</h3>
        <div class="comm-group-members">${group.members} members</div>
        <button type="button" class="comm-btn-outline-red" aria-pressed="${group.joined ? 'true' : 'false'}">
          ${group.joined ? 'Joined ✓' : 'Join group'}
        </button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => {
      group.joined = !group.joined;
      group.members += group.joined ? 1 : -1;
      renderActiveView();
    });
    return card;
  }

  function buildEventCard(evt) {
    const card = document.createElement('article');
    card.className = 'comm-event-card';
    card.innerHTML = `
      <div class="comm-event-media">
        <img class="comm-event-cover" src="${safeImg(evt.image, data.FALLBACK_PHOTO)}" alt="${evt.title}" loading="lazy" onerror="this.src='${data.FALLBACK_PHOTO}'" />
        <span class="comm-event-date-badge">${evt.dateBadge}</span>
      </div>
      <div class="comm-event-body">
        <h3 class="comm-group-name">${evt.title}</h3>
        <div class="text-xs text-[#6B7280] flex items-center gap-1">
          <i data-lucide="map-pin" class="w-3.5 h-3.5 text-[#B50036]"></i>
          <span>${evt.location}</span>
        </div>
        <div class="text-xs text-[#6B7280] flex items-center gap-1">
          <i data-lucide="clock" class="w-3.5 h-3.5 text-[#B50036]"></i>
          <span>${evt.time} · ${evt.interestedCount} interested</span>
        </div>
        <button type="button" class="comm-btn-outline-red mt-1" aria-pressed="${evt.joined ? 'true' : 'false'}">
          ${evt.joined ? 'Going ✓' : 'Join event'}
        </button>
      </div>
    `;
    card.querySelector('button').addEventListener('click', () => {
      evt.joined = !evt.joined;
      evt.interestedCount += evt.joined ? 1 : -1;
      renderActiveView();
    });
    return card;
  }

  function renderFeedView(container) {
    container.innerHTML = '';
    container.appendChild(buildComposer());

    if (state.posts[0]) container.appendChild(buildPostCard(state.posts[0]));

    // Discover student groups (first 2)
    const grpHeader = document.createElement('div');
    grpHeader.className = 'comm-section-header';
    grpHeader.innerHTML = `
      <h2 class="comm-section-title">Discover student groups</h2>
      <button type="button" class="comm-see-all" id="comm-see-all-groups">See all →</button>
    `;
    grpHeader.querySelector('#comm-see-all-groups').addEventListener('click', () => switchTab('groups'));
    container.appendChild(grpHeader);

    const grpGrid = document.createElement('div');
    grpGrid.className = 'comm-grid-2';
    state.groups.slice(0, 2).forEach((g) => grpGrid.appendChild(buildGroupCard(g)));
    container.appendChild(grpGrid);

    if (state.posts[1]) container.appendChild(buildPostCard(state.posts[1]));

    // Upcoming events (first 2)
    const evtHeader = document.createElement('div');
    evtHeader.className = 'comm-section-header';
    evtHeader.innerHTML = `
      <h2 class="comm-section-title">Upcoming events</h2>
      <button type="button" class="comm-see-all" id="comm-see-all-events">See all →</button>
    `;
    evtHeader.querySelector('#comm-see-all-events').addEventListener('click', () => switchTab('events'));
    container.appendChild(evtHeader);

    const evtGrid = document.createElement('div');
    evtGrid.className = 'comm-grid-2';
    state.events.slice(0, 2).forEach((e) => evtGrid.appendChild(buildEventCard(e)));
    container.appendChild(evtGrid);

    state.posts.slice(2).forEach((p) => container.appendChild(buildPostCard(p)));
  }

  function renderGroupsView(container) {
    container.innerHTML = '<div class="comm-section-header"><h2 class="comm-section-title">All student groups</h2></div>';
    const grid = document.createElement('div');
    grid.className = 'comm-grid-2';
    state.groups.forEach((g) => grid.appendChild(buildGroupCard(g)));
    container.appendChild(grid);
  }

  function renderEventsView(container) {
    container.innerHTML = '<div class="comm-section-header"><h2 class="comm-section-title">Upcoming events & meetups</h2></div>';
    const grid = document.createElement('div');
    grid.className = 'comm-grid-2';
    state.events.forEach((e) => grid.appendChild(buildEventCard(e)));
    container.appendChild(grid);
  }

  function renderPeopleView(container) {
    container.innerHTML = '<div class="comm-section-header"><h2 class="comm-section-title">Discover students in Wrocław</h2></div>';
    const grid = document.createElement('div');
    grid.className = 'comm-grid-2';
    state.people.forEach((person) => {
      const card = document.createElement('article');
      card.className = 'comm-person-card';
      card.innerHTML = `
        <img class="comm-person-cover" src="${safeImg(person.cover, data.FALLBACK_PHOTO)}" alt="${person.name}" onerror="this.src='${data.FALLBACK_PHOTO}'" />
        <div class="comm-person-body">
          <img class="comm-person-avatar" src="${safeImg(person.avatar, data.FALLBACK_AVATAR)}" alt="${person.name}" onerror="this.src='${data.FALLBACK_AVATAR}'" />
          <h3 class="comm-group-name">${person.name}</h3>
          <div class="text-xs font-semibold text-[#B50036]">${person.programme}</div>
          <div class="text-xs text-[#6B7280]">${person.university}</div>
          <div class="comm-person-tags">
            ${person.interests.map((tag) => `<span class="comm-person-tag">${tag}</span>`).join('')}
          </div>
          <div class="comm-person-actions">
            <button type="button" class="comm-btn-outline-red comm-connect-btn" aria-pressed="${person.connected ? 'true' : 'false'}">
              ${person.connected ? 'Connected ✓' : 'Connect'}
            </button>
            <button type="button" class="comm-btn-outline-red comm-msg-btn">Message</button>
          </div>
        </div>
      `;
      card.querySelector('.comm-connect-btn').addEventListener('click', () => {
        person.connected = !person.connected;
        renderActiveView();
      });
      card.querySelector('.comm-msg-btn').addEventListener('click', () => {
        global.location.href = `messages.html?chat=${encodeURIComponent(person.name)}`;
      });
      grid.appendChild(card);
    });
    container.appendChild(grid);
  }

  function openCreatePostModal() {
    const modal = document.getElementById('comm-create-modal');
    if (modal) modal.hidden = false;
  }

  function closeCreatePostModal() {
    const modal = document.getElementById('comm-create-modal');
    if (modal) modal.hidden = true;
  }

  function bindGlobalEvents() {
    document.querySelectorAll('.comm-tab').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.dataset.tab));
    });
    document.getElementById('comm-hero-explore')?.addEventListener('click', () => switchTab('groups'));
    document.getElementById('comm-hero-create')?.addEventListener('click', openCreatePostModal);
    document.getElementById('comm-modal-close')?.addEventListener('click', closeCreatePostModal);

    document.getElementById('comm-create-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = document.getElementById('comm-new-post-text').value.trim();
      const photo = document.getElementById('comm-new-post-photo').value;
      const location = document.getElementById('comm-new-post-location').value.trim();
      if (!text) return;

      state.posts.unshift({
        id: `post-${Date.now()}`,
        author: 'You (Student)',
        university: location ? `PWr student · ${location}` : 'PWr student',
        timeAgo: 'Just now',
        avatar: data.FALLBACK_AVATAR,
        content: text,
        image: photo,
        likes: 1,
        liked: true,
        bookmarked: false,
        interested: false,
        hasInterestButton: true,
        comments: [],
        commentCount: 0
      });

      e.target.reset();
      closeCreatePostModal();
      switchTab('feed');
    });
  }

  function init() {
    bindGlobalEvents();
    const initialTab =
      window.location.hash === '#events'
        ? 'events'
        : window.location.hash === '#messages'
          ? 'feed'
          : state.activeTab;
    if (initialTab === 'events') switchTab('events');
    else renderActiveView();
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#events') switchTab('events');
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
