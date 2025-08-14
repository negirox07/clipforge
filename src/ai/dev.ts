import { config } from 'dotenv';
config();

import '@/ai/flows/generate-captions.ts';
import '@/ai/flows/convert-audio.ts';
import '@/ai/flows/clip-video.ts';
