import { create } from 'zustand';
import { Meeting, Transcript, MeetingWithTranscripts } from '@/types/database';

interface AuthState {
  user: any | null;
  isLoading: boolean;
  setUser: (user: any) => void;
  setLoading: (loading: boolean) => void;
}

interface MeetingState {
  currentMeeting: Meeting | null;
  meetings: Meeting[];
  transcripts: Transcript[];
  isRecording: boolean;
  isConnected: boolean;
  setCurrentMeeting: (meeting: Meeting | null) => void;
  setMeetings: (meetings: Meeting[]) => void;
  addMeeting: (meeting: Meeting) => void;
  updateMeeting: (meeting: Meeting) => void;
  setTranscripts: (transcripts: Transcript[]) => void;
  addTranscript: (transcript: Transcript) => void;
  setRecording: (recording: boolean) => void;
  setConnected: (connected: boolean) => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,
  setUser: (user) => set({ user }),
  setLoading: (loading) => set({ isLoading: loading }),
}));

export const useMeetingStore = create<MeetingState>((set, get) => ({
  currentMeeting: null,
  meetings: [],
  transcripts: [],
  isRecording: false,
  isConnected: false,

  setCurrentMeeting: (meeting) => set({ currentMeeting: meeting }),

  setMeetings: (meetings) => set({ meetings }),

  addMeeting: (meeting) => set((state) => ({
    meetings: [meeting, ...state.meetings],
  })),

  updateMeeting: (updatedMeeting) => set((state) => ({
    meetings: state.meetings.map((meeting) =>
      meeting.id === updatedMeeting.id ? updatedMeeting : meeting
    ),
    currentMeeting: state.currentMeeting?.id === updatedMeeting.id
      ? updatedMeeting
      : state.currentMeeting,
  })),

  setTranscripts: (transcripts) => set({ transcripts }),

  addTranscript: (transcript) => set((state) => ({
    transcripts: [...state.transcripts, transcript].sort(
      (a, b) => a.timestamp_ms - b.timestamp_ms
    ),
  })),

  setRecording: (recording) => set({ isRecording: recording }),

  setConnected: (connected) => set({ isConnected: connected }),
}));
