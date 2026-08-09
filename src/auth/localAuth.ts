import type { AuthChangeEvent, User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

export interface LocalUser {
  id: string;
  name: string;
  email: string;
}

export interface SignUpResult {
  user: LocalUser | null;
  requiresEmailConfirmation: boolean;
}

function toLocalUser(user: User): LocalUser {
  const email = user.email ?? '';
  const fallbackName = email.split('@')[0] || 'Student';
  return {
    id: user.id,
    name: typeof user.user_metadata.name === 'string' ? user.user_metadata.name : fallbackName,
    email,
  };
}

function getRedirectUrl(): string {
  return window.location.origin;
}

export async function getCurrentUser(): Promise<LocalUser | null> {
  const { data, error } = await supabase.auth.getUser();
  if (error) return null;
  return data.user ? toLocalUser(data.user) : null;
}

export async function signUp(name: string, email: string, password: string): Promise<SignUpResult> {
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { name: name.trim() },
      emailRedirectTo: getRedirectUrl(),
    },
  });

  if (error) throw error;

  return {
    user: data.session && data.user ? toLocalUser(data.user) : null,
    requiresEmailConfirmation: !data.session,
  };
}

export async function logIn(email: string, password: string): Promise<LocalUser> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });

  if (error) throw error;
  return toLocalUser(data.user);
}

export async function requestPasswordRecovery(email: string): Promise<void> {
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: getRedirectUrl(),
  });
  if (error) throw error;
}

export async function updatePassword(password: string): Promise<LocalUser> {
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) throw error;
  return toLocalUser(data.user);
}

export async function logOut(): Promise<void> {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function onAuthStateChange(
  callback: (event: AuthChangeEvent, user: LocalUser | null) => void,
) {
  return supabase.auth.onAuthStateChange((event, session) => {
    callback(event, session?.user ? toLocalUser(session.user) : null);
  });
}
