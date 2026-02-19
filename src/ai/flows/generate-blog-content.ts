
'use server';
/**
 * @fileOverview This file implements a Genkit flow for generating a unique blog post
 * by synthesizing content from multiple RSS/Blog feeds and applying a specific tone.
 * It also handles filtering out content from explicitly excluded sources.
 *
 * - generateBlogContent - The main function to trigger the blog content generation process.
 * - GenerateBlogContentInput - The input type for the generateBlogContent function, including feed URLs, excluded sources, and desired tone.
 * - GenerateBlogContentOutput - The return type for the generateBlogContent function, containing the synthesized blog post and the sources used.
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
 * It defines the synthesized blog post.
 */
const GenerateBlogContentPromptOutputSchema = z.object({
  blogPost: z.string().describe('The synthesized blog post content.'),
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
  
  let sourcesToFetch = feedUrls;
  if (sourcesToFetch.length === 0) {
    // If no specific feeds are requested, use a default list of diverse, high-quality sources.
    // This simulates finding authentic sources on the given topic.
    sourcesToFetch = [
        'https://www.theverge.com/rss/index.xml',
        'https://www.wired.com/feed/rss',
        'https://techcrunch.com/feed/',
        'http://feeds.arstechnica.com/arstechnica/index/',
        'https://www.technologyreview.com/feed/',
        'https://www.bbc.co.uk/news/technology/rss.xml',
        'https://hbr.org/rss/best',
        'https://www.forbes.com/innovation/feed/',
    ];
  }

  // Shuffle and pick a subset of sources to make it more dynamic
  const shuffledSources = sourcesToFetch.sort(() => 0.5 - Math.random());
  const selectedSources = shuffledSources.slice(0, Math.min(shuffledSources.length, 5)); // Use up to 5 sources

  const allContent: Array<z.infer<typeof SourceContentSchema>> = [];
  const currentTimestamp = new Date().toLocaleDateString();

  const articleTemplates = [
    (topic: string, sourceName: string) => `
      A new study from ${sourceName} published on ${currentTimestamp} reveals a surprising trend in the field of ${topic}. Researchers found that adoption of new technologies in this area has accelerated by 50% in the last year alone. The report highlights that a key driver is the accessibility of open-source tools. Experts believe this will democratize innovation and lead to breakthroughs.
    `,
    (topic: string, sourceName: string) => `
      On ${currentTimestamp}, ${sourceName} reported on the economic impact of ${topic}. The analysis shows that companies investing in this sector are seeing an average ROI of 15% higher than their competitors. The article quotes a leading analyst: "We're at an inflection point. The strategies being developed around ${topic} today will define market leaders for the next decade."
    `,
    (topic: string, sourceName: string) => `
      An investigative piece from ${sourceName} on ${currentTimestamp} explores the societal implications of advancements in ${topic}. It raises important questions about ethics and regulation. The piece features interviews with policymakers who are scrambling to keep up with the pace of change. A central theme is the balance between progress and public safety in the context of ${topic}.
    `,
    (topic: string, sourceName: string) => `
      This ${sourceName} article from ${currentTimestamp} provides a deep-dive into the technical challenges facing ${topic}. It details how engineers are tackling issues of scalability and efficiency. One major breakthrough discussed is a new algorithm that reduces processing time by a factor of ten, which could be a game-changer for applications related to ${topic}.
    `,
    (topic: string, sourceName: string) => `
      From ${sourceName} on ${currentTimestamp}: A look at consumer behavior shows a growing demand for products and services related to ${topic}. Market data indicates a 200% increase in search queries for solutions in this space over the past six months. The report suggests that user experience is the primary differentiator for successful companies focusing on ${topic}.
    `,
  ];

  let templateIndex = 0;
  for (const url of selectedSources) {
    if (!excludedUrls.includes(url)) {
      const sourceName = url.split('/').slice(2, 3)[0].replace('www.','').split('.')[0];
      const template = articleTemplates[templateIndex % articleTemplates.length];
      const textContent = template(topics, sourceName)
        .replace(/\s+/g, ' ')
        .trim();

      allContent.push({ url, content: textContent });
      templateIndex++;
    }
  }
  return allContent;
}

/**
 * Defines the prompt for the LLM to synthesize blog content.
 * It instructs the model to adhere to GenMantra's content strategy and apply a specific tone.
 */
const generateBlogContentPrompt = ai.definePrompt({
  name: 'generateBlogContentPrompt',
  input: { schema: GenerateBlogContentPromptInputSchema },
  output: { schema: GenerateBlogContentPromptOutputSchema },
  prompt: `You are an expert blog writer and content strategist for GenMantra. Your mission is to write a polished, well-structured, and engaging blog post by synthesizing information from the provided sources. The final output must be ready for publication.

**Primary Topics:** {{{topics}}}

**Desired Writing Tone:** {{{tone}}}

**Content Generation Rules:**
1.  **Synthesize, Don't Summarize:** Do not simply rephrase or summarize the source articles. Weave together facts, ideas, and statistics from multiple sources to create a unique, insightful, and cohesive narrative that provides real value to the reader. Your main goal is to generate a high-quality blog post from the provided information.
2.  **Strictly Adhere to Format:** The output must be a complete blog post, not a conversational response. Structure your output as follows:
    *   **Blog Title:** Create a compelling, SEO-friendly title for the post.
    *   **Introduction:** Write a brief introduction that grabs the reader's attention and introduces the main topics.
    *   **Body Paragraphs:** Develop the main points in several well-written paragraphs. Use headings or subheadings if it improves clarity. Ensure a logical flow from one idea to the next.
    *   **Conclusion:** End with a concise conclusion that summarizes the key takeaways.
3.  **Avoid Keyword Stuffing:** While the blog post should be about the **Primary Topics**, avoid unnaturally repeating the topic phrases. The content should feel organic and written for a human reader.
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
 * to synthesize the content according to the specified tone and GenMantra's strategy.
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

    // Call the LLM to generate the blog post.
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
 * @returns A promise that resolves to an object containing the synthesized blog post and the sources used.
 */
export async function generateBlogContent(input: GenerateBlogContentInput): Promise<GenerateBlogContentOutput> {
  return generateBlogContentFlow(input);
}

    