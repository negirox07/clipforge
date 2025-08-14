'use server';

/**
 * @fileOverview Converts the audio in a video clip to another language.
 *
 * - convertAudio - A function that handles the audio conversion process.
 * - ConvertAudioInput - The input type for the convertAudio function.
 * - ConvertAudioOutput - The return type for the convertAudio function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import wav from 'wav';

const ConvertAudioInputSchema = z.object({
  audioDataUri: z
    .string()
    .describe(
      'The audio data URI to convert, must include a MIME type and use Base64 encoding. Expected format: \'data:<mimetype>;base64,<encoded_data>\'.' // Corrected description
    ),
  targetLanguage: z.string().describe('The target language for the audio.'),
});
export type ConvertAudioInput = z.infer<typeof ConvertAudioInputSchema>;

const ConvertAudioOutputSchema = z.object({
  convertedAudioDataUri: z
    .string()
    .describe('The converted audio as a data URI in WAV format.'),
});
export type ConvertAudioOutput = z.infer<typeof ConvertAudioOutputSchema>;

export async function convertAudio(input: ConvertAudioInput): Promise<ConvertAudioOutput> {
  return convertAudioFlow(input);
}

async function toWav(
  pcmData: Buffer,
  channels = 1,
  rate = 24000,
  sampleWidth = 2
): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels,
      sampleRate: rate,
      bitDepth: sampleWidth * 8,
    });

    let bufs = [] as any[];
    writer.on('error', reject);
    writer.on('data', function (d) {
      bufs.push(d);
    });
    writer.on('end', function () {
      resolve(Buffer.concat(bufs).toString('base64'));
    });

    writer.write(pcmData);
    writer.end();
  });
}

const convertAudioPrompt = ai.definePrompt({
  name: 'convertAudioPrompt',
  input: {schema: ConvertAudioInputSchema},
  output: {schema: z.string().describe('The translated audio.')},
  prompt: `You are an expert audio translator. Translate the following audio to {{targetLanguage}}:

  Audio: {{audioDataUri}}`,
});

const convertAudioFlow = ai.defineFlow(
  {
    name: 'convertAudioFlow',
    inputSchema: ConvertAudioInputSchema,
    outputSchema: ConvertAudioOutputSchema,
  },
  async input => {
    const {output} = await convertAudioPrompt(input);

    if (!output) {
      throw new Error('No translated audio returned.');
    }

    const { media } = await ai.generate({
        model: 'googleai/gemini-2.5-flash-preview-tts',
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Algenib' },
            },
          },
        },
        prompt: output,
      });

    if (!media) {
        throw new Error('no media returned');
    }

    const audioBuffer = Buffer.from(
      media.url.substring(media.url.indexOf(',') + 1),
      'base64'
    );

    const convertedAudioDataUri = 'data:audio/wav;base64,' + (await toWav(audioBuffer));

    return { convertedAudioDataUri };
  }
);



