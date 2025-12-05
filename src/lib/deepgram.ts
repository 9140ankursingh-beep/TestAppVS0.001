import { Deepgram } from '@deepgram/sdk';

const deepgramApiKey = process.env.DEEPGRAM_API_KEY!;

export const deepgram = new Deepgram(deepgramApiKey);

// Function to create a real-time transcription stream
export const createTranscriptionStream = async () => {
  try {
    const connection = deepgram.transcription.live({
      punctuate: true,
      interim_results: true,
      endpointing: 300,
      vad_events: true,
      diarize: true,
      model: 'nova-2',
      language: 'en-US',
    });

    return connection;
  } catch (error) {
    console.error('Error creating Deepgram stream:', error);
    throw error;
  }
};

// Function to transcribe audio buffer
export const transcribeAudioBuffer = async (audioBuffer: ArrayBuffer) => {
  try {
    const response = await deepgram.transcription.preRecorded(
      { buffer: audioBuffer, mimetype: 'audio/webm' },
      {
        punctuate: true,
        model: 'nova-2',
        language: 'en-US',
        diarize: true,
      }
    );

    return response;
  } catch (error) {
    console.error('Error transcribing audio buffer:', error);
    throw error;
  }
};
