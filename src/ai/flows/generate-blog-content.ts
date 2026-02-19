
'use server';
/**
 * @fileOverview This file implements a Genkit flow for generating a unique blog post
 * by synthesizing content from multiple RSS/Blog feeds, applying a specific tone,
 * and including inline citations to original sources. It also handles filtering
 * out content from explicitly excluded sources.
 *
 * - generateBlogContent - The main function to trigger the blog content generation process.
 * - GenerateBlogContentInput - The input type for the generateBlogContent function, including feed URLs, excluded sources, and desired tone.
 * - GenerateBlogContentOutput - The return type for the generateBlogContent function, containing the synthesized blog post, a list of citations, and the sources used.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';

/**
 * Schema for individual source content, including its URL and extracted text.
 */
const SourceContentSchema = z.object({
  url: z.string().url().describe('The URL of the RSS/Blog feed source.'),
  content: z.string().describe('The extracted text content from the RSS/Blog feed.'),
});

/**
 * Input schema for the blog content generation flow.
 * It defines the RSS feed URLs to include, URLs to exclude, and the desired writing tone.
 */
const GenerateBlogContentFlowInputSchema = z.object({
  topics: z.string().describe('The topics for the blog post.'),
  rssFeeds: z.array(z.string().url()).describe('An array of RSS/Blog feed URLs to synthesize content from.'),
  excludedSources: z.array(z.string().url()).describe('An array of RSS/Blog feed URLs to exclude content from.'),
  tone: z.enum(['Professional', 'Witty', 'Minimalist', 'Technical']).describe('The desired writing tone for the blog post (e.g., Professional, Witty, Minimalist, Technical).'),
});

/**
 * The actual input schema that the prompt will receive, after preprocessing.
 * It includes the tone and the pre-fetched/filtered source content.
 */
const GenerateBlogContentPromptInputSchema = z.object({
  topics: z.string().describe('The topics for the blog post.'),
  tone: z.enum(['Professional', 'Witty', 'Minimalist', 'Technical']).describe('The desired writing tone for the blog post.'),
  sources: z.array(SourceContentSchema).describe('An array of filtered RSS/Blog feed content, including URLs and extracted text.'),
});
export type GenerateBlogContentInput = z.infer<typeof GenerateBlogContentFlowInputSchema>;

/**
 * Output schema for the blog content generation prompt.
 * It defines the synthesized blog post and an array of inline citations.
 */
const GenerateBlogContentPromptOutputSchema = z.object({
  blogPost: z.string().describe('The synthesized blog post content.'),
  citations: z.array(z.object({
    text: z.string().describe('The phrase or fact cited from the source.'),
    source: z.string().url().describe('The URL of the original source for the cited text.'),
  })).describe('An array of inline citations linking facts or unique points to their original sources, Perplexity style. Each citation should include the exact text cited and its source URL.'),
});

/**
 * Output schema for the blog content generation flow.
 * Extends the prompt output to also include the sources that were used.
 */
const GenerateBlogContentFlowOutputSchema = GenerateBlogContentPromptOutputSchema.extend({
    sources: z.array(SourceContentSchema).describe('The sources that were used to generate the content.'),
});

export type GenerateBlogContentOutput = z.infer<typeof GenerateBlogContentFlowOutputSchema>;


/**
 * A mock function to simulate fetching and filtering RSS content.
 * In a real application, this would involve actual HTTP requests to RSS feeds
 * and parsing libraries (e.g., 'rss-parser') to extract relevant text content.
 * This implementation provides sample text for demonstration purposes.
 */
async function fetchAndFilterRSSContent(
  feedUrls: string[],
  excludedUrls: string[],
  topics: string
): Promise<Array<z.infer<typeof SourceContentSchema>>> {
  const allContent: Array<z.infer<typeof SourceContentSchema>> = [];
  const currentTimestamp = new Date().toISOString();
  for (const url of feedUrls) {
    if (!excludedUrls.includes(url)) {
      // Simulate fetching and parsing RSS content.
      // Replace this with actual RSS fetching and parsing logic in a production environment.
      const mockContent = `
        <article>
            <h1>Insights on ${topics} from ${url.split('/').slice(2, 3)[0]} - Published on ${currentTimestamp}</h1>
            <p>This article from ${url} provides fresh analysis on ${topics}. It highlights a key finding: "AI tools can significantly boost productivity by 30% in creative tasks related to ${topics}," according to recent research from a reputable university. Another point is that the ethical implications of AI-generated content on ${topics} are becoming a major concern for regulators globally. This source also mentions that "the integration of AI in workflows for ${topics} is expected to increase by 50% over the next two years."</p>
            <p>The author also speculates about the role of human creativity in an AI-dominated world, suggesting that when it comes to ${topics}, "human ingenuity will pivot towards guiding and refining AI outputs rather than foundational content generation." This represents a paradigm shift.</p>
            <p>Furthermore, an independent study from a financial institution concluded that "investments in generative AI startups focusing on ${topics} surged by 200% in the last quarter of 2023."</p>
        </article>
      `;
      // Extracting a simplified "content" from the mock HTML by removing tags and extra spaces.
      const textContent = mockContent
        .replace(/<[^>]*>?/gm, ' ') // Remove HTML tags
        .replace(/\s+/g, ' ')       // Replace multiple spaces with single space
        .trim();

      allContent.push({ url, content: textContent });
    }
  }
  return allContent;
}

