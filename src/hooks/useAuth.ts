import { useEffect, useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import type { User } from '@supabase/supabase-js';
import type { Profile } from '@/data/mockData';
import type { AppRole } from '@/data/mockData';

const AUTH_TIMEOUT_MS = 5000;

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [appRole, setAppRole] = useState<AppRole>('member');
  const [loading, setLoading] = useState(true);
  const initialized = useRef(false);

  const fetchProfile = async (userId: string) => {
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
        .single();
      if (roleData) {
        setAppRole(roleData.role as AppRole);
      }
    } catch (err) {
      console.error('Failed to fetch role:', err);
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

        await supabase.from('user_roles').upsert({
          user_id: u.id,
          role: 'member' as any,
        } as any, { onConflict: 'user_id' });
      }
    } catch (err) {
      console.error('Profile upsert failed (non-blocking):', err);
    }
  };

  const setOnline = async (userId: string, online: boolean) => {
    try {
      await supabase
        .from('profiles')
        .update({ is_online: online, last_seen: new Date().toISOString() } as any)
        .eq('user_id', userId);
    } catch (err) {
      console.error('Set online failed:', err);
    }
  };

  useEffect(() => {
    // Timeout fallback: if loading hasn't resolved in AUTH_TIMEOUT_MS, force it
    const timeout = setTimeout(() => {
      if (loading) {
        console.warn('Auth loading timeout — forcing ready state');
        setLoading(false);
      }
    }, AUTH_TIMEOUT_MS);

    const initAuth = async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const u = session?.user ?? null;
        setUser(u);
        if (u) {
          await ensureProfile(u);
          await fetchProfile(u.id);
          setOnline(u.id, true); // fire and forget
        }
      } catch (err) {
        console.error('Auth init error:', err);
      } finally {
        if (!initialized.current) {
          initialized.current = true;
          setLoading(false);
        }
      }
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        await ensureProfile(u);
        await fetchProfile(u.id);
        setOnline(u.id, true);
      } else {
        setProfile(null);
        setAppRole('member');
      }
      setLoading(false);
    });

    initAuth();

    // Set offline on tab close
    const handleBeforeUnload = () => {
      const uid = user?.id;
      if (uid) {
        const url = `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/profiles?user_id=eq.${uid}`;
        const body = JSON.stringify({ is_online: false, last_seen: new Date().toISOString() });
        navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      clearTimeout(timeout);
      subscription.unsubscribe();
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, []);

  const signOut = async () => {
    if (user) await setOnline(user.id, false);
    await supabase.auth.signOut();
  };

  const refreshProfile = async () => {
    if (user) await fetchProfile(user.id);
  };

  return { user, profile, appRole, loading, signOut, refreshProfile };
}
