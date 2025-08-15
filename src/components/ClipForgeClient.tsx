'use client';

import { useState, useMemo, ChangeEvent, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { formatTime, getYouTubeVideoId } from '@/lib/utils';
import { ClipForgeLogo } from '@/components/icons';
import { Upload, Scissors, Clapperboard, Languages, MessageSquare, Download, Loader2, Play, Film } from 'lucide-react';
import { generateCaptions } from '@/ai/flows/generate-captions';
import { convertAudio } from '@/ai/flows/convert-audio';
import { clipVideo } from '@/ai/flows/clip-video';
import { downloadYouTubeVideo } from '@/ai/flows/download-youtube-video';

export default function ClipForgeClient() {
  const { toast } = useToast();

  const [url, setUrl] = useState('');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [videoDuration, setVideoDuration] = useState(0);

  const [startTime, setStartTime] = useState(0);
  const [endTime, setEndTime] = useState(30);

  const [logo, setLogo] = useState<string | null>(null);
  const [creditsText, setCreditsText] = useState('');
  const [creditsPosition, setCreditsPosition] = useState('bottom-left');

  const [showCaptions, setShowCaptions] = useState(false);
  const [generatedCaptions, setGeneratedCaptions] = useState('');
  const [targetLanguage, setTargetLanguage] = useState('es');

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState('');
  const [previewKey, setPreviewKey] = useState(0);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setVideoFile(file);
      const url = URL.createObjectURL(file);
      setVideoSrc(url);
      setVideoId(null);
      setUrl('');
      toast({
        title: 'Video Loaded',
        description: 'Your video has been loaded from the file.',
      });
    }
  };
  
  const handleVideoMetadata = (e: React.SyntheticEvent<HTMLVideoElement, Event>) => {
      const duration = e.currentTarget.duration;
      if(isFinite(duration)) {
          setVideoDuration(duration);
          setEndTime(Math.min(30, duration));
      }
  };

  const handleLoadVideo = () => {
    const id = getYouTubeVideoId(url);
    if (id) {
      setVideoId(id);
      setVideoFile(null);
      setVideoSrc(null);
      setStartTime(0);
      setEndTime(30);
      setVideoDuration(300); // Mock duration for youtube
      toast({
        title: 'Video Loaded',
        description: 'You can now select a clip segment.',
      });
    } else {
      toast({
        variant: 'destructive',
        title: 'Invalid URL',
        description: 'Please enter a valid YouTube video URL.',
      });
    }
  };
  
  const handlePreview = () => {
    if(!videoId && !videoFile) {
      toast({
        variant: 'destructive',
        title: 'No Video Loaded',
        description: 'Please load a video first.',
      });
      return;
    }
    if (videoFile && videoSrc) {
        const videoElement = document.getElementById('video-preview') as HTMLVideoElement;
        if (videoElement) {
            videoElement.currentTime = startTime;
            videoElement.play();
            setTimeout(() => {
                videoElement.pause();
            }, (endTime - startTime) * 1000);
        }
    } else {
        setPreviewKey(prev => prev + 1);
    }
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogo(URL.createObjectURL(file));
    }
  };
  
  const handleGenerateCaptions = async () => {
    if (!videoFile) {
        toast({variant: 'destructive', title: 'Error', description: 'Please upload a video file to generate captions.' });
        return;
    }
    setIsProcessing(true);
    setProcessingMessage('Generating captions...');
    try {
      const reader = new FileReader();
      reader.readAsDataURL(videoFile);
      reader.onload = async () => {
        const videoDataUri = reader.result as string;
        const result = await generateCaptions({ videoDataUri });
        setGeneratedCaptions(result.captions);
        setShowCaptions(true);
        toast({ title: 'Success', description: 'Captions generated successfully.' });
      };
      reader.onerror = (error) => {
        console.error('Error reading file:', error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to read video file.' });
      };
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to generate captions.' });
    } finally {
      setIsProcessing(false);
      setProcessingMessage('');
    }
  };

  const handleConvertVoice = async () => {
     if (!videoFile) {
        toast({variant: 'destructive', title: 'Error', description: 'Please upload a video file to convert voice.' });
        return;
    }
    setIsProcessing(true);
    setProcessingMessage('Converting voice...');
    try {
        const reader = new FileReader();
        reader.readAsDataURL(videoFile);
        reader.onload = async () => {
            const videoDataUri = reader.result as string;
            // Note: convertAudio expects audioDataUri, here we pass videoDataUri.
            // The flow would ideally extract audio first. For now, this will call the flow.
            const { convertedAudioDataUri } = await convertAudio({ audioDataUri: videoDataUri, targetLanguage });
            // We can play the converted audio here if we have an audio element.
            const audio = new Audio(convertedAudioDataUri);
            audio.play();
            toast({ title: 'Success', description: 'Voice converted and is now playing.' });
        };
        reader.onerror = (error) => {
            console.error('Error reading file:', error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to read video file.' });
        };
    } catch (error) {
        console.error(error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to convert voice.' });
    } finally {
        setIsProcessing(false);
        setProcessingMessage('');
    }
  };

  const handleGenerateClip = async () => {
    if(!videoFile && !videoId) {
       toast({
        variant: 'destructive',
        title: 'No Video Loaded',
        description: 'Please load a video to generate a clip.',
      });
      return;
    }
    setIsProcessing(true);
    setProcessingMessage('Generating your clip...');
    try {
      let clippedVideoDataUri: string;
      let fileExtension = 'mp4';

      if (videoFile) {
        const reader = new FileReader();
        reader.readAsDataURL(videoFile);
        clippedVideoDataUri = await new Promise((resolve, reject) => {
          reader.onload = async () => {
            const videoDataUri = reader.result as string;
            try {
              const result = await clipVideo({ videoDataUri, startTime, endTime });
              fileExtension = videoFile.name.split('.').pop() || 'mp4';
              resolve(result.clippedVideoDataUri);
            } catch (error) {
              reject(error);
            }
          };
          reader.onerror = (error) => reject(error);
        });
      } else if (videoId) {
        const result = await downloadYouTubeVideo({ videoId, startTime, endTime });
        clippedVideoDataUri = result.clippedVideoDataUri;
      } else {
        throw new Error('No video source selected');
      }
            
      const link = document.createElement('a');
      link.href = clippedVideoDataUri;
      link.download = `clipped-video.${fileExtension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      toast({ title: 'Success', description: 'Your clip is ready for download!' });
    } catch (error) {
        console.error(error);
        toast({ variant: 'destructive', title: 'Error', description: 'Failed to generate clip.' });
    } finally {
        setIsProcessing(false);
        setProcessingMessage('');
    }
  };

  const embedUrl = useMemo(() => {
    if (!videoId) return '';
    // The key forces the iframe to re-render.
    return `https://www.youtube.com/embed/${videoId}?start=${startTime}&end=${endTime}&autoplay=1&controls=0&rel=0&modestbranding=1&iv_load_policy=3&key=${previewKey}`;
  }, [videoId, startTime, endTime, previewKey]);

  useEffect(() => {
    if (startTime > endTime) {
      setStartTime(endTime);
    }
  }, [endTime, startTime]);

  const creditPositionClasses = {
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
  }[creditsPosition];

  const canGenerate = videoFile || videoId;

  return (
    <div className="container mx-auto p-4 sm:p-6 md:p-8 min-h-screen">
      <header className="flex items-center gap-3 mb-8">
        <ClipForgeLogo className="h-8 w-8 text-primary" />
        <h1 className="text-3xl font-bold tracking-tighter text-foreground">ClipForge</h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 flex flex-col gap-6">
          <Card className="overflow-hidden">
            <CardContent className="p-0">
              <div className="aspect-video w-full bg-card-foreground/5 relative">
                {videoSrc ? (
                    <video id="video-preview" src={videoSrc} controls className="w-full h-full" onLoadedMetadata={handleVideoMetadata}></video>
                ) : videoId ? (
                  <iframe
                    key={previewKey}
                    src={embedUrl}
                    title="YouTube video player"
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="w-full h-full"
                  ></iframe>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground p-4 text-center">
                    <Clapperboard className="h-16 w-16 mb-4" />
                    <p className="text-lg font-medium">Your video preview will appear here.</p>
                    <p className="text-sm">Enter a YouTube URL or upload a file to get started.</p>
                  </div>
                )}
                {logo && <img src={logo} alt="Uploaded Logo" className="absolute top-4 right-4 h-16 w-auto object-contain rounded-md shadow-lg" />}
                {creditsText && <p className={`absolute text-sm font-semibold bg-black/50 text-white py-1 px-3 rounded-md ${creditPositionClasses}`}>{creditsText}</p>}
              </div>
            </CardContent>
          </Card>
          {showCaptions && (
             <Card>
                <CardHeader>
                    <CardTitle>Generated Captions</CardTitle>
                    <CardDescription>Edit the AI-generated captions below.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Textarea 
                        value={generatedCaptions} 
                        onChange={(e) => setGeneratedCaptions(e.target.value)}
                        placeholder="Captions will appear here..."
                        rows={5}
                        className="bg-background"
                    />
                </CardContent>
            </Card>
          )}
        </div>

        <div className="lg:col-span-1">
          <Card className="sticky top-8">
            <CardHeader>
              <CardTitle>Clip Controls</CardTitle>
              <CardDescription>Configure and generate your video clip.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              <div className="flex w-full items-center space-x-2">
                <Input
                  type="text"
                  placeholder="Enter YouTube URL..."
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleLoadVideo()}
                />
                <Button onClick={handleLoadVideo} disabled={isProcessing}>Load</Button>
              </div>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">
                    Or
                    </span>
                </div>
              </div>
               <div className="flex flex-col space-y-2">
                 <Label htmlFor="video-upload">Upload Video File</Label>
                 <Input id="video-upload" type="file" accept="video/*" onChange={handleFileChange} className="file:text-primary-foreground" disabled={isProcessing} />
               </div>


              <Accordion type="single" collapsible defaultValue="trimming" className="w-full">
                <AccordionItem value="trimming">
                  <AccordionTrigger><Scissors className="mr-2 h-4 w-4" />Trimming</AccordionTrigger>
                  <AccordionContent className="pt-2 space-y-6">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <Label htmlFor="start-time">Start Time</Label>
                        <span className="text-sm font-mono">{formatTime(startTime)}</span>
                      </div>
                      <Slider id="start-time" disabled={!canGenerate || isProcessing} value={[startTime]} onValueChange={([v]) => setStartTime(v)} max={videoDuration} step={1} />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <Label htmlFor="end-time">End Time</Label>
                        <span className="text-sm font-mono">{formatTime(endTime)}</span>
                      </div>
                      <Slider id="end-time" disabled={!canGenerate || isProcessing} value={[endTime]} onValueChange={([v]) => setEndTime(v)} max={videoDuration} step={1} />
                    </div>
                  </AccordionContent>
                </AccordionItem>
                
                <AccordionItem value="branding">
                  <AccordionTrigger><Upload className="mr-2 h-4 w-4" />Branding</AccordionTrigger>
                  <AccordionContent className="pt-2 space-y-4">
                    <div>
                      <Label htmlFor="logo-upload">Upload Logo</Label>
                      <Input id="logo-upload" type="file" accept="image/*" onChange={handleLogoUpload} className="mt-2 file:text-primary-foreground" disabled={isProcessing} />
                    </div>
                    <div>
                      <Label htmlFor="credits-text">Credits Text</Label>
                       <Input id="credits-text" placeholder="e.g. @yourhandle" value={creditsText} onChange={e => setCreditsText(e.target.value)} className="mt-2" disabled={isProcessing} />
                    </div>
                    <div>
                       <Label htmlFor="credits-position">Position</Label>
                       <Select value={creditsPosition} onValueChange={setCreditsPosition} disabled={isProcessing}>
                          <SelectTrigger id="credits-position" className="w-full mt-2">
                            <SelectValue placeholder="Select position" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="bottom-left">Bottom Left</SelectItem>
                            <SelectItem value="bottom-right">Bottom Right</SelectItem>
                            <SelectItem value="top-left">Top Left</SelectItem>
                            <SelectItem value="top-right">Top Right</SelectItem>
                          </SelectContent>
                        </Select>
                    </div>
                  </AccordionContent>
                </AccordionItem>

                <AccordionItem value="ai-features">
                  <AccordionTrigger>
                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2"><path d="m12 3-1.9 4.8-4.8 1.9 4.8 1.9L12 16l1.9-4.8 4.8-1.9-4.8-1.9Z"/><path d="M5 3v4"/><path d="M19 17v4"/><path d="M3 5h4"/><path d="M17 19h4"/></svg>
                    AI Features
                  </AccordionTrigger>
                  <AccordionContent className="pt-2 space-y-4">
                    <div className="flex items-center justify-between rounded-lg border p-3 shadow-sm">
                        <div className="space-y-0.5">
                            <Label>Enable Captions</Label>
                            <p className="text-[0.8rem] text-muted-foreground">Toggle AI-generated captions.</p>
                        </div>
                        <Switch checked={showCaptions} onCheckedChange={setShowCaptions} disabled={!videoFile || isProcessing} />
                    </div>
                    <Button onClick={handleGenerateCaptions} disabled={!videoFile || isProcessing} className="w-full">
                        <MessageSquare className="mr-2 h-4 w-4" /> Generate Captions
                    </Button>
                    <div className="space-y-2">
                        <Label>Convert Voice Language</Label>
                        <Select value={targetLanguage} onValueChange={setTargetLanguage} disabled={!videoFile || isProcessing}>
                            <SelectTrigger><SelectValue placeholder="Select language" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="es">Spanish</SelectItem>
                                <SelectItem value="fr">French</SelectItem>
                                <SelectItem value="de">German</SelectItem>
                                <SelectItem value="ja">Japanese</SelectItem>
                            </SelectContent>
                        </Select>
                         <Button onClick={handleConvertVoice} disabled={!videoFile || isProcessing} className="w-full">
                            <Languages className="mr-2 h-4 w-4" /> Convert Voice
                        </Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
               <Button onClick={handlePreview} size="lg" variant="secondary" className="w-full" disabled={!canGenerate || isProcessing}>
                <Play className="mr-2 h-4 w-4" /> Preview Clip
              </Button>
              <Button onClick={handleGenerateClip} size="lg" className="w-full" disabled={!canGenerate || isProcessing}>
                {isProcessing ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
                {isProcessing ? processingMessage : 'Generate & Download Clip'}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}
