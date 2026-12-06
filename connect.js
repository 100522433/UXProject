(function initializeConnect(global) {
  'use strict';

  const PROFILE_COLUMNS = 'id, display_name, university, nationality, bio, languages, interests, avatar_path, is_discoverable, updated_at';
  const state = {
    client: null,
    user: null,
    profile: null,
    profiles: [],
    profilesById: new Map(),
    connections: [],
    blockedIds: new Set(),
    activeTab: 'discover',
    activePeerId: null,
    studentDialogPeerId: null,
    messages: [],
    signedAvatarUrls: new Map(),
    realtimeChannel: null,
    clearAvatar: false
  };

  const byId = (id) => document.getElementById(id);

  function makeEl(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function announce(message, type) {
    const notice = byId('connect-notice');
    notice.textContent = message;
    notice.className = `connect-notice${type ? ` is-${type}` : ''}`;
    notice.hidden = false;
  }

  function errorMessage(error, fallback) {
    return error && error.message ? error.message : fallback;
  }

  function displayName(profile) {
    return profile && profile.display_name ? profile.display_name : 'Navi student';
  }

  function initials(profile) {
    const name = displayName(profile).trim();
    return name.split(/\s+/).slice(0, 2).map((part) => part.charAt(0)).join('').toUpperCase() || 'S';
  }

  function profileFor(id) {
    return state.profilesById.get(id) || { id, display_name: 'Navi student', interests: [], languages: [] };
  }

  function setEmpty(container, message) {
    container.replaceChildren(makeEl('div', 'connect-list-empty', message));
  }

  async function signedAvatarUrl(profile) {
    if (!profile || !profile.avatar_path) return null;
    const cached = state.signedAvatarUrls.get(profile.avatar_path);
    if (cached && cached.expiresAt > Date.now()) return cached.url;

    const { data, error } = await state.client.storage
      .from('connect-avatars')
      .createSignedUrl(profile.avatar_path, 3600);
    if (error) return null;
    if (!data || !data.signedUrl) return null;
    state.signedAvatarUrls.set(profile.avatar_path, { url: data.signedUrl, expiresAt: Date.now() + 3500000 });
    return data.signedUrl;
  }

  async function createAvatar(profile, className) {
    const avatar = makeEl('div', `connect-avatar${className ? ` ${className}` : ''}`, initials(profile));
    if (profile && profile.avatar_path) {
      const url = await signedAvatarUrl(profile);
      if (url) {
        const image = document.createElement('img');
        image.src = url;
        image.alt = `${displayName(profile)} profile picture`;
        image.addEventListener('error', () => {
          image.remove();
          avatar.textContent = initials(profile);
        }, { once: true });
        avatar.replaceChildren(image);
      }
    }
    return avatar;
  }

  function button(label, action, id, className) {
    const element = makeEl('button', `connect-button${className ? ` ${className}` : ''}`, label);
    element.type = 'button';
    element.dataset.action = action;
    if (id) element.dataset.userId = id;
    return element;
  }

  function connectionFor(peerId) {
    return state.connections.find((connection) => connection.status !== 'declined' && (
      (connection.requester_id === state.user.id && connection.addressee_id === peerId)
      || (connection.requester_id === peerId && connection.addressee_id === state.user.id)
    )) || state.connections.find((connection) => (
      connection.status === 'declined'
      && ((connection.requester_id === state.user.id && connection.addressee_id === peerId)
        || (connection.requester_id === peerId && connection.addressee_id === state.user.id))
    ));
  }

  function tab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('[data-connect-tab]').forEach((item) => {
      item.setAttribute('aria-selected', item.dataset.connectTab === tabId ? 'true' : 'false');
    });
    document.querySelectorAll('[data-connect-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.connectPanel !== tabId;
    });
    if (tabId === 'messages') void refreshThreads().catch((error) => announce(errorMessage(error, 'Could not load conversations.')));
  }

  async function loadData() {
    const userId = state.user.id;
    const results = await Promise.all([
      state.client.from('public_profiles').select(PROFILE_COLUMNS).order('display_name'),
      state.client.from('public_profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle(),
      state.client.from('connections').select('id, requester_id, addressee_id, status, created_at, updated_at')
        .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`),
      state.client.from('blocked_users').select('blocked_user_id').eq('blocker_id', userId)
    ]);
    const [profilesResult, ownResult, connectionsResult, blocksResult] = results;
    [profilesResult, ownResult, connectionsResult, blocksResult].forEach((result) => {
      if (result.error) throw result.error;
    });

    state.profile = ownResult.data || null;
    state.profiles = profilesResult.data || [];
    state.profilesById = new Map(state.profiles.map((profile) => [profile.id, profile]));
    if (state.profile) state.profilesById.set(userId, state.profile);
    state.connections = connectionsResult.data || [];
    state.blockedIds = new Set((blocksResult.data || []).map((block) => block.blocked_user_id));
  }

  function refreshFilterOptions(selectId, values) {
    const select = byId(selectId);
    const firstOption = select.querySelector('option');
    select.replaceChildren(firstOption);
    [...new Set(values.flat().filter((value) => typeof value === 'string' && value.trim()))]
      .sort((a, b) => a.localeCompare(b))
      .forEach((value) => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
      });
  }

  function renderFilters() {
    refreshFilterOptions('connect-filter-university', state.profiles.map((profile) => profile.university || ''));
    refreshFilterOptions('connect-filter-nationality', state.profiles.map((profile) => profile.nationality || ''));
    refreshFilterOptions('connect-filter-language', state.profiles.map((profile) => profile.languages || []));
    refreshFilterOptions('connect-filter-interest', state.profiles.map((profile) => profile.interests || []));
  }

  function filteredProfiles() {
    const query = byId('connect-search').value.trim().toLocaleLowerCase();
    const university = byId('connect-filter-university').value;
    const nationality = byId('connect-filter-nationality').value;
    const language = byId('connect-filter-language').value;
    const interest = byId('connect-filter-interest').value;

    return state.profiles.filter((profile) => {
      if (profile.id === state.user.id || state.blockedIds.has(profile.id)) return false;
      if (university && profile.university !== university) return false;
      if (nationality && profile.nationality !== nationality) return false;
      if (language && !(profile.languages || []).includes(language)) return false;
      if (interest && !(profile.interests || []).includes(interest)) return false;
      if (!query) return true;
      const fields = [
        profile.display_name,
        profile.university,
        profile.nationality,
        profile.bio,
        ...(profile.languages || []),
        ...(profile.interests || [])
      ];
      return fields.some((value) => String(value || '').toLocaleLowerCase().includes(query));
    });
  }

  function connectionActions(profile) {
    const current = connectionFor(profile.id);
    if (!current) return [button('Connect', 'request', profile.id, 'connect-button-primary')];
    if (current.status === 'accepted') {
      const connected = button('Connected', 'view', profile.id);
      connected.disabled = true;
      return [button('Message', 'message', profile.id, 'connect-button-primary'), connected];
    }
    if (current.status === 'pending') {
      if (current.requester_id === state.user.id) {
        const sent = button('Request sent', 'view', profile.id);
        sent.disabled = true;
        return [sent, button('Cancel', 'cancel-request', profile.id)];
      }
      return [button('Accept', 'accept', profile.id, 'connect-button-primary')];
    }
    return [button('Connect', 'request', profile.id, 'connect-button-primary')];
  }

  function appendProfileTools(actions, profileId) {
    actions.append(
      button('Block', 'block', profileId, 'connect-button-quiet'),
      button('Report', 'report', profileId, 'connect-button-quiet')
    );
  }

  async function renderStudentCard(profile, connected) {
    const card = makeEl('article', 'connect-student-card');
    const header = makeEl('div', 'connect-card-top');
    header.appendChild(await createAvatar(profile));
    const identity = makeEl('div');
    identity.appendChild(makeEl('h3', 'connect-card-name', displayName(profile)));
    identity.appendChild(makeEl('p', 'connect-card-university', profile.university || 'University not shared'));
    header.appendChild(identity);
    card.appendChild(header);

    card.appendChild(makeEl('p', 'connect-card-bio', profile.bio || 'This student has not added a bio yet.'));

    const interests = makeEl('div', 'connect-tags');
    const myInterests = new Set((state.profile && state.profile.interests || []).map((item) => item.toLocaleLowerCase()));
    const sharedInterests = (profile.interests || [])
      .filter((interest) => myInterests.has(interest.toLocaleLowerCase()))
      .slice(0, 4);
    if (sharedInterests.length) {
      sharedInterests.forEach((interest) => interests.appendChild(makeEl('span', 'connect-tag is-shared', interest)));
    } else {
      interests.appendChild(makeEl('span', 'connect-tag', 'No shared interests yet'));
    }
    card.appendChild(interests);

    const actions = makeEl('div', 'connect-card-actions');
    actions.append(button('View profile', 'view', profile.id));
    if (connected) {
      actions.append(
        button('Message', 'message', profile.id, 'connect-button-primary'),
        button('Remove', 'remove', profile.id, 'connect-button-quiet')
      );
    } else {
      connectionActions(profile).forEach((item) => actions.appendChild(item));
    }
    appendProfileTools(actions, profile.id);
    card.appendChild(actions);
    return card;
  }

  async function renderDiscover() {
    const grid = byId('connect-discover-list');
    grid.replaceChildren();
    const profiles = filteredProfiles();
    if (!profiles.length) {
      setEmpty(grid, state.profiles.filter((profile) => profile.id !== state.user.id).length
        ? 'No student profiles match these filters. Try changing your search.'
        : 'No discoverable student profiles yet. When students choose to share a profile, they’ll appear here.');
      return;
    }
    for (const profile of profiles) grid.appendChild(await renderStudentCard(profile, false));
  }

  async function renderConnections() {
    const grid = byId('connect-connections-list');
    grid.replaceChildren();
    const accepted = state.connections.filter((connection) => connection.status === 'accepted');
    if (!accepted.length) {
      setEmpty(grid, 'Your connections will appear here after a student accepts your request.');
      return;
    }
    for (const connection of accepted) {
      const peerId = connection.requester_id === state.user.id ? connection.addressee_id : connection.requester_id;
      if (state.blockedIds.has(peerId)) continue;
      grid.appendChild(await renderStudentCard(profileFor(peerId), true));
    }
    if (!grid.children.length) setEmpty(grid, 'No connections to show.');
  }

  async function requestItem(connection, incoming) {
    const peerId = incoming ? connection.requester_id : connection.addressee_id;
    const profile = profileFor(peerId);
    const item = makeEl('article', 'connect-request-item');
    item.appendChild(await createAvatar(profile));
    const info = makeEl('div', 'connect-request-info');
    info.appendChild(makeEl('strong', '', displayName(profile)));
    info.appendChild(makeEl('small', '', `${profile.university || 'University not shared'} · ${new Date(connection.created_at).toLocaleDateString()}`));
    item.appendChild(info);
    const actions = makeEl('div', 'connect-inline-actions');
    actions.appendChild(button('View', 'view', peerId));
    if (incoming) {
      const accept = button('Accept', 'accept', peerId, 'connect-button-primary');
      accept.dataset.connectionId = connection.id;
      const decline = button('Decline', 'decline', peerId, 'connect-button-quiet');
      decline.dataset.connectionId = connection.id;
      actions.append(accept, decline);
    } else {
      const cancel = button('Cancel', 'cancel-request', peerId, 'connect-button-quiet');
      cancel.dataset.connectionId = connection.id;
      actions.appendChild(cancel);
    }
    appendProfileTools(actions, peerId);
    item.appendChild(actions);
    return item;
  }

  async function renderRequests() {
    const incomingList = byId('connect-incoming-list');
    const outgoingList = byId('connect-outgoing-list');
    incomingList.replaceChildren();
    outgoingList.replaceChildren();
    const pending = state.connections.filter((connection) => connection.status === 'pending');
    const incoming = pending.filter((connection) => connection.addressee_id === state.user.id);
    const outgoing = pending.filter((connection) => connection.requester_id === state.user.id);
    const badge = byId('connect-request-count');
    badge.textContent = String(incoming.length);
    badge.hidden = incoming.length === 0;

    if (!incoming.length) setEmpty(incomingList, 'No new requests.');
    else for (const connection of incoming) incomingList.appendChild(await requestItem(connection, true));

    if (!outgoing.length) setEmpty(outgoingList, 'Requests you send will appear here.');
    else for (const connection of outgoing) outgoingList.appendChild(await requestItem(connection, false));
  }

  function timeLabel(timestamp) {
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return '';
    return date.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  }

  async function refreshThreads() {
    const accepted = state.connections.filter((connection) => connection.status === 'accepted');
    const peerIds = accepted.map((connection) => (
      connection.requester_id === state.user.id ? connection.addressee_id : connection.requester_id
    )).filter((peerId) => !state.blockedIds.has(peerId));

    const contacts = byId('connect-chat-contacts');
    contacts.replaceChildren();
    if (!peerIds.length) {
      setEmpty(contacts, 'Connect with a student to start a private conversation.');
      byId('connect-chat-empty').hidden = false;
      byId('connect-chat-active').hidden = true;
      return;
    }

    const { data, error } = await state.client.from('messages')
      .select('id, sender_id, recipient_id, content, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw error;

    const messages = data || [];
    let unreadTotal = 0;
    for (const peerId of peerIds) {
      const peerMessages = messages.filter((message) => (
        (message.sender_id === peerId && message.recipient_id === state.user.id)
        || (message.sender_id === state.user.id && message.recipient_id === peerId)
      ));
      const unread = peerMessages.filter((message) => message.recipient_id === state.user.id && !message.read_at).length;
      unreadTotal += unread;
      const latest = peerMessages[0];
      const profile = profileFor(peerId);
      const contact = makeEl('button', `connect-chat-contact${state.activePeerId === peerId ? ' is-active' : ''}`);
      contact.type = 'button';
      contact.dataset.peerId = peerId;
      contact.appendChild(await createAvatar(profile));
      const copy = makeEl('span', 'connect-chat-contact-copy');
      copy.appendChild(makeEl('strong', '', displayName(profile)));
      copy.appendChild(makeEl('small', '', latest ? latest.content : 'Start a conversation'));
      contact.appendChild(copy);
      if (unread) contact.appendChild(makeEl('span', 'connect-unread-dot', String(unread)));
      contact.addEventListener('click', () => {
        state.activePeerId = peerId;
        void loadConversation(peerId).catch((loadError) => announce(errorMessage(loadError, 'Could not open this conversation.')));
      });
      contacts.appendChild(contact);
    }

    const unreadBadge = byId('connect-unread-count');
    unreadBadge.textContent = String(unreadTotal);
    unreadBadge.hidden = unreadTotal === 0;
    if (state.activePeerId && peerIds.includes(state.activePeerId)) {
      await loadConversation(state.activePeerId);
    } else if (!state.activePeerId) {
      byId('connect-chat-empty').hidden = false;
      byId('connect-chat-active').hidden = true;
    }
  }

  async function loadConversation(peerId) {
    const connection = connectionFor(peerId);
    if (!connection || connection.status !== 'accepted' || state.blockedIds.has(peerId)) {
      state.activePeerId = null;
      byId('connect-chat-empty').hidden = false;
      byId('connect-chat-active').hidden = true;
      await refreshThreads();
      return;
    }
    state.activePeerId = peerId;
    const userId = state.user.id;
    const { data, error } = await state.client.from('messages')
      .select('id, sender_id, recipient_id, content, read_at, created_at')
      .or(`and(sender_id.eq.${userId},recipient_id.eq.${peerId}),and(sender_id.eq.${peerId},recipient_id.eq.${userId})`)
      .order('created_at', { ascending: true })
      .limit(200);
    if (error) throw error;
    state.messages = data || [];
    renderConversation(profileFor(peerId));

    const unreadIds = state.messages
      .filter((message) => message.sender_id === peerId && message.recipient_id === userId && !message.read_at)
      .map((message) => message.id);
    if (unreadIds.length) {
      const { error: readError } = await state.client.from('messages')
        .update({ read_at: new Date().toISOString() })
        .in('id', unreadIds)
        .eq('recipient_id', userId);
      if (readError) throw readError;
      state.messages = state.messages.map((message) => (
        unreadIds.includes(message.id) ? { ...message, read_at: new Date().toISOString() } : message
      ));
      renderConversation(profileFor(peerId));
    }
    await renderThreadContactsOnly();
  }

  async function renderThreadContactsOnly() {
    const { data, error } = await state.client.from('messages')
      .select('id, sender_id, recipient_id, content, read_at, created_at')
      .order('created_at', { ascending: false })
      .limit(500);
    if (error) throw error;
    const messages = data || [];
    let unreadTotal = 0;
    for (const buttonEl of byId('connect-chat-contacts').querySelectorAll('[data-peer-id]')) {
      const peerId = buttonEl.dataset.peerId;
      const peerMessages = messages.filter((message) => (
        (message.sender_id === peerId && message.recipient_id === state.user.id)
        || (message.sender_id === state.user.id && message.recipient_id === peerId)
      ));
      const unread = peerMessages.filter((message) => message.recipient_id === state.user.id && !message.read_at).length;
      unreadTotal += unread;
      const copy = buttonEl.querySelector('.connect-chat-contact-copy');
      const last = peerMessages[0];
      const small = copy.querySelector('small');
      small.textContent = last ? last.content : 'Start a conversation';
      const existingBadge = buttonEl.querySelector('.connect-unread-dot');
      if (existingBadge) existingBadge.remove();
      if (unread) buttonEl.appendChild(makeEl('span', 'connect-unread-dot', String(unread)));
    }
    const badge = byId('connect-unread-count');
    badge.textContent = String(unreadTotal);
    badge.hidden = unreadTotal === 0;
  }

  function renderConversation(profile) {
    byId('connect-chat-empty').hidden = true;
    byId('connect-chat-active').hidden = false;
    const header = byId('connect-chat-header');
    header.replaceChildren();
    void createAvatar(profile).then((avatar) => {
      if (state.activePeerId !== profile.id) return;
      header.replaceChildren(avatar);
      const identity = makeEl('div');
      identity.appendChild(makeEl('strong', '', displayName(profile)));
      identity.appendChild(makeEl('small', '', 'Connected'));
      header.appendChild(identity);
    });

    const history = byId('connect-chat-history');
    history.replaceChildren();
    if (!state.messages.length) {
      history.appendChild(makeEl('div', 'connect-history-empty', 'Say hello and start the conversation.'));
    }
    state.messages.forEach((message) => {
      const bubble = makeEl('article', `connect-chat-message${message.sender_id === state.user.id ? ' is-mine' : ''}`);
      bubble.appendChild(makeEl('div', '', message.content));
      const time = document.createElement('time');
      time.dateTime = message.created_at;
      time.textContent = timeLabel(message.created_at);
      bubble.appendChild(time);
      history.appendChild(bubble);
    });
    history.scrollTop = history.scrollHeight;
  }

  async function renderAll() {
    renderFilters();
    await renderDiscover();
    await renderConnections();
    await renderRequests();
  }

  function findConnectionById(connectionId) {
    return state.connections.find((connection) => connection.id === connectionId);
  }

  async function sendRequest(peerId) {
    if (!peerId || peerId === state.user.id) throw new Error('You cannot send a connection request to yourself.');
    const current = connectionFor(peerId);
    if (current && current.status !== 'declined') throw new Error('A connection request or connection already exists.');
    const { error } = await state.client.from('connections').insert({
      requester_id: state.user.id,
      addressee_id: peerId,
      status: 'pending'
    });
    if (error) throw error;
    await reloadAndRender();
    announce('Connection request sent.', 'success');
  }

  async function updateConnection(connectionId, status) {
    const connection = findConnectionById(connectionId);
    if (!connection || connection.addressee_id !== state.user.id || connection.status !== 'pending') {
      throw new Error('This request is no longer available.');
    }
    const { error } = await state.client.from('connections').update({ status })
      .eq('id', connectionId)
      .eq('addressee_id', state.user.id)
      .eq('status', 'pending');
    if (error) throw error;
    await reloadAndRender();
    announce(status === 'accepted' ? 'Connection accepted.' : 'Request declined.', 'success');
  }

  async function cancelRequest(connectionId, peerId) {
    const connection = connectionId ? findConnectionById(connectionId) : connectionFor(peerId);
    if (!connection || connection.requester_id !== state.user.id || connection.status !== 'pending') {
      throw new Error('This outgoing request is no longer available.');
    }
    const { error } = await state.client.from('connections').delete()
      .eq('id', connection.id)
      .eq('requester_id', state.user.id)
      .eq('status', 'pending');
    if (error) throw error;
    await reloadAndRender();
    announce('Connection request cancelled.', 'success');
  }

  async function removeConnection(peerId) {
    const connection = connectionFor(peerId);
    if (!connection || connection.status !== 'accepted') throw new Error('This connection is no longer available.');
    if (!global.confirm(`Remove ${displayName(profileFor(peerId))} from your connections?`)) return;
    const { error } = await state.client.from('connections').delete()
      .eq('id', connection.id)
      .in('requester_id', [state.user.id, peerId])
      .in('addressee_id', [state.user.id, peerId]);
    if (error) throw error;
    if (state.activePeerId === peerId) state.activePeerId = null;
    await reloadAndRender();
    announce('Connection removed.', 'success');
  }

  async function blockUser(peerId) {
    if (!peerId || peerId === state.user.id) throw new Error('You cannot block your own account.');
    const profile = profileFor(peerId);
    if (!global.confirm(`Block ${displayName(profile)}? They won’t be able to find you or send you connection requests or messages.`)) return;
    const { error } = await state.client.from('blocked_users').insert({
      blocker_id: state.user.id,
      blocked_user_id: peerId
    });
    if (error && error.code !== '23505') throw error;
    if (state.activePeerId === peerId) state.activePeerId = null;
    if (state.studentDialogPeerId === peerId) closeDialog('connect-student-dialog');
    await reloadAndRender();
    announce(`${displayName(profile)} has been blocked.`, 'success');
  }

  function showDialog(dialogId) {
    const dialog = byId(dialogId);
    dialog.hidden = false;
    const focusTarget = dialog.querySelector('input:not([type="hidden"]), button, textarea');
    if (focusTarget) focusTarget.focus();
  }

  function closeDialog(dialogId) {
    byId(dialogId).hidden = true;
    if (dialogId === 'connect-student-dialog') state.studentDialogPeerId = null;
    if (dialogId === 'connect-profile-dialog' && window.location.hash === '#profile') {
      history.replaceState(null, '', `${location.pathname}${location.search}`);
    }
  }

  async function openStudentProfile(peerId) {
    state.studentDialogPeerId = peerId;
    const profile = profileFor(peerId);
    byId('connect-student-title').textContent = displayName(profile);
    const details = byId('connect-student-details');
    details.replaceChildren();
    details.appendChild(await createAvatar(profile, 'connect-avatar-large'));
    if (profile.university) details.appendChild(makeEl('p', 'connect-detail-university', profile.university));
    if (profile.nationality) details.appendChild(makeEl('p', 'connect-detail-meta', `From ${profile.nationality}`));
    details.appendChild(makeEl('p', 'connect-detail-bio', profile.bio || 'No biography shared yet.'));
    if (profile.languages && profile.languages.length) {
      details.appendChild(makeEl('h3', 'connect-detail-heading', 'Languages'));
      const languages = makeEl('div', 'connect-tags');
      profile.languages.forEach((value) => languages.appendChild(makeEl('span', 'connect-tag', value)));
      details.appendChild(languages);
    }
    if (profile.interests && profile.interests.length) {
      details.appendChild(makeEl('h3', 'connect-detail-heading', 'Interests'));
      const interests = makeEl('div', 'connect-tags');
      profile.interests.forEach((value) => interests.appendChild(makeEl('span', 'connect-tag', value)));
      details.appendChild(interests);
    }

    const actions = byId('connect-student-actions');
    actions.replaceChildren();
    connectionActions(profile).forEach((item) => actions.appendChild(item));
    actions.append(button('Block', 'block', peerId, 'connect-button-quiet'));
    actions.append(button('Report', 'report', peerId, 'connect-button-quiet'));
    showDialog('connect-student-dialog');
  }

  function openReport(peerId) {
    byId('connect-report-target').value = peerId;
    byId('connect-report-reason').value = '';
    byId('connect-report-error').hidden = true;
    showDialog('connect-report-dialog');
  }

  async function handleAction(action, peerId, connectionId) {
    if (action === 'request') return sendRequest(peerId);
    if (action === 'accept' || action === 'decline') {
      const connection = connectionId ? findConnectionById(connectionId) : connectionFor(peerId);
      if (!connection) throw new Error('This request is no longer available.');
      return updateConnection(connection.id, action === 'accept' ? 'accepted' : 'declined');
    }
    if (action === 'cancel-request') return cancelRequest(connectionId, peerId);
    if (action === 'remove') return removeConnection(peerId);
    if (action === 'block') return blockUser(peerId);
    if (action === 'report') return openReport(peerId);
    if (action === 'view') return openStudentProfile(peerId);
    if (action === 'message') {
      const connection = connectionFor(peerId);
      if (!connection || connection.status !== 'accepted') throw new Error('Private messages are only available between accepted connections.');
      if (!byId('connect-student-dialog').hidden) closeDialog('connect-student-dialog');
      tab('messages');
      state.activePeerId = peerId;
      await refreshThreads();
      await loadConversation(peerId);
    }
  }

  async function handleClick(event) {
    const closeButton = event.target.closest('[data-close-dialog]');
    if (closeButton) {
      closeDialog(closeButton.dataset.closeDialog);
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const { action, userId, connectionId } = actionButton.dataset;
    actionButton.disabled = true;
    try {
      await handleAction(action, userId, connectionId);
    } catch (error) {
      announce(errorMessage(error, 'That action could not be completed.'));
    } finally {
      if (actionButton.isConnected) actionButton.disabled = false;
    }
  }

  async function reloadAndRender() {
    await loadData();
    await renderAll();
    if (state.activeTab === 'messages') await refreshThreads();
    if (!byId('connect-student-dialog').hidden && state.studentDialogPeerId) {
      await openStudentProfile(state.studentDialogPeerId);
    }
  }

  function splitList(value) {
    return [...new Set(value.split(/[,;\n]/).map((item) => item.trim()).filter(Boolean))]
      .slice(0, 25)
      .map((item) => item.slice(0, 50));
  }

  async function populateProfileForm() {
    const profile = state.profile || {};
    const metadata = state.user.user_metadata || {};
    byId('connect-display-name').value = profile.display_name || metadata.full_name || metadata.first_name || '';
    byId('connect-university').value = profile.university || '';
    byId('connect-nationality').value = profile.nationality || '';
    byId('connect-bio').value = profile.bio || '';
    byId('connect-languages').value = (profile.languages || []).join(', ');
    byId('connect-interests').value = (profile.interests || []).join(', ');
    byId('connect-discoverable').checked = profile.is_discoverable === true;
    state.clearAvatar = false;
    byId('connect-avatar-file').value = '';
    const avatar = await createAvatar(profile, 'connect-avatar-large');
    byId('connect-profile-avatar').replaceWith(avatar);
    avatar.id = 'connect-profile-avatar';
    byId('connect-remove-avatar').hidden = !profile.avatar_path;
    byId('connect-profile-error').hidden = true;
  }

  async function saveProfile(event) {
    event.preventDefault();
    const errorEl = byId('connect-profile-error');
    errorEl.hidden = true;
    const submit = event.currentTarget.querySelector('[type="submit"]');
    submit.disabled = true;
    let newAvatarPath = null;
    try {
      const name = byId('connect-display-name').value.trim();
      if (!name) throw new Error('Add a display name to save your profile.');
      const bio = byId('connect-bio').value.trim();
      if (bio.length > 500) throw new Error('Your biography must be 500 characters or fewer.');

      const file = byId('connect-avatar-file').files[0];
      if (file && file.size > 5 * 1024 * 1024) throw new Error('Choose a profile picture smaller than 5 MB.');
      if (file && !['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)) {
        throw new Error('Choose a JPEG, PNG, WebP or GIF profile picture.');
      }

      let avatarPath = state.clearAvatar ? null : state.profile && state.profile.avatar_path;
      if (file) {
        const extension = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' }[file.type];
        newAvatarPath = `${state.user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${extension}`;
        const { error: uploadError } = await state.client.storage.from('connect-avatars')
          .upload(newAvatarPath, file, { contentType: file.type, upsert: false });
        if (uploadError) throw uploadError;
        avatarPath = newAvatarPath;
      }

      const oldAvatarPath = state.profile && state.profile.avatar_path;
      const profileData = {
        id: state.user.id,
        display_name: name,
        university: byId('connect-university').value.trim() || null,
        nationality: byId('connect-nationality').value.trim() || null,
        bio: bio || null,
        languages: splitList(byId('connect-languages').value),
        interests: splitList(byId('connect-interests').value),
        avatar_path: avatarPath || null,
        is_discoverable: byId('connect-discoverable').checked,
        updated_at: new Date().toISOString()
      };
      const { error: profileError } = await state.client.from('public_profiles').upsert(profileData);
      if (profileError) {
        if (newAvatarPath) {
          const { error: cleanupError } = await state.client.storage.from('connect-avatars').remove([newAvatarPath]);
          if (cleanupError) throw new Error(`${profileError.message} Uploaded picture cleanup failed: ${cleanupError.message}`);
        }
        throw profileError;
      }

      state.clearAvatar = false;
      if (oldAvatarPath && oldAvatarPath !== avatarPath) {
        const { error: removalError } = await state.client.storage.from('connect-avatars').remove([oldAvatarPath]);
        if (removalError) announce(`Profile saved, but the previous picture could not be removed: ${removalError.message}`);
      }
      state.signedAvatarUrls.delete(oldAvatarPath);
      await reloadAndRender();
      await populateProfileForm();
      closeDialog('connect-profile-dialog');
      announce('Your Connect profile has been saved.', 'success');
    } catch (error) {
      errorEl.textContent = errorMessage(error, 'Your profile could not be saved.');
      errorEl.hidden = false;
    } finally {
      submit.disabled = false;
    }
  }

  async function submitReport(event) {
    event.preventDefault();
    const errorEl = byId('connect-report-error');
    errorEl.hidden = true;
    const submit = event.currentTarget.querySelector('[type="submit"]');
    submit.disabled = true;
    try {
      const peerId = byId('connect-report-target').value;
      const reason = byId('connect-report-reason').value.trim();
      if (!peerId || peerId === state.user.id) throw new Error('Choose a valid student profile to report.');
      if (!reason) throw new Error('Add a short explanation for your report.');
      const { error } = await state.client.from('user_reports').insert({
        reporter_id: state.user.id,
        reported_user_id: peerId,
        reason
      });
      if (error) throw error;
      closeDialog('connect-report-dialog');
      announce('Your report has been submitted for review.', 'success');
    } catch (error) {
      errorEl.textContent = errorMessage(error, 'Your report could not be submitted.');
      errorEl.hidden = false;
    } finally {
      submit.disabled = false;
    }
  }

  async function sendMessage(event) {
    event.preventDefault();
    const input = byId('connect-message-input');
    const content = input.value.trim();
    if (!content || !state.activePeerId) return;
    const connection = connectionFor(state.activePeerId);
    if (!connection || connection.status !== 'accepted' || state.blockedIds.has(state.activePeerId)) {
      announce('Private messages are only available between unblocked, accepted connections.');
      return;
    }
    const buttonEl = event.currentTarget.querySelector('[type="submit"]');
    buttonEl.disabled = true;
    try {
      const { error } = await state.client.from('messages').insert({
        sender_id: state.user.id,
        recipient_id: state.activePeerId,
        content
      });
      if (error) throw error;
      input.value = '';
      await loadConversation(state.activePeerId);
    } catch (error) {
      announce(errorMessage(error, 'Your message could not be sent.'));
    } finally {
      buttonEl.disabled = false;
    }
  }

  function openProfileDialog() {
    void populateProfileForm().then(() => showDialog('connect-profile-dialog')).catch((error) => {
      announce(errorMessage(error, 'Could not open your profile settings.'));
    });
  }

  function setupMobileMenu() {
    const sidebar = byId('connect-sidebar');
    const backdrop = byId('connect-sidebar-backdrop');
    const menuButton = byId('connect-mobile-menu');
    const close = () => {
      document.body.classList.remove('sidebar-mobile-open');
      backdrop.hidden = true;
      menuButton.setAttribute('aria-expanded', 'false');
    };
    menuButton.addEventListener('click', () => {
      const open = !document.body.classList.contains('sidebar-mobile-open');
      document.body.classList.toggle('sidebar-mobile-open', open);
      backdrop.hidden = !open;
      menuButton.setAttribute('aria-expanded', String(open));
    });
    backdrop.addEventListener('click', close);
    sidebar.addEventListener('click', (event) => {
      if (event.target.closest('a')) close();
    });
  }

  function setupEvents() {
    setupMobileMenu();
    document.querySelectorAll('[data-connect-tab]').forEach((tabButton) => {
      tabButton.addEventListener('click', () => tab(tabButton.dataset.connectTab));
    });
    document.addEventListener('click', (event) => { void handleClick(event); });
    document.querySelectorAll('.connect-dialog-wrap').forEach((dialog) => {
      dialog.addEventListener('click', (event) => {
        if (event.target === dialog) closeDialog(dialog.id);
      });
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') document.querySelectorAll('.connect-dialog-wrap:not([hidden])').forEach((dialog) => closeDialog(dialog.id));
    });
    byId('connect-profile-open').addEventListener('click', openProfileDialog);
    byId('connect-profile-form').addEventListener('submit', (event) => { void saveProfile(event); });
    byId('connect-report-form').addEventListener('submit', (event) => { void submitReport(event); });
    byId('connect-message-form').addEventListener('submit', (event) => { void sendMessage(event); });

    ['connect-search', 'connect-filter-university', 'connect-filter-nationality', 'connect-filter-language', 'connect-filter-interest']
      .forEach((id) => byId(id).addEventListener(id === 'connect-search' ? 'input' : 'change', () => {
        void renderDiscover().catch((error) => announce(errorMessage(error, 'Could not filter student profiles.')));
      }));

    byId('connect-avatar-file').addEventListener('change', () => {
      const file = byId('connect-avatar-file').files[0];
      if (!file) return;
      const preview = byId('connect-profile-avatar');
      const reader = new FileReader();
      reader.addEventListener('load', () => {
        const image = document.createElement('img');
        image.src = String(reader.result);
        image.alt = 'Selected profile picture preview';
        preview.replaceChildren(image);
      });
      reader.readAsDataURL(file);
      state.clearAvatar = false;
    });
    byId('connect-remove-avatar').addEventListener('click', () => {
      state.clearAvatar = true;
      byId('connect-avatar-file').value = '';
      const avatar = makeEl('div', 'connect-avatar connect-avatar-large', initials(state.profile));
      avatar.id = 'connect-profile-avatar';
      byId('connect-profile-avatar').replaceWith(avatar);
      byId('connect-remove-avatar').hidden = true;
    });
  }

  function subscribeToMessages() {
    state.realtimeChannel = state.client.channel(`connect-messages-${state.user.id}`)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload) => {
        const message = payload.new;
        if (message.sender_id !== state.user.id && message.recipient_id !== state.user.id) return;
        void refreshThreads().catch((error) => announce(errorMessage(error, 'Could not refresh conversations.')));
      })
      .subscribe((status) => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          announce('Live message updates are unavailable. Reload the page to check for new messages.');
        }
      });
  }

  async function initialize() {
    setupEvents();
    state.client = global.NaviAuth && global.NaviAuth.getClient ? global.NaviAuth.getClient() : null;
    if (!state.client) {
      byId('connect-loading').hidden = true;
      byId('connect-auth-prompt').hidden = false;
      announce('Supabase is not configured. Configure the existing Supabase project before using Connect.');
      return;
    }

    const { data, error } = await state.client.auth.getSession();
    if (error) {
      byId('connect-loading').hidden = true;
      announce(error.message);
      return;
    }
    state.user = data && data.session ? data.session.user : null;
    if (!state.user) {
      byId('connect-loading').hidden = true;
      byId('connect-auth-prompt').hidden = false;
      return;
    }

    try {
      await loadData();
      byId('connect-profile-open').hidden = false;
      byId('connect-loading').hidden = true;
      byId('connect-app').hidden = false;
      await renderAll();
      subscribeToMessages();
      if (window.location.hash === '#profile') openProfileDialog();
    } catch (loadError) {
      byId('connect-loading').hidden = true;
      byId('connect-app').hidden = false;
      announce(`Connect could not load student data. Apply connect-schema.sql in Supabase, then reload. ${errorMessage(loadError, '')}`);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { void initialize(); }, { once: true });
  } else {
    void initialize();
  }
})(window);
