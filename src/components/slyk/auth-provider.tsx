import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
const AuthContext = createContext<{ user: User | null; loading: boolean }>({ user: null, loading: true });
export function AuthProvider({ children }: { children: ReactNode }) {
 const [user, setUser] = useState<User | null>(null); const [loading, setLoading] = useState(true); const router = useRouter(); const qc = useQueryClient();
 useEffect(() => {
  let live = true;
  const { data } = supabase.auth.onAuthStateChange((event, session) => {
   if (!['SIGNED_IN','SIGNED_OUT','USER_UPDATED'].includes(event)) return;
   if(live) { setUser(session?.user ?? null); setLoading(false); }
   if(event === 'SIGNED_OUT') qc.clear(); else void qc.invalidateQueries();
   void router.invalidate();
  });
  void supabase.auth.getUser().then(({ data }) => { if(live) { setUser(data.user); setLoading(false); } });
  return () => { live=false; data.subscription.unsubscribe(); };
 }, [qc, router]);
 return <AuthContext.Provider value={{user,loading}}>{children}</AuthContext.Provider>;
}
export function useAuth() { return useContext(AuthContext); }
