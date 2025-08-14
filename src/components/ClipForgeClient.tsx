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
import { Upload, Scissors, Clapperboard, Languages, MessageSquare, Download, Loader2, Play } from 'lucide-react';

export default function ClipForgeClient() {
  const { toast } = useToast();

  const [url, setUrl] = useState('');
  const [videoId, setVideoId] = useState<string | null>(null);
  const [duration, setDuration] = useState(300); // Mock duration: 5 minutes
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

  const handleLoadVideo = () => {
    const id = getYouTubeVideoId(url);
    if (id) {
      setVideoId(id);
      setStartTime(0);
      setEndTime(30);
      setDuration(300); // Reset with mock duration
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
    if(!videoId) {
      toast({
        variant: 'destructive',
        title: 'No Video Loaded',
        description: 'Please load a video first.',
      });
      return;
    }
    setPreviewKey(prev => prev + 1);
  };

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLogo(URL.createObjectURL(file));
    }
  };

  const processWithToast = (message: string, successMessage: string, action: () => void) => {
    setIsProcessing(true);
    setProcessingMessage(message);
    setTimeout(() => {
      action();
      setIsProcessing(false);
      setProcessingMessage('');
      toast({
        title: 'Success',
        description: successMessage,
      });
    }, 2500);
  };
  
  const handleGenerateCaptions = () => processWithToast(
    'Generating captions...', 
    'Captions generated successfully.', 
    () => setGeneratedCaptions('These are automatically generated captions for your video clip. You can edit them here before exporting. This showcases the AI-powered captioning feature of ClipForge.')
  );

  const handleConvertVoice = () => processWithToast(
    'Converting voice...',
    'Voice converted successfully.',
    () => {} // No visual output change for this mock
  );

  const handleGenerateClip = () => {
    if(!videoId) {
       toast({
        variant: 'destructive',
        title: 'No Video Loaded',
        description: 'Please load a video first to generate a clip.',
      });
      return;
    }
    processWithToast(
    'Generating your clip...',
    'Your clip is ready for download!',
    () => {} // Mock download
  )};

  const embedUrl = useMemo(() => {
    if (!videoId) return '';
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
                {videoId ? (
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
                    <p className="text-sm">Enter a YouTube URL to get started.</p>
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

              <Accordion type="single" collapsible defaultValue="trimming" className="w-full">
                <AccordionItem value="trimming">
                  <AccordionTrigger><Scissors className="mr-2 h-4 w-4" />Trimming</AccordionTrigger>
                  <AccordionContent className="pt-2 space-y-6">
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <Label htmlFor="start-time">Start Time</Label>
                        <span className="text-sm font-mono">{formatTime(startTime)}</span>
                      </div>
                      <Slider id="start-time" disabled={!videoId || isProcessing} value={[startTime]} onValueChange={([v]) => setStartTime(v)} max={duration} step={1} />
                    </div>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <Label htmlFor="end-time">End Time</Label>
                        <span className="text-sm font-mono">{formatTime(endTime)}</span>
                      </div>
                      <Slider id="end-time" disabled={!videoId || isProcessing} value={[endTime]} onValueChange={([v]) => setEndTime(v)} max={duration} step={1} />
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
                        <Switch checked={showCaptions} onCheckedChange={setShowCaptions} disabled={!videoId || isProcessing} />
                    </div>
                    <Button onClick={handleGenerateCaptions} disabled={!videoId || isProcessing} className="w-full">
                        <MessageSquare className="mr-2 h-4 w-4" /> Generate Captions
                    </Button>
                    <div className="space-y-2">
                        <Label>Convert Voice Language</Label>
                        <Select value={targetLanguage} onValueChange={setTargetLanguage} disabled={!videoId || isProcessing}>
                            <SelectTrigger><SelectValue placeholder="Select language" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="es">Spanish</SelectItem>
                                <SelectItem value="fr">French</SelectItem>
                                <SelectItem value="de">German</SelectItem>
                                <SelectItem value="ja">Japanese</SelectItem>
                            </SelectContent>
                        </Select>
                         <Button onClick={handleConvertVoice} disabled={!videoId || isProcessing} className="w-full">
                            <Languages className="mr-2 h-4 w-4" /> Convert Voice
                        </Button>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </CardContent>
            <CardFooter className="flex flex-col gap-2">
               <Button onClick={handlePreview} size="lg" variant="secondary" className="w-full" disabled={!videoId || isProcessing}>
                <Play className="mr-2 h-4 w-4" /> Preview Clip
              </Button>
              <Button onClick={handleGenerateClip} size="lg" className="w-full" disabled={isProcessing}>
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
