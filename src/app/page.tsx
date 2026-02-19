
"use client";

import { useTransition, useState, Fragment } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { synthesizeContentAction, type SynthesisResult } from './actions';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { BookText, Bot, BrainCircuit, Link as LinkIcon } from 'lucide-react';
import Link from 'next/link';
import { Checkbox } from '@/components/ui/checkbox';

const formSchema = z.object({
  topics: z.string().min(1, {
    message: 'Please provide at least one topic.',
  }),
  tone: z.enum(['Professional', 'Witty', 'Minimalist', 'Technical']),
});

// Component to parse and display the result with interactive citations
function ResultDisplay({ result }: { result: SynthesisResult }) {
  const [blogPost, sourcesListStr] = (() => {
    // Find the start of the sources list
    const sourcesStartIndex = result.content.search(/\n\[1\]/);
    if (sourcesStartIndex === -1) {
      return [result.content, ''];
    }
    return [
      result.content.substring(0, sourcesStartIndex).trim(),
      result.content.substring(sourcesStartIndex).trim(),
    ];
  })();

  const sourcesMap = new Map<string, string>();
  if (sourcesListStr) {
    const sourceRegex = /\[(\d+)\]\s*(https?:\/\/[^\s]+)/g;
    let match;
    while ((match = sourceRegex.exec(sourcesListStr)) !== null) {
      sourcesMap.set(match[1], match[2]);
    }
  }

  const renderContentWithCitations = () => {
    if (!sourcesMap.size) return blogPost;
    
    const parts = blogPost.split(/(\[\d+\])/g);

    return parts.map((part, index) => {
      const citationMatch = part.match(/\[(\d+)\]/);
      if (citationMatch) {
        const citationNumber = citationMatch[1];
        const url = sourcesMap.get(citationNumber);
        if (url) {
          return (
            <TooltipProvider key={index} delayDuration={100}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <sup>
                    <a 
                      href={url} 
                      target="_blank" 
                      rel="noopener noreferrer" 
                      className="mx-0.5 text-accent hover:text-accent/80 cursor-pointer font-bold no-underline"
                      aria-label={`Citation ${citationNumber}`}
                    >
                      [{citationNumber}]
                    </a>
                  </sup>
                </TooltipTrigger>
                <TooltipContent>
                  <p className="flex items-center gap-2">
                    <LinkIcon className="h-4 w-4" />
                    <span>{url}</span>
                  </p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          );
        }
      }
      // Use dangerouslySetInnerHTML to render newlines from the AI
      const sanitizedPart = part.replace(/\n/g, '<br />');
      return <span key={index} dangerouslySetInnerHTML={{ __html: sanitizedPart }} />;
    });
  };
  
  // Split the blog post by newlines to handle headings and paragraphs
  const blogParts = blogPost.split('\n\n');

  return (
    <div className="space-y-6 text-foreground/90">
      {blogParts.map((part, index) => {
        if (part.startsWith('Blog Title:')) {
          return <h2 key={index} className="text-3xl font-bold font-headline">{part.replace('Blog Title:', '').trim()}</h2>;
        }
        if (part.startsWith('Introduction:')) {
            return <p key={index} className="text-lg leading-relaxed">{part.replace('Introduction:', '').trim()}</p>;
        }
        if (part.startsWith('Conclusion:')) {
            return <p key={index} className="text-lg leading-relaxed border-t pt-4 mt-4">{part.replace('Conclusion:', '').trim()}</p>;
        }
        if (part.startsWith('###')) {
             return <h3 key={index} className="text-xl font-bold font-headline">{part.replace('###', '').trim()}</h3>;
        }

        // For body paragraphs, render with citations
        const citationParts = part.split(/(\[\d+\])/g);
        return (
          <p key={index} className="text-lg leading-relaxed">
            {citationParts.map((p, i) => {
              const citationMatch = p.match(/\[(\d+)\]/);
              if (citationMatch) {
                const citationNumber = citationMatch[1];
                const url = sourcesMap.get(citationNumber);
                if (url) {
                  return (
                    <TooltipProvider key={i} delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <sup>
                            <a 
                              href={url} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="mx-0.5 text-accent hover:text-accent/80 cursor-pointer font-bold no-underline"
                              aria-label={`Citation ${citationNumber}`}
                            >
                              [{citationNumber}]
                            </a>
                          </sup>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p className="flex items-center gap-2">
                            <LinkIcon className="h-4 w-4" />
                            <span>{url}</span>
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                }
              }
              return <Fragment key={i}>{p}</Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

function LoadingSkeleton() {
    return (
        <div className="space-y-8">
            <div className="space-y-3">
                <Skeleton className="h-5 w-1/4" />
                <div className="flex gap-4 overflow-x-auto pb-4">
                    <Skeleton className="h-10 w-36 shrink-0 rounded-full" />
                    <Skeleton className="h-10 w-48 shrink-0 rounded-full" />
                    <Skeleton className="h-10 w-40 shrink-0 rounded-full" />
                </div>
            </div>
            <div className="space-y-4 pt-4">
                 <Skeleton className="h-6 w-3/4" />
                 <Skeleton className="h-4 w-full" />
                 <Skeleton className="h-4 w-full" />
                 <Skeleton className="h-4 w-5/6" />
                 <Skeleton className="h-4 w-full" />
                 <Skeleton className="h-4 w-1/2" />
            </div>
        </div>
    )
}

export default function Home() {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<SynthesisResult | null>(null);
  const [sourceSelection, setSourceSelection] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      topics: '',
      tone: 'Professional',
    },
  });

  const handleSourceSelectionChange = (source: string) => {
    const newSelection = {
      ...sourceSelection,
      [source]: !sourceSelection[source],
    };
    setSourceSelection(newSelection);

    const includedSources = Object.keys(newSelection).filter((key) => newSelection[key]);

    if (includedSources.length === 0) {
      toast({
        variant: 'destructive',
        title: 'At least one source required',
        description: 'Please select at least one source to generate content from.',
      });
      setResult(null);
      return;
    }

    const values = form.getValues();
    const dataToSubmit = {
      topics: values.topics,
      rssFeeds: includedSources,
      excludedSources: [],
      tone: values.tone,
    };

    startTransition(async () => {
      const response = await synthesizeContentAction(dataToSubmit);
      if (response.success && response.data) {
        setResult(response.data);
      } else {
        toast({
          variant: 'destructive',
          title: 'Synthesis Failed',
          description: response.error,
        });
        // On failure, revert the checkbox
        setSourceSelection(sourceSelection);
      }
    });
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    setResult(null);
    setSourceSelection({});

    const dataToSubmit = {
        topics: values.topics,
        rssFeeds: [],
        excludedSources: [],
        tone: values.tone,
    };

    startTransition(async () => {
        const response = await synthesizeContentAction(dataToSubmit);
        if (response.success && response.data) {
            setResult(response.data);
            const initialSelection = response.data.sources.reduce((acc, src) => {
              acc[src] = true;
              return acc;
            }, {} as Record<string, boolean>);
            setSourceSelection(initialSelection);
        } else {
            toast({
                variant: "destructive",
                title: "Synthesis Failed",
                description: response.error,
            });
        }
    });
  }

  return (
    <main className="container py-8 md:py-16">
      <div className="mx-auto max-w-3xl space-y-12">
        <header className="text-center space-y-4">
          <div className="inline-block rounded-full bg-primary/10 p-3">
            <BrainCircuit className="h-8 w-8 text-primary" />
          </div>
          <h1 className="font-headline text-4xl md:text-5xl font-bold text-primary">
            GenMantra Synthesis Engine
          </h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Synthesize unique blog posts from multiple sources with your chosen tone, powered by GenMantra's AI.
          </p>
        </header>

        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="font-headline text-2xl flex items-center gap-3"><BookText/>Create Your Synthesis</CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
                <FormField
                  control={form.control}
                  name="topics"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="flex items-center gap-2 text-base"><BookText/> Topics</FormLabel>
                      <FormControl>
                          <Input
                          placeholder="e.g., AI in healthcare, renewable energy"
                          {...field}
                          />
                      </FormControl>
                      <FormDescription>
                          Enter topics to guide the content synthesis.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="tone"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-base">Adapt Tone</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a tone for the content" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="Professional">Professional</SelectItem>
                          <SelectItem value="Witty">Witty</SelectItem>
                          <SelectItem value="Minimalist">Minimalist</SelectItem>
                          <SelectItem value="Technical">Technical</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormDescription>
                        Choose the writing style for the synthesized blog post.
                      </FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isPending} size="lg" className="w-full md:w-auto">
                    {isPending ? 'Synthesizing...' : 'Synthesize Content'}
                    <Bot className="ml-2 h-4 w-4" />
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {isPending && (
          <Card className="shadow-lg animate-pulse">
            <CardHeader><CardTitle className="font-headline text-2xl">Generating Content...</CardTitle></CardHeader>
            <CardContent>
              <LoadingSkeleton />
            </CardContent>
          </Card>
        )}

        {result && !isPending && (
            <div className="animate-in fade-in-0 slide-in-from-bottom-4 duration-500">
                <Card className="shadow-lg">
                    <CardHeader>
                        <CardTitle className="font-headline text-2xl">Synthesized Content</CardTitle>
                         {result.sources && result.sources.length > 0 && (
                            <div className="pt-4">
                                <h3 className="text-sm font-medium text-muted-foreground mb-3">Sources Used</h3>
                                <div className="flex gap-2 flex-wrap">
                                    {Object.keys(sourceSelection).map((source, index) => (
                                        <div key={index} className="flex items-center gap-2 rounded-full bg-secondary px-3 py-2 text-xs font-medium transition-colors">
                                            <Checkbox
                                                id={`source-${index}`}
                                                checked={sourceSelection[source]}
                                                onCheckedChange={() => handleSourceSelectionChange(source)}
                                            />
                                            <label
                                                htmlFor={`source-${index}`}
                                                className="flex cursor-pointer items-center gap-1.5"
                                            >
                                                <LinkIcon size={12} />
                                                <Link href={source} target="_blank" rel="noopener noreferrer" className="hover:underline">
                                                    {new URL(source).hostname.replace('www.','')}
                                                </Link>
                                            </label>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </CardHeader>
                    <CardContent>
                        <ResultDisplay result={result} />
                    </CardContent>
                </Card>
            </div>
        )}
      </div>
    </main>
  );
}
