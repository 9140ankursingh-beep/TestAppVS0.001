import WebSocket from 'ws';
import { IncomingMessage } from 'http';
import { createTranscriptionStream } from './deepgram';
import { saveTranscriptChunk } from './supabase';

interface TranscriptionConnection {
  ws: WebSocket;
  deepgramConnection: any;
  meetingId: string;
  audioBuffer: Buffer[];
  isRecording: boolean;
}

const connections = new Map<string, TranscriptionConnection>();

export const handleTranscriptionWebSocket = async (
  ws: WebSocket,
  request: IncomingMessage,
  meetingId: string
) => {
  console.log(`New transcription WebSocket connection for meeting: ${meetingId}`);

  try {
    // Create Deepgram connection
    const deepgramConnection = await createTranscriptionStream();

    const connection: TranscriptionConnection = {
      ws,
      deepgramConnection,
      meetingId,
      audioBuffer: [],
      isRecording: false,
    };

    connections.set(meetingId, connection);

    // Handle Deepgram transcription results
    deepgramConnection.on('transcriptReceived', async (transcript: any) => {
      if (transcript.channel?.alternatives?.[0]?.transcript) {
        const text = transcript.channel.alternatives[0].transcript;
        const isFinal = transcript.is_final;
        const timestamp = Date.now();

        if (text.trim() && isFinal) {
          try {
            // Save to database
            await saveTranscriptChunk(
              meetingId,
              timestamp,
              text,
              transcript.channel.alternatives[0].speaker,
              transcript.channel.alternatives[0].confidence
            );

            // Send to client
            ws.send(JSON.stringify({
              type: 'transcript',
              data: {
                timestamp,
                text,
                speaker: transcript.channel.alternatives[0].speaker,
                confidence: transcript.channel.alternatives[0].confidence,
                isFinal,
              },
            }));
          } catch (error) {
            console.error('Error saving transcript chunk:', error);
          }
        }
      }
    });

    deepgramConnection.on('error', (error: any) => {
      console.error('Deepgram connection error:', error);
      ws.send(JSON.stringify({
        type: 'error',
        message: 'Transcription service error',
      }));
    });

    // Handle WebSocket messages from client
    ws.on('message', async (data: Buffer) => {
      try {
        const message = JSON.parse(data.toString());

        switch (message.type) {
          case 'start':
            connection.isRecording = true;
            console.log(`Started recording for meeting: ${meetingId}`);
            break;

          case 'audio':
            if (connection.isRecording && message.audio) {
              // Convert base64 audio to buffer
              const audioBuffer = Buffer.from(message.audio, 'base64');

              // Send to Deepgram
              deepgramConnection.send(audioBuffer);
            }
            break;

          case 'stop':
            connection.isRecording = false;
            console.log(`Stopped recording for meeting: ${meetingId}`);
            break;

          default:
            console.log('Unknown message type:', message.type);
        }
      } catch (error) {
        console.error('Error processing WebSocket message:', error);
      }
    });

    ws.on('close', () => {
      console.log(`WebSocket connection closed for meeting: ${meetingId}`);
      deepgramConnection.finish();
      connections.delete(meetingId);
    });

    ws.on('error', (error) => {
      console.error(`WebSocket error for meeting ${meetingId}:`, error);
      deepgramConnection.finish();
      connections.delete(meetingId);
    });

  } catch (error) {
    console.error('Error setting up transcription WebSocket:', error);
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Failed to initialize transcription service',
    }));
    ws.close();
  }
};

export const getConnectionStatus = (meetingId: string) => {
  const connection = connections.get(meetingId);
  return {
    isConnected: !!connection,
    isRecording: connection?.isRecording || false,
  };
};
