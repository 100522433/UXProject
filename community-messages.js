(function initializeCommunityMessageBadge(global) {
  'use strict';

  async function initialize() {
    const badges = [...document.querySelectorAll('[data-community-unread-count]')];
    if (!badges.length || !global.NaviAuth) return;

    let client;
    let session;
    try {
      client = global.NaviAuth.getClient();
      session = await global.NaviAuth.getSession();
    } catch (error) {
      console.warn('[CommunityMessages] Could not access the current Supabase session.', error);
      return;
    }
    const user = session && session.user;
    if (!client || !user) return;

    const refresh = async () => {
      const { count, error } = await client
        .from('community_messages')
        .select('id', { count: 'exact', head: true })
        .eq('recipient_id', user.id)
        .is('read_at', null);
      if (error) {
        badges.forEach((badge) => { badge.hidden = true; });
        console.warn('[CommunityMessages] Could not load unread message count.', error.message);
        return;
      }

      const unreadCount = Number(count || 0);
      badges.forEach((badge) => {
        badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
        badge.hidden = unreadCount === 0;
        badge.setAttribute('aria-label', `${unreadCount} unread messages`);
      });
    };

    await refresh();
    client.channel(`navi-community-message-count-${user.id}`)
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'community_messages',
        filter: `recipient_id=eq.${user.id}`
      }, () => { void refresh(); })
      .subscribe();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => { void initialize(); }, { once: true });
  } else {
    void initialize();
  }
})(window);
