import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, isConfigured } from './supabase';
import type { Profile, Team } from './types';
import { isKey, setCoachKey } from './vault';

type Ctx = {
  loading: boolean;
  session: Session | null;
  userId: string | null;
  profile: Profile | null;
  team: Team | null;
  partner: Profile | null;
  /** Has a coach (and the private key for coach messages). Others never see coach features. */
  coached: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Ctx>({
  loading: true,
  session: null,
  userId: null,
  profile: null,
  team: null,
  partner: null,
  coached: false,
  refresh: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [team, setTeam] = useState<Team | null>(null);
  const [partner, setPartner] = useState<Profile | null>(null);
  const [coached, setCoached] = useState(false);

  const load = useCallback(async (s: Session | null) => {
    if (!s) {
      setProfile(null);
      setTeam(null);
      setPartner(null);
      setCoachKey(null);
      setCoached(false);
      return;
    }
    const uid = s.user.id;
    // Ask the server for the account so a key added since the last sign in is seen.
    const fresh = await supabase.auth.getUser().catch(() => null);
    const key = (fresh?.data.user ?? s.user).user_metadata?.coach_key;
    setCoachKey(isKey(key) ? key : null, uid);
    setCoached(isKey(key));
    const { data: me } = await supabase.from('profiles').select('*').eq('id', uid).maybeSingle();
    setProfile((me as Profile) ?? null);
    const { data: membership } = await supabase.from('team_members').select('team_id').eq('user_id', uid).maybeSingle();
    if (!membership) {
      setTeam(null);
      setPartner(null);
      return;
    }
    const { data: t } = await supabase.from('teams').select('*').eq('id', membership.team_id).single();
    setTeam((t as Team) ?? null);
    const { data: members } = await supabase.from('team_members').select('user_id').eq('team_id', membership.team_id);
    const otherId = members?.find((m) => m.user_id !== uid)?.user_id;
    if (otherId) {
      const { data: p } = await supabase.from('profiles').select('*').eq('id', otherId).maybeSingle();
      setPartner((p as Profile) ?? null);
    } else setPartner(null);
  }, []);

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }
    let alive = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!alive) return;
      setSession(data.session);
      await load(data.session);
      if (alive) setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      setSession(s);
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
        // run outside the auth callback to avoid a Supabase deadlock
        setTimeout(() => load(s), 0);
      }
    });
    return () => {
      alive = false;
      sub.subscription.unsubscribe();
    };
  }, [load]);

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession();
    await load(data.session);
  }, [load]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    await load(null);
  }, [load]);

  return (
    <AuthContext.Provider
      value={{ loading, session, userId: session?.user.id ?? null, profile, team, partner, coached, refresh, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
