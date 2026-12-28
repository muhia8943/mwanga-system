// Supabase > Project Settings > API
// - url:     "Project URL"
// - anonKey: "anon public" key (safe to ship in the browser; Row Level Security protects the data)
// NEVER put the service_role key here.
export const environment = {
  supabaseUrl: 'https://qvokousjylnrlkyixpkc.supabase.co',
  supabaseAnonKey: 'sb_publishable_Qq79M4QMA41woWa9PFKTNA_sLr5hVAa',
  // Where Supabase should send people after clicking the password-reset email link.
  siteUrl: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:4200',
};
