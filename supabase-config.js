// Supabase Public Client Configuration for Navi Wrocławska
// Replace the placeholder strings with your Supabase Project URL and public Anon Key.
// NEVER place a Supabase service_role key in frontend files.
window.NAVI_SUPABASE_URL = 'https://lcfravvhtherqnprigpu.supabase.co';
window.NAVI_SUPABASE_ANON_KEY = 'sb_publishable_Gsw01nbFLPN5xZdp3_n-Yg_ombn7Z3Y';

window.NAVI_AUTH_IS_CONFIGURED = function isNaviSupabaseConfigured() {
  const url = String(window.NAVI_SUPABASE_URL || '').trim();
  const key = String(window.NAVI_SUPABASE_ANON_KEY || '').trim();
  return Boolean(url && key && url.startsWith('https://'));
};
