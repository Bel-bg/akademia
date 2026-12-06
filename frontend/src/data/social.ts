import type { RealtimeChannel } from '@supabase/supabase-js';
import { apiRequest } from './repo';
import { supabase } from './supabase';
import { notifyMessagesChanged } from './unread';

export interface PublicProfile {
  id: string;
  username: string;
  xp: number;
  level: number;
  streak: number;
  created_at: string;
  /** Personnage de profil équipé et palier de badges : visibles par tout le monde (voir CustomAvatar). */
  character_id?: string | null;
  badge_tier?: number;
}

export interface DirectMessage {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface ConversationPreview {
  profile: PublicProfile;
  latest: DirectMessage;
  unread: number;
}

function client() {
  if (!supabase) throw new Error('La messagerie nécessite une connexion en ligne.');
  return supabase;
}

// Colonnes `character_id`/`badge_tier` potentiellement absentes tant que la migration n'a pas été appliquée
// (voir CHANGELOG) : on retombe alors sur l'ancien select, sans les cosmétiques.
const PROFILE_COLUMNS = 'id, username, xp, level, streak, created_at, character_id, badge_tier';
const PROFILE_COLUMNS_FALLBACK = 'id, username, xp, level, streak, created_at';

export async function getPublicProfile(userId: string): Promise<PublicProfile | null> {
  const full = await client().from('profiles').select(PROFILE_COLUMNS).eq('id', userId).maybeSingle();
  const res = full.error
    ? await client().from('profiles').select(PROFILE_COLUMNS_FALLBACK).eq('id', userId).maybeSingle()
    : full;
  if (res.error) throw res.error;
  return res.data as PublicProfile | null;
}

export async function getConversations(userId: string): Promise<ConversationPreview[]> {
  const { data: hiddenRows, error: hiddenError } = await client()
    .from('message_deletions')
    .select('message_id')
    .eq('user_id', userId);
  if (hiddenError) throw hiddenError;
  const hidden = new Set((hiddenRows ?? []).map((row) => row.message_id as string));

  const { data, error } = await client()
    .from('messages')
    .select('id, sender_id, recipient_id, body, created_at, read_at')
    .or(`sender_id.eq.${userId},recipient_id.eq.${userId}`)
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw error;

  const latestByPartner = new Map<string, { latest: DirectMessage; unread: number }>();
  for (const row of (data ?? []) as DirectMessage[]) {
    if (hidden.has(row.id)) continue;
    const partnerId = row.sender_id === userId ? row.recipient_id : row.sender_id;
    const current = latestByPartner.get(partnerId);
    if (current) {
      if (row.recipient_id === userId && !row.read_at) current.unread += 1;
    } else {
      latestByPartner.set(partnerId, {
        latest: row,
        unread: row.recipient_id === userId && !row.read_at ? 1 : 0,
      });
    }
  }

  const partnerIds = [...latestByPartner.keys()];
  if (!partnerIds.length) return [];
  const full = await client().from('profiles').select(PROFILE_COLUMNS).in('id', partnerIds);
  const { data: profiles, error: profileError } = full.error
    ? await client().from('profiles').select(PROFILE_COLUMNS_FALLBACK).in('id', partnerIds)
    : full;
  if (profileError) throw profileError;

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile as PublicProfile]));
  return [...latestByPartner.entries()]
    .flatMap(([id, conversation]) => {
      const profile = profileById.get(id);
      return profile ? [{ profile, ...conversation }] : [];
    })
    .sort((a, b) => b.latest.created_at.localeCompare(a.latest.created_at));
}

