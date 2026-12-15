/* ==========================================================================
   Navi Wrocławska — Student Messaging Controller
   ========================================================================== */
(function initMessagingApp(global) {
  'use strict';

  const data = global.NaviMessagingMockData;
  if (!data) return;

  const state = {
    conversations: data.MOCK_CONVERSATIONS.map((c) => ({
      ...c,
      messages: [...c.messages]
    })),
    activeId: 'alex-m',
    filter: 'all',
    search: '',
    mobileChatOpen: false
  };

  function refreshIcons() {
    if (global.lucide && typeof global.lucide.createIcons === 'function') {
      global.lucide.createIcons();
    }
  }

  function getActiveConversation() {
    return state.conversations.find((c) => c.id === state.activeId) || state.conversations[0];
  }

  function selectConversation(id) {
    state.activeId = id;
    const conv = getActiveConversation();
    if (conv) conv.unread = 0;
    state.mobileChatOpen = true;
    document.getElementById('msg-shell')?.classList.add('is-mobile-chat-open');
    renderConversationList();
    renderActiveConversation();
  }

  function renderConversationList() {
    const listEl = document.getElementById('msg-conv-list');
    if (!listEl) return;

    const q = state.search.trim().toLowerCase();
    const filtered = state.conversations.filter((c) => {
      if (state.filter === 'unread' && c.unread <= 0) return false;
      if (state.filter === 'groups' && !c.isGroup) return false;
      if (q && !c.name.toLowerCase().includes(q) && !c.latestMessage.toLowerCase().includes(q)) return false;
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = '<div class="p-6 text-center text-sm text-[#6B7280]">No conversations found.</div>';
      return;
    }

    listEl.innerHTML = '';
    filtered.forEach((conv) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `msg-conv-item ${conv.id === state.activeId ? 'is-active' : ''}`;
      btn.innerHTML = `
        <div class="msg-avatar-wrap">
          <img class="msg-avatar" src="${conv.avatar || data.FALLBACK_AVATAR}" alt="${conv.name}" onerror="this.src='${data.FALLBACK_AVATAR}'" />
          ${conv.online && !conv.isGroup ? '<span class="msg-online-dot"></span>' : ''}
        </div>
        <div class="msg-conv-info">
          <div class="msg-conv-top">
            <span class="msg-conv-name">${conv.name}</span>
            <span class="msg-conv-time">${conv.timestamp}</span>
          </div>
          <div class="msg-conv-bottom">
            <span class="msg-conv-preview">${conv.latestMessage}</span>
            ${conv.unread > 0 ? `<span class="msg-unread-badge">${conv.unread}</span>` : ''}
          </div>
        </div>
      `;
      btn.addEventListener('click', () => selectConversation(conv.id));
      listEl.appendChild(btn);
    });
  }

  function renderActiveConversation() {
    const conv = getActiveConversation();
    if (!conv) return;

    const headerAvatar = document.getElementById('msg-header-avatar');
    const headerName = document.getElementById('msg-header-name');
    const headerStatus = document.getElementById('msg-header-status');
    const historyEl = document.getElementById('msg-history');

    if (headerAvatar) {
      headerAvatar.src = conv.avatar || data.FALLBACK_AVATAR;
      headerAvatar.onerror = () => { headerAvatar.src = data.FALLBACK_AVATAR; };
    }
    if (headerName) headerName.textContent = conv.name;
    if (headerStatus) headerStatus.textContent = conv.statusText;

    if (!historyEl) return;
    historyEl.innerHTML = '';

    let lastDate = '';
    conv.messages.forEach((m) => {
      if (m.date && m.date !== lastDate) {
        lastDate = m.date;
        const sep = document.createElement('div');
        sep.className = 'msg-date-sep';
        sep.textContent = m.date;
        historyEl.appendChild(sep);
      }

      const row = document.createElement('div');
      row.className = `msg-bubble-row ${m.from === 'me' ? 'is-me' : 'is-them'}`;

      const avatarHtml = m.from === 'them'
        ? `<img class="msg-bubble-avatar" src="${conv.avatar || data.FALLBACK_AVATAR}" alt="${m.sender}" onerror="this.src='${data.FALLBACK_AVATAR}'" />`
        : '';

      const imageHtml = m.image
        ? `<img class="msg-bubble-img" src="${m.image}" alt="Shared photo" onerror="this.src='${data.FALLBACK_PHOTO}'" />`
        : '';

      const pdfHtml = m.attachment
        ? `<div class="msg-pdf-card" onclick="alert('Previewing mock attachment: ${m.attachment.name}')">
             <i data-lucide="file-text" class="w-5 h-5 text-[#B50036] shrink-0"></i>
             <div class="min-w-0">
               <div class="text-xs font-bold truncate">${m.attachment.name}</div>
               <div class="text-[11px] text-[#6B7280]">${m.attachment.size} · PDF</div>
             </div>
           </div>`
        : '';

      const checksHtml = m.from === 'me'
        ? '<i data-lucide="check-check" class="w-3.5 h-3.5"></i>'
        : '';

      row.innerHTML = `
        ${avatarHtml}
        <div class="msg-bubble ${m.from === 'me' ? 'is-me' : 'is-them'}">
          ${conv.isGroup && m.from === 'them' ? `<div class="text-[11px] font-bold text-[#B50036] mb-0.5">${m.sender}</div>` : ''}
          <div>${m.text}</div>
          ${imageHtml}
          ${pdfHtml}
          <div class="msg-bubble-meta">
            <span>${m.time}</span>
            ${checksHtml}
          </div>
        </div>
      `;
      historyEl.appendChild(row);
    });

    historyEl.scrollTop = historyEl.scrollHeight;
    refreshIcons();
  }

  function sendMessage(text, extraImage) {
    const conv = getActiveConversation();
    if (!conv || (!text && !extraImage)) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    conv.messages.push({
      id: `msg-${Date.now()}`,
      date: 'Today',
      from: 'me',
      sender: 'Me',
      time: timeStr,
      text: text || 'Shared a photo',
      image: extraImage || undefined
    });
    conv.latestMessage = text || 'Shared a photo';
    conv.timestamp = timeStr;

    renderConversationList();
    renderActiveConversation();
  }

  function openCallModal(mode) {
    const conv = getActiveConversation();
    const modal = document.getElementById('msg-call-modal');
    if (!conv || !modal) return;
    document.getElementById('msg-call-avatar').src = conv.avatar || data.FALLBACK_AVATAR;
    document.getElementById('msg-call-name').textContent = conv.name;
    document.getElementById('msg-call-status').textContent = mode === 'video' ? 'Video calling…' : 'Voice calling…';
    modal.hidden = false;
    refreshIcons();
  }

  function openNewConvModal() {
    const modal = document.getElementById('msg-new-modal');
    if (!modal) return;
    renderNewConvList('');
    modal.hidden = false;
    refreshIcons();
  }

  function renderNewConvList(query) {
    const listEl = document.getElementById('msg-new-student-list');
    if (!listEl) return;
    const q = query.trim().toLowerCase();
    const students = data.SUGGESTED_STUDENTS.filter(
      (s) => !q || s.name.toLowerCase().includes(q) || s.programme.toLowerCase().includes(q)
    );
    listEl.innerHTML = '';
    students.forEach((s) => {
      const row = document.createElement('div');
      row.className = 'flex items-center justify-between gap-3 py-2.5 border-b border-[#F3F4F6]';
      row.innerHTML = `
        <div class="flex items-center gap-3 min-w-0">
          <img class="msg-avatar" style="width:40px;height:40px;" src="${s.avatar}" alt="${s.name}" onerror="this.src='${data.FALLBACK_AVATAR}'" />
          <div class="min-w-0">
            <div class="text-sm font-bold text-[#171717] truncate">${s.name}</div>
            <div class="text-xs text-[#6B7280] truncate">${s.programme}</div>
          </div>
        </div>
        <button type="button" class="px-3 py-1.5 rounded-lg bg-[#B50036] text-white text-xs font-bold border-0 cursor-pointer">Start</button>
      `;
      row.querySelector('button').addEventListener('click', () => {
        let existing = state.conversations.find((c) => c.name === s.name);
        if (!existing) {
          existing = {
            id: s.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
            name: s.name,
            isGroup: false,
            online: s.online,
            statusText: s.online ? 'Online' : 'Offline',
            avatar: s.avatar,
            latestMessage: 'New conversation',
            timestamp: 'Now',
            unread: 0,
            messages: []
          };
          state.conversations.unshift(existing);
        }
        document.getElementById('msg-new-modal').hidden = true;
        selectConversation(existing.id);
      });
      listEl.appendChild(row);
    });
  }

  function bindEvents() {
    document.getElementById('msg-search-input')?.addEventListener('input', (e) => {
      state.search = e.target.value;
      renderConversationList();
    });

    document.querySelectorAll('.msg-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.filter = btn.dataset.filter;
        document.querySelectorAll('.msg-filter-btn').forEach((b) => {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        renderConversationList();
      });
    });

    document.getElementById('msg-back-btn')?.addEventListener('click', () => {
      state.mobileChatOpen = false;
      document.getElementById('msg-shell')?.classList.remove('is-mobile-chat-open');
    });

    const inputEl = document.getElementById('msg-composer-input');
    inputEl?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const text = inputEl.value.trim();
        if (text) {
          sendMessage(text);
          inputEl.value = '';
        }
      }
    });

    document.getElementById('msg-send-btn')?.addEventListener('click', () => {
      const text = inputEl?.value.trim();
      if (text) {
        sendMessage(text);
        inputEl.value = '';
      }
    });

    document.getElementById('msg-attach-btn')?.addEventListener('click', () => {
      sendMessage('Shared a photo of Wrocław Market Square', 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=700&q=80');
    });

    const emojiPopover = document.getElementById('msg-emoji-popover');
    document.getElementById('msg-emoji-btn')?.addEventListener('click', () => {
      if (emojiPopover) emojiPopover.hidden = !emojiPopover.hidden;
    });
    emojiPopover?.querySelectorAll('.msg-emoji-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (inputEl) inputEl.value += btn.textContent;
        emojiPopover.hidden = true;
        inputEl?.focus();
      });
    });

    document.getElementById('msg-voice-call-btn')?.addEventListener('click', () => openCallModal('voice'));
    document.getElementById('msg-video-call-btn')?.addEventListener('click', () => openCallModal('video'));
    document.getElementById('msg-call-end-btn')?.addEventListener('click', () => {
      document.getElementById('msg-call-modal').hidden = true;
    });

    document.getElementById('msg-new-conv-btn')?.addEventListener('click', openNewConvModal);
    document.getElementById('msg-new-close-btn')?.addEventListener('click', () => {
      document.getElementById('msg-new-modal').hidden = true;
    });
    document.getElementById('msg-new-search')?.addEventListener('input', (e) => {
      renderNewConvList(e.target.value);
    });
  }

  function init() {
    const params = new URLSearchParams(global.location.search);
    const chatParam = params.get('chat');
    if (chatParam) {
      const match = state.conversations.find((c) => c.name.toLowerCase() === chatParam.toLowerCase());
      if (match) {
        state.activeId = match.id;
        match.unread = 0;
        state.mobileChatOpen = true;
        document.getElementById('msg-shell')?.classList.add('is-mobile-chat-open');
      }
    }
    bindEvents();
    renderConversationList();
    renderActiveConversation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
