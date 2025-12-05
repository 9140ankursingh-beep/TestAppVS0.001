import OpenAI from 'openai';

const openaiApiKey = process.env.OPENAI_API_KEY!;

export const openai = new OpenAI({
  apiKey: openaiApiKey,
});

// Function to generate meeting summary
export const generateMeetingSummary = async (
  transcript: string,
  meetingTitle: string
): Promise<{
  summary: string;
  keyPoints: string[];
  actionItems: string[];
  importantQuotes: string[];
}> => {
  try {
    const prompt = `
You are an AI assistant that creates comprehensive meeting summaries. Given a meeting transcript and title, generate:

1. A concise summary (2-3 paragraphs)
2. Key discussion points (bullet points)
3. Action items (if any, as bullet points)
4. Important quotes (if any, as bullet points)

Meeting Title: ${meetingTitle}

Transcript:
${transcript}

Please format your response as a JSON object with the following structure:
{
  "summary": "string",
  "keyPoints": ["string"],
  "actionItems": ["string"],
  "importantQuotes": ["string"]
}
`;

    const response = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: 'You are a professional meeting summarizer. Always respond with valid JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.3,
      max_tokens: 2000,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error('No response from OpenAI');
    }

    const result = JSON.parse(content);
    return result;
  } catch (error) {
    console.error('Error generating meeting summary:', error);
    throw error;
  }
};

// Function to create a real-time transcription stream using OpenAI Realtime API
export const createRealtimeTranscription = async () => {
  try {
    // Note: OpenAI Realtime API would be implemented here
    // This is a placeholder for future implementation
    console.log('OpenAI Realtime API not yet implemented');
    return null;
  } catch (error) {
    console.error('Error creating OpenAI realtime transcription:', error);
    throw error;
  }
};