/**
 * Defines the prompt for the LLM to synthesize blog content.
 * It instructs the model to adhere to GenMantra's content strategy, apply a specific tone,
 * and generate inline citations based on the provided source content.
 */
const generateBlogContentPrompt = ai.definePrompt({
  name: 'generateBlogContentPrompt',
  input: { schema: GenerateBlogContentPromptInputSchema },
  output: { schema: GenerateBlogContentPromptOutputSchema },
  prompt: `You are an expert blog writer and content strategist for GenMantra. Your mission is to write a polished, well-structured, and engaging blog post by synthesizing information from the provided sources. The final output must be ready for publication.

**Primary Topics:** {{{topics}}}

**Desired Writing Tone:** {{{tone}}}

**Content Generation Rules:**
1.  **Synthesize, Don't Summarize:** Do not simply rephrase or summarize the source articles. Weave together facts, ideas, and statistics from multiple sources to create a unique, insightful, and cohesive narrative that provides real value to the reader.
2.  **Strictly Adhere to Format:** The output must be a complete blog post, not a conversational response. Structure your output as follows:
    *   **Blog Title:** Create a compelling, SEO-friendly title for the post.
    *   **Introduction:** Write a brief introduction that grabs the reader's attention and introduces the main topics.
    *   **Body Paragraphs:** Develop the main points in several well-written paragraphs. Use headings or subheadings if it improves clarity. Ensure a logical flow from one idea to the next.
    *   **Conclusion:** End with a concise conclusion that summarizes the key takeaways.
3.  **Cite Your Sources:** For every fact, statistic, or direct quote you use, you MUST generate a corresponding entry in the 'citations' output array. The 'text' in the citation should be the exact phrase from your generated blog post, and the 'source' should be the URL of the original article it came from.
4.  **No Meta-Commentary:** Do not include any notes, explanations, or apologies about the generation process in your output. The 'blogPost' field should only contain the blog post itself.
5.  **Quality Check:** Before finalizing, review your work for grammatical errors, clarity, and consistency with the requested tone. Ensure the blog post is of a high professional standard.

**Source Material:**
Analyze the following articles to gather information for your blog post.

{{#each sources}}
---
Source URL: {{{url}}}
Content:
{{{content}}}
---
{{/each}}
`,
});

/**
 * Defines the Genkit flow for generating a blog post.
 * It first fetches and filters content from the provided RSS feeds, then uses a prompt
 * to synthesize the content according to the specified tone and GenMantra's strategy,
 * including inline citations.
 */
const generateBlogContentFlow = ai.defineFlow(
  {
    name: 'generateBlogContentFlow',
    inputSchema: GenerateBlogContentFlowInputSchema,
    outputSchema: GenerateBlogContentFlowOutputSchema,
  },
  async (input) => {
    // Fetch and filter content from the provided RSS feeds.
    const fetchedSources = await fetchAndFilterRSSContent(input.rssFeeds, input.excludedSources, input.topics);

    // Prepare the input for the content synthesis prompt.
    const promptInput = {
      topics: input.topics,
      tone: input.tone,
      sources: fetchedSources,
    };

    // Call the LLM to generate the blog post and citations.
    const { output } = await generateBlogContentPrompt(promptInput);
    
    if (!output) {
      throw new Error('Failed to generate blog content from prompt.');
    }
    
    return {
        ...output,
        sources: fetchedSources,
    };
  }
);

/**
 * Wrapper function to call the Genkit flow for generating a blog post.
 * This function is exported for use in Next.js React components.
 * @param input - An object containing RSS feed URLs, excluded source URLs, and the desired tone.
 * @returns A promise that resolves to an object containing the synthesized blog post and its citations.
 */
export async function generateBlogContent(input: GenerateBlogContentInput): Promise<GenerateBlogContentOutput> {
  return generateBlogContentFlow(input);
}
