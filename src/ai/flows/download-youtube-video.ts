'use server';

/**
 * @fileOverview Downloads and clips a YouTube video.
 *
 * - downloadYouTubeVideo - A function that handles the video download and clipping process.
 * - DownloadYouTubeVideoInput - The input type for the downloadYouTubeVideo function.
 * - DownloadYouTubeVideoOutput - The return type for the downloadYouTubeVideo function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {v4 as uuidv4} from 'uuid';
import fs from 'fs/promises';
import path from 'path';
import {exec} from 'child_process';
import ffmpegStatic from 'ffmpeg-static';
import ffmpeg from 'fluent-ffmpeg';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

const DownloadYouTubeVideoInputSchema = z.object({
  videoId: z.string().describe('The ID of the YouTube video.'),
  startTime: z.number().describe('The start time of the clip in seconds.'),
  endTime: z.number().describe('The end time of the clip in seconds.'),
});
export type DownloadYouTubeVideoInput = z.infer<
  typeof DownloadYouTubeVideoInputSchema
>;

const DownloadYouTubeVideoOutputSchema = z.object({
  clippedVideoDataUri: z
    .string()
    .describe('The clipped video as a data URI.'),
});
export type DownloadYouTubeVideoOutput = z.infer<
  typeof DownloadYouTubeVideoOutputSchema
>;

export async function downloadYouTubeVideo(
  input: DownloadYouTubeVideoInput
): Promise<DownloadYouTubeVideoOutput> {
  return downloadYouTubeVideoFlow(input);
}

const downloadYouTubeVideoFlow = ai.defineFlow(
  {
    name: 'downloadYouTubeVideoFlow',
    inputSchema: DownloadYouTubeVideoInputSchema,
    outputSchema: DownloadYouTubeVideoOutputSchema,
  },
  async ({videoId, startTime, endTime}) => {
    const tempDir = path.join('/tmp', uuidv4());
    await fs.mkdir(tempDir, {recursive: true});
    const videoUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const filename = `${uuidv4()}.mp4`;
    const outputPath = path.join(tempDir, filename);

    await new Promise<void>((resolve, reject) => {
      const command = `yt-dlp -f 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best' -o '${outputPath}' '${videoUrl}'`;
      exec(command, (error, stdout, stderr) => {
        if (error) {
          console.error(`exec error: ${error}`);
          return reject(error);
        }
        resolve();
      });
    });

    const clippedOutputPath = path.join(tempDir, `clipped-${filename}`);

    await new Promise<void>((resolve, reject) => {
        ffmpeg(outputPath)
          .setStartTime(startTime)
          .setDuration(endTime - startTime)
          .output(clippedOutputPath)
          .on('end', () => resolve())
          .on('error', err => reject(err))
          .run();
      });

    const clippedVideoBuffer = await fs.readFile(clippedOutputPath);
    await fs.rm(tempDir, {recursive: true, force: true});

    const clippedVideoDataUri = `data:video/mp4;base64,${clippedVideoBuffer.toString(
      'base64'
    )}`;

    return {clippedVideoDataUri};
  }
);
