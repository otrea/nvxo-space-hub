import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/data/mockData';
import type { AppRole } from '@/data/mockData';

const AUTH_TIMEOUT_MS = 8000;

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appRole, setAppRole] = useState<AppRole>('member');
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);
  const fetchingRef = useRef(false);

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (!initialized.current) {
        console.warn('Auth loading timeout — forcing ready state');
        initialized.current = true;
        setLoading(false);
      }
    }, AUTH_TIMEOUT_MS);

    const fetchProfileData = async (userId: string) => {
      try {
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', userId)
          .single();
        if (data) {
          setProfile(data as unknown as Profile);
        }
      } catch (err) {
        console.error('Failed to fetch profile:', err);
      }

      try {
        const { data: roleData } = await supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', userId)
          .maybeSingle();
        if (roleData) {
          setAppRole(roleData.role as AppRole);
        } else {
          setAppRole('member');
        }
      } catch (err) {
        console.error('Failed to fetch role:', err);
        setAppRole('member');
      }
    };

    const ensureProfile = async (u: User) => {
      try {
        const { data: existing } = await supabase
          .from('profiles')
          .select('id')
          .eq('user_id', u.id)
          .maybeSingle();

        if (!existing) {
          const name = u.user_metadata?.full_name || u.email?.split('@')[0] || 'User';
          const initials = name.slice(0, 2).toUpperCase();
          await supabase.from('profiles').upsert({
            user_id: u.id,
            display_name: name,
            email: u.email || '',
            initials,
            avatar_color: '#FF3D8F',
            role: 'Member',
            status: 'online',
            is_online: true,
            job_title: '',
          } as any, { onConflict: 'user_id' });
        }

        // Only insert default role if user has NO role at all — never overwrite existing roles
        const { data: existingRole } = await supabase
          .from('user_roles')
          .select('id')
          .eq('user_id', u.id)
          .maybeSingle();

        if (!existingRole) {
          await supabase.from('user_roles').insert({
            user_id: u.id,
            role: 'member' as any,
          } as any);
        }
      } catch (err) {
        console.error('Profile upsert failed (non-blocking):', err);
      }
    };

    const handleUser = async (u: User | null) => {
      setUser(u);
      if (u) {
        if (fetchingRef.current) return;
        fetchingRef.current = true;
        try {
          await ensureProfile(u);
          await fetchProfileData(u.id);
          // Set online — fire and forget
          supabase
            .from('profiles')
            .update({ is_online: true, last_seen: new Date().toISOString() } as any)
            .eq('user_id', u.id)
            .then(() => {});
        } finally {
          fetchingRef.current = false;
        }
      } else {
        setProfile(null);
        setAppRole('member');
      }
    };

    let initDone = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!initDone) return;
      await handleUser(session?.user ?? null);
      setLoading(false);
    });

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        await handleUser(session?.user ?? null);
      } catch (err) {
        console.error('Auth init error:', err);
      } finally {
        initDone = true;
        if (!initialized.current) {
          initialized.current = true;
          setLoading(false);
        }
      }
    };

    initAuth();

    const handleBeforeUnload = () => {
      // Read user from state at unload time via closure won't work reliably,
      // so we use a best-effort approach with the current session
      supabase.auth.getSession().then(({ data: { session } }) => {
        const uid = session?.user?.id;
        if (uid) {
          const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/profiles?user_id=eq.${uid}`;
          const body = JSON.stringify({ is_online: false, last_seen: new Date().toISOString() });
          navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
        }
      });
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const signOut = async () => {
    if (user) {
      try {
        await supabase
          .from('profiles')
          .update({ is_online: false, last_seen: new Date().toISOString() } as any)
          .eq('user_id', user.id);
      } catch {}
    }
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (!user) return;
    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (data) setProfile(data as unknown as Profile);

      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .maybeSingle();
      setAppRole(roleData ? (roleData.role as AppRole) : 'member');
    } catch {}
  };

  return { user, profile, appRole, loading, signOut, refreshProfile };
}
