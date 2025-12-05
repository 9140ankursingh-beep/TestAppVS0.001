import { Transcript } from '@/types/database';

export const formatDuration = (startTime: string, endTime?: string | null): string => {
  const start = new Date(startTime);
  const end = endTime ? new Date(endTime) : new Date();

  const durationMs = end.getTime() - start.getTime();
  const hours = Math.floor(durationMs / (1000 * 60 * 60));
  const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((durationMs % (1000 * 60)) / 1000);

  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds}s`;
  } else {
    return `${seconds}s`;
  }
};

export const formatTimestamp = (timestampMs: number): string => {
  const date = new Date(timestampMs);
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
};

export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

export const combineTranscripts = (transcripts: Transcript[]): string => {
  return transcripts
    .sort((a, b) => a.timestamp_ms - b.timestamp_ms)
    .map((t) => t.text_chunk)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
};

export const searchTranscripts = (
  transcripts: Transcript[],
  searchTerm: string
): Transcript[] => {
  const term = searchTerm.toLowerCase();
  return transcripts.filter((transcript) =>
    transcript.text_chunk.toLowerCase().includes(term)
  );
};

export const highlightText = (text: string, searchTerm: string): string => {
  if (!searchTerm) return text;

  const regex = new RegExp(`(${searchTerm})`, 'gi');
  return text.replace(regex, '<mark>$1</mark>');
};

export const extractKeywords = (text: string): string[] => {
  // Simple keyword extraction - in a real app, you'd use NLP
  const words = text.toLowerCase().match(/\b\w{4,}\b/g) || [];
  const wordCount: { [key: string]: number } = {};

  words.forEach((word) => {
    if (!['that', 'with', 'have', 'this', 'will', 'from', 'they', 'know', 'want', 'been', 'good', 'much', 'some', 'time', 'very', 'when', 'come', 'here', 'just', 'like', 'long', 'make', 'many', 'over', 'such', 'take', 'than', 'them', 'well', 'were'].includes(word)) {
      wordCount[word] = (wordCount[word] || 0) + 1;
    }
  });

  return Object.entries(wordCount)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([word]) => word);
};
