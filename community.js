(function initializeCommunityModule(global) {
  'use strict';

  const FEED_CATEGORIES = [
    { id: 'all', label: 'All Posts' },
    { id: 'question', label: 'Questions' },
    { id: 'recommendation', label: 'Recommendations' },
    { id: 'activity', label: 'Activities' },
    { id: 'discussion', label: 'General Discussions' },
    { id: 'bookmarked', label: 'Bookmarked' }
  ];

  const GROUP_CATEGORIES = [
    { id: 'all', label: 'All Groups' },
    { id: 'sports', label: 'Sports' },
    { id: 'academics', label: 'Academics' },
    { id: 'international', label: 'International Students' },
    { id: 'food', label: 'Food' },
    { id: 'technology', label: 'Technology' },
    { id: 'social', label: 'Social Activities' }
  ];

  const state = {
    client: null,
    user: null,
    activeTab: 'feed',
    feedCategory: 'all',
    groupCategory: 'all',
    activeGroupId: null,
    activeChatPeerId: null,
    profilesMap: new Map(),
    connections: [],
    blocks: new Set(),
    posts: [],
    groups: [],
    groupMemberships: new Set(),
    meetups: [],
    meetupJoined: new Set(),
    notifications: [],
    meetupBudgetFilter: null,
    realtimeChannel: null
  };

  function makeEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  function showBanner(htmlMessage, showLoginLink) {
    const banner = document.getElementById('comm-status-banner');
    if (!banner) return;
    banner.replaceChildren();
    banner.appendChild(makeEl('span', 'font-semibold', htmlMessage));
    if (showLoginLink) {
      const a = makeEl('a', 'comm-btn-primary', 'Sign In');
      a.href = 'login.html';
      banner.appendChild(a);
    }
    banner.hidden = false;
  }

  function hideBanner() {
    const banner = document.getElementById('comm-status-banner');
    if (banner) banner.hidden = true;
  }

  function profileDisplayName(userId) {
    const p = state.profilesMap.get(userId);
    if (!p) return 'PWr Student';
    const full = [p.first_name, p.last_name].filter(Boolean).join(' ').trim();
    return full || 'PWr Student';
  }

  function formatRelativeTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (!Number.isFinite(d.getTime())) return '';
    return d.toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function requireAuthAction() {
    if (state.client && state.user) return true;
    showBanner('Please sign in with your student account to post, connect, message, or join activities.', true);
    return false;
  }

  async function uploadMediaFile(file, folder) {
    if (!file || !state.client || !state.user) return '';
    const ext = (file.name.split('.').pop() || 'jpg').replace(/[^a-zA-Z0-9]/g, '');
    const path = `${folder}/${state.user.id}_${Date.now()}.${ext}`;
    const { error } = await state.client.storage.from('community-media').upload(path, file, { upsert: false });
    if (error) throw error;
    const { data } = state.client.storage.from('community-media').getPublicUrl(path);
    return data && data.publicUrl ? data.publicUrl : '';
  }

  async function notifyUser(recipientId, type, referenceId, message) {
    if (!state.client || !state.user || !recipientId || recipientId === state.user.id) return;
    await state.client.from('community_notifications').insert({
      recipient_id: recipientId,
      actor_id: state.user.id,
      type,
      reference_id: String(referenceId || ''),
      message
    });
  }

  async function submitReport(targetType, targetId) {
    if (!requireAuthAction()) return;
    const reason = window.prompt('Why are you reporting this content? (e.g., spam, harassment, inappropriate)');
    if (!reason || !reason.trim()) return;
    await state.client.from('content_reports').insert({
      reporter_id: state.user.id,
      target_type: targetType,
      target_id: targetId,
      reason: reason.trim()
    });
    window.alert('Thank you. Your report has been submitted for moderation.');
  }

  async function blockUser(targetUserId) {
    if (!requireAuthAction() || !targetUserId || targetUserId === state.user.id) return;
    await state.client.from('user_blocks').upsert({
      blocker_id: state.user.id,
      blocked_id: targetUserId
    });
    state.blocks.add(targetUserId);
    await refreshAllData();
  }

  // --- Mobile Sidebar & Tabs ---

  function setupShell() {
    const menuBtn = document.getElementById('comm-mobile-menu-btn');
    const sidebar = document.getElementById('comm-sidebar');
    const backdrop = document.getElementById('comm-sidebar-backdrop');
    if (menuBtn && sidebar && backdrop) {
      const close = () => {
        sidebar.classList.add('-translate-x-full');
        backdrop.hidden = true;
        menuBtn.setAttribute('aria-expanded', 'false');
      };
      menuBtn.addEventListener('click', () => {
        const opening = sidebar.classList.contains('-translate-x-full');
        sidebar.classList.toggle('-translate-x-full', !opening);
        backdrop.hidden = !opening;
        menuBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
      });
      backdrop.addEventListener('click', close);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    }

    document.querySelectorAll('[data-comm-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-comm-tab')));
    });
    document.querySelectorAll('[data-jump-tab]').forEach((btn) => {
      btn.addEventListener('click', () => switchTab(btn.getAttribute('data-jump-tab')));
    });
    document.getElementById('comm-notif-shortcut')?.addEventListener('click', () => switchTab('profile'));
  }

  function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('[data-comm-tab]').forEach((btn) => {
      btn.setAttribute('aria-selected', btn.getAttribute('data-comm-tab') === tabId ? 'true' : 'false');
    });
    document.querySelectorAll('[data-comm-panel]').forEach((panel) => {
      panel.hidden = panel.getAttribute('data-comm-panel') !== tabId;
    });
  }

  // --- 1. COMMUNITY FEED ---

  function renderFeedFilters() {
    const wrap = document.getElementById('comm-feed-filters');
    if (!wrap) return;
    wrap.replaceChildren();
    FEED_CATEGORIES.forEach((cat) => {
      const active = state.feedCategory === cat.id;
      const btn = makeEl(
        'button',
        active ? 'comm-btn-primary' : 'comm-btn-secondary',
        cat.label
      );
      btn.type = 'button';
      btn.addEventListener('click', () => {
        state.feedCategory = cat.id;
        renderFeedFilters();
        renderFeed();
      });
      wrap.appendChild(btn);
    });
  }

  async function loadFeed() {
    if (!state.client) {
      state.posts = [];
      renderFeed();
      return;
    }
    const { data: posts, error } = await state.client
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(40);
    if (error) return;

    const postIds = (posts || []).map((p) => p.id);
    const [likesRes, commentsRes, bookmarksRes] = postIds.length
      ? await Promise.all([
          state.client.from('community_post_likes').select('*').in('post_id', postIds),
          state.client.from('community_post_comments').select('*').in('post_id', postIds).order('created_at', { ascending: true }),
          state.user
            ? state.client.from('community_post_bookmarks').select('*').eq('user_id', state.user.id).in('post_id', postIds)
            : Promise.resolve({ data: [] })
        ])
      : [{ data: [] }, { data: [] }, { data: [] }];

    const likes = likesRes.data || [];
    const comments = commentsRes.data || [];
    const bookmarks = new Set((bookmarksRes.data || []).map((b) => b.post_id));

    state.posts = (posts || []).map((p) => ({
      ...p,
      likes: likes.filter((l) => l.post_id === p.id),
      comments: comments.filter((c) => c.post_id === p.id),
      bookmarked: bookmarks.has(p.id)
    }));
    renderFeed();
  }

  function renderFeed() {
    const list = document.getElementById('comm-feed-list');
    if (!list) return;
    list.replaceChildren();

    let items = state.posts.filter((p) => !state.blocks.has(p.user_id));
    if (state.feedCategory === 'bookmarked') {
      items = items.filter((p) => p.bookmarked);
    } else if (state.feedCategory !== 'all') {
      items = items.filter((p) => p.category === state.feedCategory);
    }

    if (!items.length) {
      list.appendChild(makeEl(
        'div',
        'comm-card p-6 text-center text-sm text-[#64748B]',
        state.client
          ? 'No community posts yet in this category. Be the first student to publish a post!'
          : 'Connect Supabase in supabase-config.js to load and publish live community posts.'
      ));
      return;
    }

    items.forEach((post) => {
      const card = makeEl('article', 'comm-card p-5 space-y-3');
      const header = makeEl('div', 'flex items-start justify-between gap-3');

      const authorWrap = makeEl('div', 'flex items-center gap-3');
      const prof = state.profilesMap.get(post.user_id);
      if (prof && prof.avatar_url) {
        const av = makeEl('img', 'w-10 h-10 rounded-full object-cover');
        av.src = prof.avatar_url;
        av.alt = profileDisplayName(post.user_id);
        authorWrap.appendChild(av);
      } else {
        authorWrap.appendChild(makeEl(
          'div',
          'w-10 h-10 rounded-full bg-[#FDE8E8] text-[#AC002B] flex items-center justify-center font-bold text-sm',
          profileDisplayName(post.user_id).charAt(0).toUpperCase()
        ));
      }
      const meta = makeEl('div');
      meta.appendChild(makeEl('p', 'text-sm font-bold text-[#192333]', profileDisplayName(post.user_id)));
      meta.appendChild(makeEl('p', 'text-xs text-[#64748B]', `${post.category.toUpperCase()} · ${formatRelativeTime(post.created_at)}`));
      authorWrap.appendChild(meta);
      header.appendChild(authorWrap);

      const headerActions = makeEl('div', 'flex items-center gap-1.5');
      if (state.user && post.user_id === state.user.id) {
        const editBtn = makeEl('button', 'text-xs font-bold text-[#64748B] hover:text-[#AC002B] px-2 py-1', 'Edit');
        editBtn.type = 'button';
        editBtn.addEventListener('click', async () => {
          const updated = window.prompt('Edit your post:', post.content);
          if (updated && updated.trim()) {
            await state.client.from('community_posts').update({ content: updated.trim(), updated_at: new Date().toISOString() }).eq('id', post.id);
            await loadFeed();
          }
        });
        const delBtn = makeEl('button', 'text-xs font-bold text-[#B91C1C] hover:underline px-2 py-1', 'Delete');
        delBtn.type = 'button';
        delBtn.addEventListener('click', async () => {
          await state.client.from('community_posts').delete().eq('id', post.id);
          await loadFeed();
        });
        headerActions.append(editBtn, delBtn);
      } else if (state.user) {
        const repBtn = makeEl('button', 'text-xs font-semibold text-[#64748B] hover:text-[#AC002B] px-2 py-1', 'Report');
        repBtn.type = 'button';
        repBtn.addEventListener('click', () => void submitReport('post', post.id));
        headerActions.appendChild(repBtn);
      }
      header.appendChild(headerActions);
      card.appendChild(header);

      card.appendChild(makeEl('p', 'text-sm text-[#192333] leading-relaxed whitespace-pre-wrap', post.content));

      if (post.attached_place_name) {
        const placePill = makeEl('a', 'inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#FDE8E8]/60 text-[#AC002B] text-xs font-bold no-underline');
        const screenMap = { restaurant: 'restaurnt%20screen.html', shopping: 'shopping%20screen.html', nightlife: 'bar%20screen.html' };
        const base = screenMap[post.attached_place_type] || 'restaurnt%20screen.html';
        placePill.href = `${base}?q=${encodeURIComponent(post.attached_place_name)}`;
        placePill.appendChild(makeEl('span', 'material-symbols-outlined text-[16px]', 'location_on'));
        placePill.appendChild(document.createTextNode(post.attached_place_name));
        card.appendChild(placePill);
      }

      if (post.image_url) {
        const img = makeEl('img', 'w-full max-h-80 object-cover rounded-xl');
        img.src = post.image_url;
        img.alt = 'Community post image';
        img.loading = 'lazy';
        card.appendChild(img);
      }

      // Like, Bookmark, Comment actions
      const likedByMe = Boolean(state.user && post.likes.some((l) => l.user_id === state.user.id));
      const bar = makeEl('div', 'flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100');

      const likeBtn = makeEl('button', `comm-btn-secondary !py-1.5 !px-3 ${likedByMe ? '!bg-[#FDE8E8] !text-[#AC002B]' : ''}`, `♥ ${post.likes.length}`);
      likeBtn.type = 'button';
      likeBtn.addEventListener('click', async () => {
        if (!requireAuthAction()) return;
        if (likedByMe) {
          await state.client.from('community_post_likes').delete().eq('post_id', post.id).eq('user_id', state.user.id);
        } else {
          await state.client.from('community_post_likes').insert({ post_id: post.id, user_id: state.user.id });
          await notifyUser(post.user_id, 'like', post.id, `${profileDisplayName(state.user.id)} liked your post.`);
        }
        await loadFeed();
      });

      const bmBtn = makeEl('button', `comm-btn-secondary !py-1.5 !px-3 ${post.bookmarked ? '!bg-[#FDE8E8] !text-[#AC002B]' : ''}`, post.bookmarked ? 'Bookmarked' : 'Bookmark');
      bmBtn.type = 'button';
      bmBtn.addEventListener('click', async () => {
        if (!requireAuthAction()) return;
        if (post.bookmarked) {
          await state.client.from('community_post_bookmarks').delete().eq('post_id', post.id).eq('user_id', state.user.id);
        } else {
          await state.client.from('community_post_bookmarks').insert({ post_id: post.id, user_id: state.user.id });
        }
        await loadFeed();
      });

      bar.append(likeBtn, bmBtn, makeEl('span', 'text-xs font-semibold text-[#64748B]', `${post.comments.length} comment${post.comments.length === 1 ? '' : 's'}`));
      card.appendChild(bar);

      // Comments
      if (post.comments.length) {
        const cWrap = makeEl('div', 'space-y-2 pt-2');
        post.comments.forEach((c) => {
          const row = makeEl('div', 'p-2.5 rounded-xl bg-slate-50 text-xs flex items-start justify-between gap-2');
          const txt = makeEl('div');
          txt.appendChild(makeEl('span', 'font-bold text-[#192333] mr-1.5', profileDisplayName(c.user_id)));
          txt.appendChild(document.createTextNode(c.content));
          row.appendChild(txt);
          if (state.user && c.user_id === state.user.id) {
            const delC = makeEl('button', 'text-[11px] font-bold text-[#B91C1C]', '×');
            delC.type = 'button';
            delC.addEventListener('click', async () => {
              await state.client.from('community_post_comments').delete().eq('id', c.id);
              await loadFeed();
            });
            row.appendChild(delC);
          }
          cWrap.appendChild(row);
        });
        card.appendChild(cWrap);
      }

      const cForm = makeEl('form', 'flex items-center gap-2 pt-1');
      const cInput = makeEl('input', 'flex-1 rounded-full border-slate-200 text-xs px-3.5 py-1.5');
      cInput.type = 'text';
      cInput.placeholder = 'Write a comment...';
      const cBtn = makeEl('button', 'comm-btn-primary !py-1.5 !px-3.5 !text-xs', 'Reply');
      cBtn.type = 'submit';
      cForm.append(cInput, cBtn);
      cForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!requireAuthAction()) return;
        const text = cInput.value.trim();
        if (!text) return;
        await state.client.from('community_post_comments').insert({ post_id: post.id, user_id: state.user.id, content: text });
        await notifyUser(post.user_id, 'comment', post.id, `${profileDisplayName(state.user.id)} commented on your post.`);
        await loadFeed();
      });
      card.appendChild(cForm);

      list.appendChild(card);
    });
  }

  function setupPostComposer() {
    const form = document.getElementById('comm-post-form');
    const fileInput = document.getElementById('comm-post-image');
    const fileLabel = document.getElementById('comm-post-image-label');
    if (fileInput && fileLabel) {
      fileInput.addEventListener('change', () => {
        fileLabel.textContent = fileInput.files && fileInput.files[0] ? fileInput.files[0].name : 'Attach image';
      });
    }
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!requireAuthAction()) return;
      const content = document.getElementById('comm-post-content').value.trim();
      if (!content) return;
      const category = document.getElementById('comm-post-category').value;
      const placeName = document.getElementById('comm-post-place-name').value.trim();
      const placeType = document.getElementById('comm-post-place-type').value;
      const file = fileInput && fileInput.files ? fileInput.files[0] : null;

      const submitBtn = document.getElementById('comm-post-submit');
      submitBtn.disabled = true;
      try {
        const imageUrl = file ? await uploadMediaFile(file, 'posts') : '';
        await state.client.from('community_posts').insert({
          user_id: state.user.id,
          category,
          content,
          image_url: imageUrl || null,
          attached_place_name: placeName || null,
          attached_place_type: placeType || null
        });
        form.reset();
        if (fileLabel) fileLabel.textContent = 'Attach image';
        await loadFeed();
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // --- 2. DISCOVER STUDENTS & CONNECTIONS ---

  async function loadProfilesAndConnections() {
    if (!state.client) return;
    const [profRes, connRes, blockRes] = await Promise.all([
      state.client.from('profiles').select('*'),
      state.user
        ? state.client.from('student_connections').select('*').or(`requester_id.eq.${state.user.id},addressee_id.eq.${state.user.id}`)
        : Promise.resolve({ data: [] }),
      state.user
        ? state.client.from('user_blocks').select('blocked_id').eq('blocker_id', state.user.id)
        : Promise.resolve({ data: [] })
    ]);

    state.profilesMap.clear();
    (profRes.data || []).forEach((p) => state.profilesMap.set(p.id, p));
    state.connections = connRes.data || [];
    state.blocks = new Set((blockRes.data || []).map((b) => b.blocked_id));

    renderStudentsDirectory();
    renderChatContacts();
    renderProfileEditor();
  }

  function getConnectionWith(peerId) {
    if (!state.user) return null;
    return state.connections.find((c) => (
      (c.requester_id === state.user.id && c.addressee_id === peerId)
      || (c.addressee_id === state.user.id && c.requester_id === peerId)
    )) || null;
  }

  function renderStudentsDirectory() {
    const reqWrap = document.getElementById('comm-incoming-requests');
    const grid = document.getElementById('comm-students-grid');
    if (!grid) return;

    if (reqWrap && state.user) {
      const incoming = state.connections.filter((c) => c.addressee_id === state.user.id && c.status === 'pending');
      reqWrap.replaceChildren();
      if (incoming.length) {
        reqWrap.hidden = false;
        reqWrap.appendChild(makeEl('h3', 'text-sm font-bold text-[#AC002B]', `Incoming Connection Requests (${incoming.length})`));
        const row = makeEl('div', 'grid grid-cols-1 md:grid-cols-2 gap-3');
        incoming.forEach((c) => {
          const card = makeEl('div', 'comm-card p-4 flex items-center justify-between gap-3');
          card.appendChild(makeEl('span', 'text-sm font-bold text-[#192333]', profileDisplayName(c.requester_id)));
          const btns = makeEl('div', 'flex gap-2');
          const acc = makeEl('button', 'comm-btn-primary !py-1.5 !px-3 !text-xs', 'Accept');
          acc.type = 'button';
          acc.addEventListener('click', async () => {
            await state.client.from('student_connections').update({ status: 'accepted' }).eq('id', c.id);
            await notifyUser(c.requester_id, 'connection_accepted', c.id, `${profileDisplayName(state.user.id)} accepted your connection request.`);
            await loadProfilesAndConnections();
          });
          const rej = makeEl('button', 'comm-btn-secondary !py-1.5 !px-3 !text-xs', 'Decline');
          rej.type = 'button';
          rej.addEventListener('click', async () => {
            await state.client.from('student_connections').update({ status: 'rejected' }).eq('id', c.id);
            await loadProfilesAndConnections();
          });
          btns.append(acc, rej);
          card.appendChild(btns);
          row.appendChild(card);
        });
        reqWrap.appendChild(row);
      } else {
        reqWrap.hidden = true;
      }
    }

    const q = (document.getElementById('comm-student-search')?.value || '').trim().toLowerCase();
    const intFilter = document.getElementById('comm-student-interest-filter')?.value || '';

    const students = Array.from(state.profilesMap.values()).filter((p) => {
      if (state.user && p.id === state.user.id) return false;
      if (state.blocks.has(p.id) || p.is_discoverable === false) return false;
      if (intFilter && !(Array.isArray(p.interests) && p.interests.includes(intFilter))) return false;
      if (q) {
        const blob = `${p.first_name || ''} ${p.last_name || ''} ${p.university || ''} ${(p.languages || []).join(' ')}`.toLowerCase();
        if (!blob.includes(q)) return false;
      }
      return true;
    });

    grid.replaceChildren();
    if (!students.length) {
      grid.appendChild(makeEl('div', 'col-span-full comm-card p-6 text-center text-sm text-[#64748B]', 'No discoverable student profiles matched your search.'));
      return;
    }

    students.forEach((p) => {
      const card = makeEl('article', 'comm-card p-5 flex flex-col justify-between gap-4');
      const top = makeEl('div', 'space-y-2.5');
      const head = makeEl('div', 'flex items-center gap-3');
      if (p.avatar_url) {
        const img = makeEl('img', 'w-12 h-12 rounded-full object-cover');
        img.src = p.avatar_url;
        img.alt = profileDisplayName(p.id);
        head.appendChild(img);
      } else {
        head.appendChild(makeEl('div', 'w-12 h-12 rounded-full bg-[#FDE8E8] text-[#AC002B] flex items-center justify-center font-extrabold', profileDisplayName(p.id).charAt(0).toUpperCase()));
      }
      const info = makeEl('div');
      info.appendChild(makeEl('h3', 'text-base font-bold text-[#192333]', profileDisplayName(p.id)));
      if (p.show_university !== false && p.university) {
        info.appendChild(makeEl('p', 'text-xs font-semibold text-[#AC002B]', p.university));
      }
      head.appendChild(info);
      top.appendChild(head);

      if (p.bio) top.appendChild(makeEl('p', 'text-xs text-[#475569]', p.bio));
      if (p.show_languages !== false && Array.isArray(p.languages) && p.languages.length) {
        top.appendChild(makeEl('p', 'text-xs text-[#64748B]', `Languages: ${p.languages.join(', ')}`));
      }
      if (p.show_interests !== false && Array.isArray(p.interests) && p.interests.length) {
        const tags = makeEl('div', 'flex flex-wrap gap-1.5');
        p.interests.slice(0, 5).forEach((i) => tags.appendChild(makeEl('span', 'px-2.5 py-0.5 rounded-full bg-slate-100 text-[11px] font-semibold text-[#192333]', i)));
        top.appendChild(tags);
      }
      card.appendChild(top);

      const actions = makeEl('div', 'flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100');
      const conn = getConnectionWith(p.id);
      if (!conn) {
        const btn = makeEl('button', 'comm-btn-primary !py-1.5 !px-3.5 !text-xs', 'Connect');
        btn.type = 'button';
        btn.addEventListener('click', async () => {
          if (!requireAuthAction()) return;
          await state.client.from('student_connections').insert({ requester_id: state.user.id, addressee_id: p.id, status: 'pending' });
          await notifyUser(p.id, 'connection_request', state.user.id, `${profileDisplayName(state.user.id)} sent you a connection request.`);
          await loadProfilesAndConnections();
        });
        actions.appendChild(btn);
      } else if (conn.status === 'pending') {
        actions.appendChild(makeEl('span', 'text-xs font-bold text-[#64748B]', 'Request pending'));
      } else if (conn.status === 'accepted') {
        const msgBtn = makeEl('button', 'comm-btn-primary !py-1.5 !px-3.5 !text-xs', 'Message');
        msgBtn.type = 'button';
        msgBtn.addEventListener('click', () => {
          state.activeChatPeerId = p.id;
          switchTab('messages');
          void loadConversation(p.id);
        });
        const remBtn = makeEl('button', 'comm-btn-secondary !py-1.5 !px-3 !text-xs', 'Remove');
        remBtn.type = 'button';
        remBtn.addEventListener('click', async () => {
          await state.client.from('student_connections').delete().eq('id', conn.id);
          await loadProfilesAndConnections();
        });
        actions.append(msgBtn, remBtn);
      }

      if (state.user) {
        const blkBtn = makeEl('button', 'text-xs font-semibold text-[#64748B] hover:text-[#B91C1C] ml-auto', 'Block');
        blkBtn.type = 'button';
        blkBtn.addEventListener('click', () => void blockUser(p.id));
        actions.appendChild(blkBtn);
      }

      card.appendChild(actions);
      grid.appendChild(card);
    });
  }

  // --- 3. PRIVATE REAL-TIME MESSAGING ---

  function renderChatContacts() {
    const list = document.getElementById('comm-chat-contacts');
    if (!list) return;
    list.replaceChildren();

    const acceptedPeers = state.user
      ? state.connections
          .filter((c) => c.status === 'accepted')
          .map((c) => (c.requester_id === state.user.id ? c.addressee_id : c.requester_id))
          .filter((id) => !state.blocks.has(id))
      : [];

    if (!acceptedPeers.length) {
      list.appendChild(makeEl('p', 'p-4 text-xs text-[#64748B]', 'Connect with students in Discover Students to unlock private messaging.'));
      return;
    }

    acceptedPeers.forEach((peerId) => {
      const active = state.activeChatPeerId === peerId;
      const btn = makeEl('button', `w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-[#FDE8E8]/50 transition-colors border-0 bg-transparent cursor-pointer ${active ? 'bg-[#FDE8E8]' : ''}`);
      btn.type = 'button';
      btn.appendChild(makeEl('div', 'w-9 h-9 rounded-full bg-[#AC002B] text-white flex items-center justify-center text-xs font-bold shrink-0', profileDisplayName(peerId).charAt(0).toUpperCase()));
      const txt = makeEl('div', 'min-w-0');
      txt.appendChild(makeEl('p', 'text-sm font-bold text-[#192333] truncate', profileDisplayName(peerId)));
      txt.appendChild(makeEl('p', 'text-[11px] text-[#64748B]', 'Connected'));
      btn.appendChild(txt);
      btn.addEventListener('click', () => {
        state.activeChatPeerId = peerId;
        renderChatContacts();
        void loadConversation(peerId);
      });
      list.appendChild(btn);
    });
  }

  async function loadConversation(peerId) {
    if (!state.client || !state.user || !peerId) return;
    const header = document.getElementById('comm-chat-header');
    const box = document.getElementById('comm-chat-messages');
    const input = document.getElementById('comm-chat-input');
    const sendBtn = document.getElementById('comm-chat-send');

    if (header) header.replaceChildren(makeEl('span', 'text-sm font-bold text-[#192333]', profileDisplayName(peerId)));
    if (input) input.disabled = false;
    if (sendBtn) sendBtn.disabled = false;

    const { data } = await state.client
      .from('community_messages')
      .select('*')
      .or(`and(sender_id.eq.${state.user.id},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${state.user.id})`)
      .order('created_at', { ascending: true });

    if (box) {
      box.replaceChildren();
      if (!data || !data.length) {
        box.appendChild(makeEl('p', 'text-xs text-[#64748B] text-center my-auto', 'No messages yet. Say hello!'));
      } else {
        data.forEach((m) => {
          const mine = m.sender_id === state.user.id;
          const b = makeEl('div', `comm-msg-bubble ${mine ? 'is-mine' : 'is-theirs'}`);
          b.appendChild(makeEl('p', '', m.content));
          b.appendChild(makeEl('span', `block text-[10px] mt-1 ${mine ? 'text-white/75' : 'text-[#64748B]'}`, formatRelativeTime(m.created_at)));
          box.appendChild(b);
        });
        box.scrollTop = box.scrollHeight;
      }
    }

    await state.client
      .from('community_messages')
      .update({ read_at: new Date().toISOString() })
      .eq('sender_id', peerId)
      .eq('recipient_id', state.user.id)
      .is('read_at', null);
  }

  function setupChatForm() {
    const form = document.getElementById('comm-chat-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!requireAuthAction() || !state.activeChatPeerId) return;
      const input = document.getElementById('comm-chat-input');
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      await state.client.from('community_messages').insert({
        sender_id: state.user.id,
        recipient_id: state.activeChatPeerId,
        content: text
      });
      await notifyUser(state.activeChatPeerId, 'message', state.user.id, `New message from ${profileDisplayName(state.user.id)}`);
      await loadConversation(state.activeChatPeerId);
    });
  }

  // --- 4. STUDENT GROUPS ---

  async function loadGroups() {
    if (!state.client) {
      state.groups = [];
      renderGroups();
      return;
    }
    const [gRes, mRes] = await Promise.all([
      state.client.from('student_groups').select('*').order('created_at', { ascending: false }),
      state.client.from('student_group_members').select('*')
    ]);
    const members = mRes.data || [];
    state.groupMemberships = new Set(
      state.user ? members.filter((m) => m.user_id === state.user.id).map((m) => m.group_id) : []
    );
    state.groups = (gRes.data || []).map((g) => ({
      ...g,
      memberCount: members.filter((m) => m.group_id === g.id).length
    }));
    renderGroups();
  }

  function renderGroupFilters() {
    const wrap = document.getElementById('comm-group-filters');
    if (!wrap) return;
    wrap.replaceChildren();
    GROUP_CATEGORIES.forEach((cat) => {
      const btn = makeEl('button', state.groupCategory === cat.id ? 'comm-btn-primary' : 'comm-btn-secondary', cat.label);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        state.groupCategory = cat.id;
        renderGroupFilters();
        renderGroups();
      });
      wrap.appendChild(btn);
    });
  }

  function renderGroups() {
    const grid = document.getElementById('comm-groups-grid');
    if (!grid) return;
    grid.replaceChildren();

    const filtered = state.groupCategory === 'all'
      ? state.groups
      : state.groups.filter((g) => g.category === state.groupCategory);

    if (!filtered.length) {
      grid.appendChild(makeEl('div', 'col-span-full comm-card p-6 text-center text-sm text-[#64748B]', 'No student groups found in this category yet.'));
      return;
    }

    filtered.forEach((g) => {
      const card = makeEl('article', 'comm-card overflow-hidden flex flex-col justify-between');
      if (g.cover_url) {
        const img = makeEl('img', 'w-full h-36 object-cover');
        img.src = g.cover_url;
        img.alt = g.name;
        card.appendChild(img);
      }
      const body = makeEl('div', 'p-5 space-y-2 flex-1 flex flex-col justify-between');
      const top = makeEl('div', 'space-y-1.5');
      top.appendChild(makeEl('span', 'text-[11px] font-bold uppercase tracking-wider text-[#AC002B]', `${g.category} · ${g.memberCount} member${g.memberCount === 1 ? '' : 's'}`));
      top.appendChild(makeEl('h3', 'text-base font-bold text-[#192333]', g.name));
      top.appendChild(makeEl('p', 'text-xs text-[#475569]', g.description));
      body.appendChild(top);

      const joined = state.groupMemberships.has(g.id);
      const actions = makeEl('div', 'flex items-center gap-2 pt-3 border-t border-slate-100');
      const joinBtn = makeEl('button', joined ? 'comm-btn-secondary !py-1.5 !px-3.5 !text-xs' : 'comm-btn-primary !py-1.5 !px-3.5 !text-xs', joined ? 'Leave Group' : 'Join Group');
      joinBtn.type = 'button';
      joinBtn.addEventListener('click', async () => {
        if (!requireAuthAction()) return;
        if (joined) {
          await state.client.from('student_group_members').delete().eq('group_id', g.id).eq('user_id', state.user.id);
        } else {
          await state.client.from('student_group_members').insert({ group_id: g.id, user_id: state.user.id });
        }
        await loadGroups();
      });
      actions.appendChild(joinBtn);

      if (joined) {
        const discBtn = makeEl('button', 'comm-btn-secondary !py-1.5 !px-3.5 !text-xs', 'Discussions');
        discBtn.type = 'button';
        discBtn.addEventListener('click', () => void openGroupDiscussion(g));
        actions.appendChild(discBtn);
      }
      body.appendChild(actions);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  async function openGroupDiscussion(group) {
    const panel = document.getElementById('comm-group-discussion');
    if (!panel || !state.client) return;
    panel.hidden = false;
    const { data } = await state.client
      .from('student_group_posts')
      .select('*')
      .eq('group_id', group.id)
      .order('created_at', { ascending: true });

    panel.replaceChildren();
    panel.appendChild(makeEl('h3', 'text-base font-bold text-[#192333]', `${group.name} — Discussions`));
    const list = makeEl('div', 'space-y-2 max-h-64 overflow-y-auto');
    if (!data || !data.length) {
      list.appendChild(makeEl('p', 'text-xs text-[#64748B]', 'No messages in this group yet.'));
    } else {
      data.forEach((p) => {
        const row = makeEl('div', 'p-3 rounded-xl bg-slate-50 text-xs');
        row.appendChild(makeEl('span', 'font-bold text-[#AC002B] mr-2', profileDisplayName(p.user_id)));
        row.appendChild(document.createTextNode(p.content));
        list.appendChild(row);
      });
    }
    panel.appendChild(list);

    const form = makeEl('form', 'flex gap-2');
    const inp = makeEl('input', 'flex-1 rounded-full border-slate-200 text-xs px-3.5 py-2');
    inp.placeholder = 'Write a message to the group...';
    const btn = makeEl('button', 'comm-btn-primary !text-xs', 'Post');
    btn.type = 'submit';
    form.append(inp, btn);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!inp.value.trim()) return;
      await state.client.from('student_group_posts').insert({ group_id: group.id, user_id: state.user.id, content: inp.value.trim() });
      await openGroupDiscussion(group);
    });
    panel.appendChild(form);
  }

  function setupGroupForm() {
    const toggle = document.getElementById('comm-toggle-group-form');
    const form = document.getElementById('comm-group-form');
    if (toggle && form) toggle.addEventListener('click', () => { form.hidden = !form.hidden; });
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!requireAuthAction()) return;
      const name = document.getElementById('comm-group-name').value.trim();
      const category = document.getElementById('comm-group-category').value;
      const description = document.getElementById('comm-group-desc').value.trim();
      const file = document.getElementById('comm-group-cover').files?.[0];
      const coverUrl = file ? await uploadMediaFile(file, 'groups') : '';
      const { data, error } = await state.client.from('student_groups').insert({
        creator_id: state.user.id,
        name,
        category,
        description,
        cover_url: coverUrl || null
      }).select().single();
      if (!error && data) {
        await state.client.from('student_group_members').insert({ group_id: data.id, user_id: state.user.id, role: 'admin' });
        form.reset();
        form.hidden = true;
        await loadGroups();
      }
    });
  }

  // --- 5. EVENTS & MEETUPS ---

  async function loadMeetups() {
    if (!state.client) {
      state.meetups = [];
      renderMeetups();
      return;
    }
    const [mRes, pRes] = await Promise.all([
      state.client.from('student_meetups').select('*').order('event_date', { ascending: true }),
      state.client.from('student_meetup_participants').select('*')
    ]);
    const participants = pRes.data || [];
    state.meetupJoined = new Set(
      state.user ? participants.filter((p) => p.user_id === state.user.id).map((p) => p.meetup_id) : []
    );
    state.meetups = (mRes.data || []).map((m) => ({
      ...m,
      participantCount: participants.filter((p) => p.meetup_id === m.id).length
    }));
    renderMeetups();
  }

  function renderMeetups() {
    const grid = document.getElementById('comm-meetups-grid');
    if (!grid) return;
    grid.replaceChildren();

    const cat = document.getElementById('comm-meetup-category-filter')?.value || '';
    const locQ = (document.getElementById('comm-meetup-location-filter')?.value || '').trim().toLowerCase();
    const bState = state.meetupBudgetFilter ? state.meetupBudgetFilter.getState() : null;
    const bConf = state.meetupBudgetFilter ? state.meetupBudgetFilter.getConfig() : null;

    let items = state.meetups.filter((m) => {
      if (cat && m.category !== cat) return false;
      if (locQ && !`${m.location_name} ${m.location_address}`.toLowerCase().includes(locQ)) return false;
      if (bState && bConf && bState.maxBudget < bConf.max) {
        if ((m.estimated_cost_pln || 0) > bState.maxBudget) return false;
      }
      return true;
    });

    if (bState && bState.sortLowestFirst) {
      items = [...items].sort((a, b) => (a.estimated_cost_pln || 0) - (b.estimated_cost_pln || 0));
    }

    if (!items.length) {
      grid.appendChild(makeEl('div', 'col-span-full comm-card p-6 text-center text-sm text-[#64748B]', 'No student activities matched these filters yet.'));
      return;
    }

    items.forEach((m) => {
      const card = makeEl('article', 'comm-card p-5 flex flex-col justify-between gap-4');
      const top = makeEl('div', 'space-y-2');
      top.appendChild(makeEl('span', 'px-2.5 py-0.5 rounded-full bg-[#FDE8E8] text-[#AC002B] text-[11px] font-bold uppercase', `${m.category} · ${m.estimated_cost_pln > 0 ? `${m.estimated_cost_pln} PLN` : 'Free'}`));
      top.appendChild(makeEl('h3', 'text-base font-bold text-[#192333]', m.title));
      top.appendChild(makeEl('p', 'text-xs font-semibold text-[#192333]', `${m.event_date} at ${m.event_time}`));
      top.appendChild(makeEl('p', 'text-xs text-[#64748B]', `${m.location_name} · ${m.location_address}`));
      top.appendChild(makeEl('p', 'text-xs text-[#475569]', m.description));
      top.appendChild(makeEl('p', 'text-xs font-bold text-[#047857]', `${m.participantCount} / ${m.participant_limit} participants`));
      card.appendChild(top);

      const joined = state.meetupJoined.has(m.id);
      const actions = makeEl('div', 'flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100');
      const joinBtn = makeEl('button', joined ? 'comm-btn-secondary !py-1.5 !px-3.5 !text-xs' : 'comm-btn-primary !py-1.5 !px-3.5 !text-xs', joined ? 'Leave Activity' : 'Join Activity');
      joinBtn.type = 'button';
      joinBtn.disabled = !joined && m.participantCount >= m.participant_limit;
      joinBtn.addEventListener('click', async () => {
        if (!requireAuthAction()) return;
        if (joined) {
          await state.client.from('student_meetup_participants').delete().eq('meetup_id', m.id).eq('user_id', state.user.id);
        } else {
          await state.client.from('student_meetup_participants').insert({ meetup_id: m.id, user_id: state.user.id });
          await notifyUser(m.creator_id, 'meetup_update', m.id, `${profileDisplayName(state.user.id)} joined "${m.title}".`);
        }
        await loadMeetups();
      });

      const dirA = makeEl('a', 'comm-btn-secondary !py-1.5 !px-3.5 !text-xs', 'Directions');
      dirA.href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${m.location_name}, ${m.location_address}`)}&travelmode=transit`;
      dirA.target = '_blank';
      dirA.rel = 'noopener noreferrer';

      actions.append(joinBtn, dirA);
      card.appendChild(actions);
      grid.appendChild(card);
    });
  }

  function setupMeetupForm() {
    const toggle = document.getElementById('comm-toggle-meetup-form');
    const form = document.getElementById('comm-meetup-form');
    if (toggle && form) toggle.addEventListener('click', () => { form.hidden = !form.hidden; });
    document.getElementById('comm-meetup-category-filter')?.addEventListener('change', renderMeetups);
    document.getElementById('comm-meetup-location-filter')?.addEventListener('input', renderMeetups);

    if (global.NaviBudgetFilter) {
      state.meetupBudgetFilter = global.NaviBudgetFilter.create({
        screen: 'events',
        container: 'comm-meetups-budget',
        onChange: () => renderMeetups()
      });
    }

    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!requireAuthAction()) return;
      const { data, error } = await state.client.from('student_meetups').insert({
        creator_id: state.user.id,
        title: document.getElementById('comm-meetup-title').value.trim(),
        category: document.getElementById('comm-meetup-category').value,
        location_name: document.getElementById('comm-meetup-loc-name').value.trim(),
        location_address: document.getElementById('comm-meetup-loc-addr').value.trim(),
        event_date: document.getElementById('comm-meetup-date').value,
        event_time: document.getElementById('comm-meetup-time').value,
        participant_limit: Number(document.getElementById('comm-meetup-limit').value || 15),
        estimated_cost_pln: Number(document.getElementById('comm-meetup-cost').value || 0),
        description: document.getElementById('comm-meetup-desc').value.trim()
      }).select().single();
      if (!error && data) {
        await state.client.from('student_meetup_participants').insert({ meetup_id: data.id, user_id: state.user.id });
        form.reset();
        form.hidden = true;
        await loadMeetups();
      }
    });
  }

  // --- 6. PROFILE & NOTIFICATIONS ---

  function renderProfileEditor() {
    if (!state.user) return;
    const p = state.profilesMap.get(state.user.id) || {};
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val || ''; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = val !== false; };

    setVal('comm-prof-first', p.first_name);
    setVal('comm-prof-last', p.last_name);
    setVal('comm-prof-uni', p.university);
    setVal('comm-prof-bio', p.bio);
    setVal('comm-prof-langs', Array.isArray(p.languages) ? p.languages.join(', ') : '');
    setVal('comm-prof-interests', Array.isArray(p.interests) ? p.interests.join(', ') : '');
    setChk('comm-priv-discover', p.is_discoverable);
    setChk('comm-priv-uni', p.show_university);
    setChk('comm-priv-interests', p.show_interests);
    setChk('comm-priv-langs', p.show_languages);

    const avImg = document.getElementById('comm-profile-avatar-preview');
    if (avImg && p.avatar_url) {
      avImg.src = p.avatar_url;
      avImg.hidden = false;
    }

    const summary = document.getElementById('comm-profile-summary');
    if (summary) {
      const connCount = state.connections.filter((c) => c.status === 'accepted').length;
      const postCount = state.posts.filter((x) => x.user_id === state.user.id).length;
      summary.replaceChildren(
        makeEl('h3', 'text-sm font-bold text-[#192333]', 'Your Activity Summary'),
        makeEl('p', '', `Accepted connections: ${connCount}`),
        makeEl('p', '', `Published posts: ${postCount}`),
        makeEl('p', '', `Joined groups: ${state.groupMemberships.size}`)
      );
    }
  }

  function setupProfileForm() {
    const form = document.getElementById('comm-profile-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!requireAuthAction()) return;
      const file = document.getElementById('comm-profile-avatar-file')?.files?.[0];
      const existing = state.profilesMap.get(state.user.id) || {};
      const avatarUrl = file ? await uploadMediaFile(file, 'avatars') : existing.avatar_url;

      const splitCsv = (id) => String(document.getElementById(id).value || '')
        .split(',').map((s) => s.trim()).filter(Boolean);

      await state.client.from('profiles').upsert({
        id: state.user.id,
        first_name: document.getElementById('comm-prof-first').value.trim(),
        last_name: document.getElementById('comm-prof-last').value.trim(),
        university: document.getElementById('comm-prof-uni').value.trim(),
        bio: document.getElementById('comm-prof-bio').value.trim(),
        languages: splitCsv('comm-prof-langs'),
        interests: splitCsv('comm-prof-interests'),
        avatar_url: avatarUrl || null,
        is_discoverable: document.getElementById('comm-priv-discover').checked,
        show_university: document.getElementById('comm-priv-uni').checked,
        show_interests: document.getElementById('comm-priv-interests').checked,
        show_languages: document.getElementById('comm-priv-langs').checked,
        updated_at: new Date().toISOString()
      });

      const savedEl = document.getElementById('comm-profile-saved');
      if (savedEl) {
        savedEl.hidden = false;
        window.setTimeout(() => { savedEl.hidden = true; }, 2500);
      }
      await loadProfilesAndConnections();
    });
  }

  async function loadNotifications() {
    const list = document.getElementById('comm-notifications-list');
    const badge = document.getElementById('comm-notif-badge');
    if (!state.client || !state.user) {
      if (list) list.replaceChildren(makeEl('p', 'text-xs text-[#64748B]', 'Sign in to view notifications.'));
      return;
    }

    const { data } = await state.client
      .from('community_notifications')
      .select('*')
      .eq('recipient_id', state.user.id)
      .order('created_at', { ascending: false })
      .limit(25);

    state.notifications = data || [];
    const unread = state.notifications.filter((n) => !n.is_read).length;
    if (badge) {
      badge.textContent = String(unread);
      badge.hidden = unread === 0;
    }

    if (list) {
      list.replaceChildren();
      if (!state.notifications.length) {
        list.appendChild(makeEl('p', 'text-xs text-[#64748B]', 'No notifications yet.'));
        return;
      }
      state.notifications.forEach((n) => {
        const row = makeEl('div', `p-3 rounded-xl border text-xs ${n.is_read ? 'bg-white border-slate-100 text-[#64748B]' : 'bg-[#FDE8E8]/40 border-[#AC002B]/20 text-[#192333] font-semibold'}`);
        row.appendChild(makeEl('p', '', n.message));
        row.appendChild(makeEl('span', 'text-[10px] opacity-75', formatRelativeTime(n.created_at)));
        list.appendChild(row);
      });
    }
  }

  function setupRealtime() {
    if (!state.client || !state.user || state.realtimeChannel) return;
    state.realtimeChannel = state.client
      .channel('navi-community-realtime')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_messages', filter: `recipient_id=eq.${state.user.id}` }, (payload) => {
        if (state.activeChatPeerId && payload.new && payload.new.sender_id === state.activeChatPeerId) {
          void loadConversation(state.activeChatPeerId);
        }
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'community_notifications', filter: `recipient_id=eq.${state.user.id}` }, () => {
        void loadNotifications();
      })
      .subscribe();
  }

  async function refreshAllData() {
    await loadProfilesAndConnections();
    await Promise.all([loadFeed(), loadGroups(), loadMeetups(), loadNotifications()]);
  }

  async function init() {
    setupShell();
    renderFeedFilters();
    renderGroupFilters();
    setupPostComposer();
    setupChatForm();
    setupGroupForm();
    setupMeetupForm();
    setupProfileForm();

    document.getElementById('comm-student-search')?.addEventListener('input', renderStudentsDirectory);
    document.getElementById('comm-student-interest-filter')?.addEventListener('change', renderStudentsDirectory);
    document.getElementById('comm-mark-notifs-read')?.addEventListener('click', async () => {
      if (!state.client || !state.user) return;
      await state.client.from('community_notifications').update({ is_read: true }).eq('recipient_id', state.user.id).eq('is_read', false);
      await loadNotifications();
    });

    state.client = global.NaviAuth ? global.NaviAuth.getClient() : null;
    if (!state.client) {
      showBanner('Supabase is not configured yet. Configure supabase-config.js and run community-schema.sql to activate the live Student Community.', false);
      renderFeed();
      renderStudentsDirectory();
      renderChatContacts();
      renderGroups();
      renderMeetups();
      void loadNotifications();
      if (window.location.hash === '#messages') switchTab('messages');
      return;
    }

    const session = await global.NaviAuth.getSession();
    state.user = session ? session.user : null;
    if (!state.user) {
      showBanner('You are browsing as a guest. Sign in to create posts, connect with students, message, or join groups.', true);
    } else {
      hideBanner();
      setupRealtime();
    }

    await refreshAllData();
    if (window.location.hash === '#messages') switchTab('messages');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => void init());
  } else {
    void init();
  }
})(window);
