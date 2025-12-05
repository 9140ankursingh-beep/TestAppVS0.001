import { createClient } from '@supabase/supabase-js';
import { Database } from '@/types/database';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey);

export const supabaseAdmin = createClient<Database>(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Auth helper functions
export const getCurrentUser = async () => {
  const { data: { user } } = await supabase.auth.getUser();
  return user;
};

export const signInWithGoogle = async () => {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: `${window.location.origin}/auth/callback`,
    },
  });
  return { data, error };
};

export const signOut = async () => {
  const { error } = await supabase.auth.signOut();
  return { error };
};

// Database helper functions
export const createMeeting = async (title: string) => {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('meetings')
    .insert({
      user_id: user.id,
      title,
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const endMeeting = async (meetingId: string) => {
  const { data, error } = await supabase
    .from('meetings')
    .update({ ended_at: new Date().toISOString() })
    .eq('id', meetingId)
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const getUserMeetings = async () => {
  const user = await getCurrentUser();
  if (!user) throw new Error('User not authenticated');

  const { data, error } = await supabase
    .from('meetings')
    .select('*')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false });

  if (error) throw error;
  return data;
};

export const getMeetingTranscripts = async (meetingId: string) => {
  const { data, error } = await supabase
    .from('transcripts')
    .select('*')
    .eq('meeting_id', meetingId)
    .order('timestamp_ms', { ascending: true });

  if (error) throw error;
  return data;
};

export const saveTranscriptChunk = async (
  meetingId: string,
  timestamp: number,
  text: string,
  speaker?: string,
  confidence?: number
) => {
  const { data, error } = await supabase
    .from('transcripts')
    .insert({
      meeting_id: meetingId,
      timestamp_ms: timestamp,
      text_chunk: text,
      speaker,
      confidence,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
};

export const updateMeetingSummary = async (meetingId: string, summary: string) => {
  const { data, error } = await supabase
    .from('meetings')
    .update({ summary })
    .eq('id', meetingId)
    .select()
    .single();

  if (error) throw error;
  return data;
};
