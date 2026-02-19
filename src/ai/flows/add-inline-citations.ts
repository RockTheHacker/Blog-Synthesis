'use server';
/**
 * @fileOverview A Genkit flow that appends inline citations to a blog post,
 * linking facts or unique points to their original sources in a Perplexity-style format.
 *
 * - addInlineCitations - A function that handles the citation generation process.
 * - AddInlineCitationsInput - The input type for the addInlineCitations function.
 * - AddInlineCitationsOutput - The return type for the addInlineCitations function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// Input Schema
const SourceSchema = z.object({
  url: z.string().url().describe('The URL of the original source.'),
  content: z.string().describe('The text content from the original source.'),
});

const AddInlineCitationsInputSchema = z.object({
  blogPostContent: z.string().describe('The synthesized blog post content.'),
  sources: z.array(SourceSchema).describe('An array of original content sources.'),
});
export type AddInlineCitationsInput = z.infer<typeof AddInlineCitationsInputSchema>;

// Output Schema
const AddInlineCitationsOutputSchema = z.object({
  contentWithCitations: z.string().describe('The blog post content with inline citations and a list of sources appended.'),
});
export type AddInlineCitationsOutput = z.infer<typeof AddInlineCitationsOutputSchema>;

// Wrapper function
export async function addInlineCitations(input: AddInlineCitationsInput): Promise<AddInlineCitationsOutput> {
  return addInlineCitationsFlow(input);
}

// Prompt definition
const addInlineCitationsPrompt = ai.definePrompt({
  name: 'addInlineCitationsPrompt',
  input: { schema: AddInlineCitationsInputSchema },
  output: { schema: AddInlineCitationsOutputSchema },
  prompt: `You are an expert content editor. Your task is to review the provided blog post content and add inline citations to every fact or unique point, linking them to the original sources.

Follow these rules:
1.  Read the "Blog Post Content" carefully.
2.  For each factual statement or unique piece of information, identify the most relevant supporting text from the "Sources".
3.  Insert an inline citation marker, e.g., '[1]', '[2]', immediately after the fact. Assign numbers sequentially based on the order of their first appearance in the blog post.
4.  At the very end of the generated output, after the entire blog post, create a numbered list of all unique sources cited. Each entry in this list should be formatted as '[CITATION_NUMBER] SOURCE_URL'.
5.  Do not add citations to common knowledge or introductory/concluding remarks that are not specific facts.
6.  Ensure every cited fact is supported by one of the provided sources.
7.  If a fact appears multiple times and is supported by the same source, use the same citation number. If it's supported by a new source, use a new citation number.
8.  The output should be solely the blog post content with inline citations and the appended source list. Do not include any conversational text or explanations.

Blog Post Content:
{{{blogPostContent}}}

Sources:
{{#each sources}}
---
Source {{math @index '+' 1}} (URL: {{{url}}}):
{{{content}}}
---
{{/each}}`,
});

// Flow definition
const addInlineCitationsFlow = ai.defineFlow(
  {
    name: 'addInlineCitationsFlow',
    inputSchema: AddInlineCitationsInputSchema,
    outputSchema: AddInlineCitationsOutputSchema,
  },
  async (input) => {
    const { output } = await addInlineCitationsPrompt(input);
    return output!;
  }
);