export async function getConversation(userId: string, partnerId: string): Promise<DirectMessage[]> {
  const { data: hiddenRows, error: hiddenError } = await client()
    .from('message_deletions')
    .select('message_id')
    .eq('user_id', userId);
  if (hiddenError) throw hiddenError;
  const hidden = new Set((hiddenRows ?? []).map((row) => row.message_id as string));

  const { data, error } = await client()
    .from('messages')
    .select('id, sender_id, recipient_id, body, created_at, read_at')
    .or(`and(sender_id.eq.${userId},recipient_id.eq.${partnerId}),and(sender_id.eq.${partnerId},recipient_id.eq.${userId})`)
    .order('created_at', { ascending: true })
    .limit(300);
  if (error) throw error;
  return ((data ?? []) as DirectMessage[]).filter((message) => !hidden.has(message.id));
}

export async function deleteMessageForUser(userId: string, messageId: string): Promise<void> {
  const { data: session, error: sessionError } = await client().auth.getSession();
  if (sessionError || session.session?.user.id !== userId) throw new Error('Reconnecte-toi pour supprimer ce message.');
  const { error } = await client().from('message_deletions').upsert(
    { user_id: userId, message_id: messageId },
    { onConflict: 'user_id,message_id', ignoreDuplicates: true },
  );
  if (error) throw error;
  notifyMessagesChanged();
}

export async function deleteConversationForUser(userId: string, partnerId: string): Promise<void> {
  const { data: session, error: sessionError } = await client().auth.getSession();
  if (sessionError || session.session?.user.id !== userId) throw new Error('Reconnecte-toi pour supprimer cette discussion.');
  const { error } = await client().rpc('hide_conversation', { p_partner_id: partnerId });
  if (error) throw error;
  notifyMessagesChanged();
}

async function deleteForEveryone(_userId: string, path: string): Promise<void> {
  await apiRequest(path, { method: 'DELETE' });
  notifyMessagesChanged();
}

export function deleteMessageForEveryone(userId: string, messageId: string): Promise<void> {
  return deleteForEveryone(userId, `/messages/${encodeURIComponent(messageId)}`);
}

export function deleteConversationForEveryone(userId: string, partnerId: string): Promise<void> {
  return deleteForEveryone(userId, `/messages/conversations/${encodeURIComponent(partnerId)}`);
}

export async function sendMessage(senderId: string, recipientId: string, body: string): Promise<DirectMessage> {
  const text = body.trim();
  if (!text || text.length > 2000) throw new Error('Le message doit contenir de 1 à 2 000 caractères.');
  if (senderId === recipientId) throw new Error('Tu ne peux pas t’envoyer un message.');
  const result = await apiRequest<DirectMessage>('/messages', {
    method: 'POST',
    body: JSON.stringify({ recipientId, body: text }),
  });
  if (!result || !('id' in result)) throw new Error('Le serveur n’a pas confirmé le message.');
  return result;
}

export async function markConversationRead(userId: string, senderId: string): Promise<void> {
  const { error } = await client()
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', userId)
    .eq('sender_id', senderId)
    .is('read_at', null);
  if (error) throw error;
  notifyMessagesChanged();
}

export function subscribeToConversation(
  userId: string,
  partnerId: string,
  onMessage: (message: DirectMessage) => void,
  onDelete?: (messageId: string) => void,
): RealtimeChannel {
  const channel = client().channel(`dm:${[userId, partnerId].sort().join(':')}`);
  const receive = (message: DirectMessage) => {
    if ((message.sender_id === userId && message.recipient_id === partnerId)
      || (message.sender_id === partnerId && message.recipient_id === userId)) onMessage(message);
  };

  channel
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `recipient_id=eq.${userId}` }, (event) => receive(event.new as DirectMessage))
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `sender_id=eq.${userId}` }, (event) => receive(event.new as DirectMessage))
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'messages' }, (event) => {
      const deleted = event.old as Partial<DirectMessage>;
      const belongsToConversation = (deleted.sender_id === userId && deleted.recipient_id === partnerId)
        || (deleted.sender_id === partnerId && deleted.recipient_id === userId);
      if (belongsToConversation && deleted.id) onDelete?.(deleted.id);
    })
    .subscribe();
  return channel;
}