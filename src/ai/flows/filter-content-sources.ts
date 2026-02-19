'use server';
/**
 * @fileOverview A Genkit flow for filtering content items based on a list of excluded source IDs.
 *
 * - filterContentSources - A function that handles the content source filtering process.
 * - FilterContentSourcesInput - The input type for the filterContentSources function.
 * - FilterContentSourcesOutput - The return type for the filterContentSources function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const ContentItemSchema = z.object({
  id: z.string().describe('Unique identifier for the content item.'),
  sourceId: z
    .string()
    .describe('Identifier of the source from which this content item originated.'),
  content: z.string().describe('The textual content of the item.'),
  url: z.string().url().describe('The URL of the original content.'),
});

const FilterContentSourcesInputSchema = z.object({
  allContent: z
    .array(ContentItemSchema)
    .describe('An array of all content items to be filtered.'),
  excludedSourceIds: z
    .array(z.string())
    .describe('An array of source identifiers to be excluded from the content.'),
});
export type FilterContentSourcesInput = z.infer<
  typeof FilterContentSourcesInputSchema
>;

const FilterContentSourcesOutputSchema = z.object({
  filteredContent: z
    .array(ContentItemSchema)
    .describe('The array of content items after filtering out excluded sources.'),
});
export type FilterContentSourcesOutput = z.infer<
  typeof FilterContentSourcesOutputSchema
>;

export async function filterContentSources(
  input: FilterContentSourcesInput
): Promise<FilterContentSourcesOutput> {
  return filterContentSourcesFlow(input);
}

const filterContentSourcesFlow = ai.defineFlow(
  {
    name: 'filterContentSourcesFlow',
    inputSchema: FilterContentSourcesInputSchema,
    outputSchema: FilterContentSourcesOutputSchema,
  },
  async input => {
    const {allContent, excludedSourceIds} = input;

    const filteredContent = allContent.filter(
      item => !excludedSourceIds.includes(item.sourceId)
    );

    return {filteredContent};
  }
);
