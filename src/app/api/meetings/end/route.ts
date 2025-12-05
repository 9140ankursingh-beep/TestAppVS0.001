import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';
import { generateMeetingSummary } from '@/lib/openai';
import { combineTranscripts } from '@/utils/format';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { meetingId } = await request.json();

    if (!meetingId) {
      return NextResponse.json({ error: 'Meeting ID is required' }, { status: 400 });
    }

    // End the meeting
    const { data: meeting, error: updateError } = await supabase
      .from('meetings')
      .update({ ended_at: new Date().toISOString() })
      .eq('id', meetingId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (updateError) {
      console.error('Error ending meeting:', updateError);
      return NextResponse.json({ error: 'Failed to end meeting' }, { status: 500 });
    }

    // Get all transcripts for the meeting
    const { data: transcripts, error: transcriptsError } = await supabase
      .from('transcripts')
      .select('*')
      .eq('meeting_id', meetingId)
      .order('timestamp_ms', { ascending: true });

    if (transcriptsError) {
      console.error('Error fetching transcripts:', transcriptsError);
    }

    // Generate AI summary if we have transcripts
    if (transcripts && transcripts.length > 0) {
      try {
        const fullTranscript = combineTranscripts(transcripts);
        const summary = await generateMeetingSummary(fullTranscript, meeting.title);

        // Update meeting with summary
        await supabase
          .from('meetings')
          .update({
            summary: JSON.stringify(summary)
          })
          .eq('id', meetingId);

        console.log('AI summary generated and saved for meeting:', meetingId);
      } catch (summaryError) {
        console.error('Error generating summary:', summaryError);
        // Don't fail the request if summary generation fails
      }
    }

    return NextResponse.json({ meeting });

  } catch (error) {
    console.error('Meeting end error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
