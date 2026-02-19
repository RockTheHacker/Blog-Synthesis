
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

// Schema for individual source content, copied from the mock function in generate-blog-content.ts
const SourceContentSchema = z.object({
  url: z.string().url(),
  content: z.string(),
});

/**
 * A mock function to simulate fetching and filtering RSS content.
 * This is copied from the AI flow to be used here, as the flow itself doesn't expose it.
 * In a real application, this would involve actual HTTP requests and parsing.
 */
async function fetchAndFilterRSSContent(
  feedUrls: string[],
  excludedUrls: string[]
): Promise<Array<z.infer<typeof SourceContentSchema>>> {
  const allContent: Array<z.infer<typeof SourceContentSchema>> = [];
  const currentTimestamp = new Date().toISOString();
  for (const url of feedUrls) {
    if (!excludedUrls.includes(url)) {
      const mockContent = `
        <article>
            <h1>Insights from ${url.split('/').slice(2, 3)[0]} - Published on ${currentTimestamp}</h1>
            <p>This article from ${url} discusses the future of artificial intelligence in content creation. It highlights a key finding: "AI tools can significantly boost productivity by 30% in creative tasks," according to recent research from a reputable university. Another point is that the ethical implications of AI-generated content are becoming a major concern for regulators globally. This source also mentions that "the integration of AI in workflows is expected to increase by 50% over the next two years."</p>
            <p>The author also speculates about the role of human creativity in an AI-dominated world, suggesting that "human ingenuity will pivot towards guiding and refining AI outputs rather than foundational content generation." This represents a paradigm shift.</p>
            <p>Furthermore, an independent study from a financial institution concluded that "investments in generative AI startups surged by 200% in the last quarter of 2023."</p>
        </article>
      `;
      const textContent = mockContent
        .replace(/<[^>]*>?/gm, ' ')
        .replace(/\s+/g, ' ')
        .trim();

      allContent.push({ url, content: textContent });
    }
  }
  return allContent;
}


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
    const fetchedSources = await fetchAndFilterRSSContent(rssFeeds, excludedSources);
    
    if (fetchedSources.length === 0) {
        return { success: false, data: null, error: 'No valid sources found after filtering. Please check your included and excluded sources.' };
    }

    const blogContentResult = await generateBlogContent({
      topics,
      rssFeeds,
      excludedSources,
      tone,
    });

    if (!blogContentResult || !blogContentResult.blogPost) {
        throw new Error('Failed to generate blog content.');
    }

    const citationResult = await addInlineCitations({
      blogPostContent: blogContentResult.blogPost,
      sources: fetchedSources,
    });

    if (!citationResult || !citationResult.contentWithCitations) {
      throw new Error('Failed to add citations to content.');
    }
    
    const uniqueSources = [...new Set(fetchedSources.map(s => s.url))];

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
