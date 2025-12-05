'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Meeting, Transcript } from '@/types/database';
import { getMeetingTranscripts, updateMeetingSummary } from '@/lib/supabase';
import { formatDuration, formatTimestamp, combineTranscripts, searchTranscripts } from '@/utils/format';
import { generateMeetingSummary } from '@/lib/openai';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Search, Download, RefreshCw, Play, Clock } from 'lucide-react';

export default function MeetingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const meetingId = params.id as string;

  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [transcripts, setTranscripts] = useState<Transcript[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredTranscripts, setFilteredTranscripts] = useState<Transcript[]>([]);
  const [isGeneratingSummary, setIsGeneratingSummary] = useState(false);

  useEffect(() => {
    loadMeetingData();
  }, [meetingId]);

  useEffect(() => {
    if (searchTerm) {
      setFilteredTranscripts(searchTranscripts(transcripts, searchTerm));
    } else {
      setFilteredTranscripts(transcripts);
    }
  }, [transcripts, searchTerm]);

  const loadMeetingData = async () => {
    try {
      const response = await fetch(`/api/meetings/${meetingId}`);
      if (!response.ok) throw new Error('Failed to load meeting');

      const data = await response.json();
      setMeeting(data.meeting);
      setTranscripts(data.transcripts);
    } catch (error) {
      console.error('Error loading meeting:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateSummary = async () => {
    if (!meeting || transcripts.length === 0) return;

    setIsGeneratingSummary(true);
    try {
      const fullTranscript = combineTranscripts(transcripts);
      const summary = await generateMeetingSummary(fullTranscript, meeting.title);

      await updateMeetingSummary(meetingId, JSON.stringify(summary));
      await loadMeetingData(); // Refresh data
    } catch (error) {
      console.error('Error generating summary:', error);
      alert('Failed to generate summary. Please try again.');
    } finally {
      setIsGeneratingSummary(false);
    }
  };

  const handleExportTranscript = () => {
    if (!meeting || transcripts.length === 0) return;

    const transcriptText = transcripts
      .map(t => `[${formatTimestamp(t.timestamp_ms)}] ${t.text_chunk}`)
      .join('\n\n');

    const blob = new Blob([transcriptText], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${meeting.title}_transcript.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const jumpToTimestamp = (timestamp: number) => {
    const element = document.getElementById(`transcript-${timestamp}`);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      element.style.backgroundColor = '#fef3c7';
      setTimeout(() => {
        element.style.backgroundColor = '';
      }, 2000);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!meeting) {
    return (
      <div className="text-center py-12">
        <h2 className="text-xl font-semibold text-gray-900">Meeting not found</h2>
        <Button onClick={() => router.back()} className="mt-4">
          Go back
        </Button>
      </div>
    );
  }

  const summary = meeting.summary ? JSON.parse(meeting.summary) : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{meeting.title}</h1>
            <p className="text-gray-600 mt-1">
              {new Date(meeting.started_at).toLocaleDateString()}
              {meeting.ended_at && ` • ${formatDuration(meeting.started_at, meeting.ended_at)}`}
            </p>
          </div>
        </div>
        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={handleExportTranscript}
            disabled={transcripts.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Summary Section */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                AI Summary
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateSummary}
                  disabled={isGeneratingSummary || transcripts.length === 0}
                >
                  {isGeneratingSummary ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    <RefreshCw className="h-4 w-4" />
                  )}
                </Button>
              </CardTitle>
              <CardDescription>
                Automatically generated meeting summary
              </CardDescription>
            </CardHeader>
            <CardContent>
              {summary ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="font-medium text-sm text-gray-900 mb-2">Summary</h4>
                    <p className="text-sm text-gray-600">{summary.summary}</p>
                  </div>

                  {summary.keyPoints && summary.keyPoints.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-gray-900 mb-2">Key Points</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {summary.keyPoints.map((point: string, index: number) => (
                          <li key={index} className="flex items-start">
                            <span className="text-gray-400 mr-2">•</span>
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {summary.actionItems && summary.actionItems.length > 0 && (
                    <div>
                      <h4 className="font-medium text-sm text-gray-900 mb-2">Action Items</h4>
                      <ul className="text-sm text-gray-600 space-y-1">
                        {summary.actionItems.map((item: string, index: number) => (
                          <li key={index} className="flex items-start">
                            <span className="text-red-400 mr-2">⚡</span>
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-gray-500 text-sm mb-4">
                    {transcripts.length === 0
                      ? 'No transcripts available'
                      : 'No summary generated yet'
                    }
                  </p>
                  {transcripts.length > 0 && (
                    <Button
                      onClick={handleGenerateSummary}
                      disabled={isGeneratingSummary}
                      size="sm"
                    >
                      {isGeneratingSummary ? 'Generating...' : 'Generate Summary'}
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Transcript Section */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Transcript
                <div className="flex items-center space-x-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Search transcript..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 w-64"
                    />
                  </div>
                </div>
              </CardTitle>
              <CardDescription>
                {filteredTranscripts.length} of {transcripts.length} segments
              </CardDescription>
            </CardHeader>
            <CardContent>
              {filteredTranscripts.length === 0 ? (
                <div className="text-center py-12">
                  <Clock className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    {transcripts.length === 0 ? 'No transcripts yet' : 'No results found'}
                  </h3>
                  <p className="text-gray-600">
                    {transcripts.length === 0
                      ? 'Transcripts will appear here once recording starts'
                      : 'Try adjusting your search terms'
                    }
                  </p>
                </div>
              ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {filteredTranscripts.map((transcript) => (
                    <div
                      key={transcript.id}
                      id={`transcript-${transcript.timestamp_ms}`}
                      className="flex items-start space-x-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer transcript-line"
                      onClick={() => jumpToTimestamp(transcript.timestamp_ms)}
                    >
                      <div className="flex-shrink-0">
                        <div className="text-xs text-gray-500 font-mono">
                          {formatTimestamp(transcript.timestamp_ms)}
                        </div>
                      </div>
                      <div className="flex-1">
                        <div className="text-sm text-gray-900">
                          {transcript.text_chunk}
                        </div>
                        {transcript.speaker && (
                          <div className="text-xs text-gray-500 mt-1">
                            Speaker: {transcript.speaker}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
