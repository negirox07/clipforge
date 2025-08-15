'use server';

import { v4 as uuidv4 } from 'uuid';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegStatic from 'ffmpeg-static';
import fs from 'fs/promises';
import path from 'path';
import { exec } from 'child_process';

if (ffmpegStatic) {
  ffmpeg.setFfmpegPath(ffmpegStatic);
}

export async function clipVideoWithFfmpeg(videoDataUri: string, startTime: number, endTime: number): Promise<string> {
  const tempDir = path.join('/tmp', uuidv4());
  await fs.mkdir(tempDir, { recursive: true });

  const matches = videoDataUri.match(/^data:(video\/\w+);base64,(.*)$/);
  if (!matches || matches.length < 3) {
    throw new Error('Invalid video data URI');
  }

  const mimeType = matches[1];
  const base64Data = matches[2];
  const extension = mimeType.split('/')[1];

  const inputPath = path.join(tempDir, `input.${extension}`);
  const outputPath = path.join(tempDir, `output.${extension}`);

  await fs.writeFile(inputPath, base64Data, { encoding: 'base64' });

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
  await fs.rm(tempDir, { recursive: true, force: true });

  return `data:${mimeType};base64,${clippedVideoBuffer.toString('base64')}`;
}

export async function downloadAndClipYouTubeVideo(videoId: string, startTime: number, endTime: number): Promise<string> {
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

    return `data:video/mp4;base64,${clippedVideoBuffer.toString('base64')}`;
}
