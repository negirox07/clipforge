'use server';

/**
 * @fileOverview Clips a video to a specified start and end time.
 *
 * - clipVideo - A function that handles the video clipping process.
 * - ClipVideoInput - The input type for the clipVideo function.
 * - ClipVideoOutput - The return type for the clipVideo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {v4 as uuidv4} from 'uuid';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs/promises';
import path from 'path';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

const ClipVideoInputSchema = z.object({
  videoDataUri: z
    .string()
    .describe(
      "A video clip, as a data URI that must include a MIME type and use Base64 encoding. Expected format: 'data:<mimetype>;base64,<encoded_data>'."
    ),
  startTime: z.number().describe('The start time of the clip in seconds.'),
  endTime: z.number().describe('The end time of the clip in seconds.'),
});
export type ClipVideoInput = z.infer<typeof ClipVideoInputSchema>;

const ClipVideoOutputSchema = z.object({
  clippedVideoDataUri: z
    .string()
    .describe('The clipped video as a data URI.'),
});
export type ClipVideoOutput = z.infer<typeof ClipVideoOutputSchema>;

export async function clipVideo(
  input: ClipVideoInput
): Promise<ClipVideoOutput> {
  return clipVideoFlow(input);
}

const clipVideoFlow = ai.defineFlow(
  {
    name: 'clipVideoFlow',
    inputSchema: ClipVideoInputSchema,
    outputSchema: ClipVideoOutputSchema,
  },
  async ({videoDataUri, startTime, endTime}) => {
    const tempDir = path.join('/tmp', uuidv4());
    await fs.mkdir(tempDir, {recursive: true});

    const matches = videoDataUri.match(/^data:(video\/\w+);base64,(.*)$/);
    if (!matches || matches.length < 3) {
      throw new Error('Invalid video data URI');
    }

    const mimeType = matches[1];
    const base64Data = matches[2];
    const extension = mimeType.split('/')[1];

    const inputPath = path.join(tempDir, `input.${extension}`);
    const outputPath = path.join(tempDir, `output.${extension}`);

    await fs.writeFile(inputPath, base64Data, {encoding: 'base64'});

    await new Promise<void>((resolve, reject) => {
      ffmpeg(inputPath)
        .setStartTime(startTime)
        .setDuration(endTime - startTime)
        .output(outputPath)
        .on('end', () => resolve())
        .on('error', err => reject(err))
        .run();
    });

    const clippedVideoBuffer = await fs.readFile(outputPath);
    await fs.rm(tempDir, {recursive: true, force: true});

    const clippedVideoDataUri = `data:${mimeType};base64,${clippedVideoBuffer.toString(
      'base64'
    )}`;

    return {clippedVideoDataUri};
  }
);
