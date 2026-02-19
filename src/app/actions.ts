
'use server';

import { z } from 'zod';
import { generateBlogContent } from '@/ai/flows/generate-blog-content';
import { addInlineCitations } from '@/ai/flows/add-inline-citations';

const synthesisSchema = z.object({
  topics: z.string().min(1, 'Please provide at least one topic.'),
  rssFeeds: z.array(z.string().url()).min(1, 'Please provide at least one source to include.'),
  excludedSources: z.array(z.string().url()),
  tone: z.enum(['Professional', 'Witty', 'Minimalist', 'Technical']),
});

export type SynthesisResult = {
  content: string;
  sources: string[];
};

export async function synthesizeContentAction(
  values: z.infer<typeof synthesisSchema>
): Promise<{ success: boolean; data: SynthesisResult | null; error: string | null }> {
  
  const validation = synthesisSchema.safeParse(values);

  if (!validation.success) {
    return { success: false, data: null, error: validation.error.errors.map(e => e.message).join(', ') };
  }

  const { topics, rssFeeds, excludedSources, tone } = validation.data;

  try {
    const blogContentResult = await generateBlogContent({
      topics,
      rssFeeds,
      excludedSources,
      tone,
    });

    if (!blogContentResult || !blogContentResult.blogPost || !blogContentResult.sources) {
        throw new Error('Failed to generate blog content or retrieve sources.');
    }
    
    if (blogContentResult.sources.length === 0) {
        return { success: false, data: null, error: 'No valid sources found after filtering. Please check your included and excluded sources.' };
    }

    const citationResult = await addInlineCitations({
      blogPostContent: blogContentResult.blogPost,
      sources: blogContentResult.sources,
    });

    if (!citationResult || !citationResult.contentWithCitations) {
      throw new Error('Failed to add citations to content.');
    }
    
    const uniqueSources = [...new Set(blogContentResult.sources.map(s => s.url))];

    return {
      success: true,
      data: {
        content: citationResult.contentWithCitations,
        sources: uniqueSources,
      },
      error: null,
    };
  } catch (error) {
    console.error(error);
    const errorMessage = error instanceof Error ? error.message : 'An unexpected error occurred during synthesis.';
    return { success: false, data: null, error: errorMessage };
  }
}
