export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          created_at?: string;
          updated_at?: string;
        };
      };
      meetings: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          started_at: string;
          ended_at: string | null;
          summary: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title: string;
          started_at: string;
          ended_at?: string | null;
          summary?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          started_at?: string;
          ended_at?: string | null;
          summary?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      transcripts: {
        Row: {
          id: string;
          meeting_id: string;
          timestamp_ms: number;
          text_chunk: string;
          speaker: string | null;
          confidence: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          meeting_id: string;
          timestamp_ms: number;
          text_chunk: string;
          speaker?: string | null;
          confidence?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          meeting_id?: string;
          timestamp_ms?: number;
          text_chunk?: string;
          speaker?: string | null;
          confidence?: number | null;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

export type User = Database['public']['Tables']['users']['Row'];
export type Meeting = Database['public']['Tables']['meetings']['Row'];
export type Transcript = Database['public']['Tables']['transcripts']['Row'];

export interface MeetingWithTranscripts extends Meeting {
  transcripts: Transcript[];
}

export interface TranscriptionChunk {
  timestamp: number;
  text: string;
  speaker?: string;
  confidence?: number;
}

export interface MeetingSummary {
  id: string;
  title: string;
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  importantQuotes: string[];
}
