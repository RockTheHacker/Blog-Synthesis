'use server';
/**
 * @fileOverview This file implements a Genkit flow for adapting the writing style of content to a specified tone.
 *
 * - adaptContentTone - A function that adapts content to a chosen tone.
 * - AdaptContentToneInput - The input type for the adaptContentTone function.
 * - AdaptContentToneOutput - The return type for the adaptContentTone function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AdaptContentToneInputSchema = z.object({
  content: z.string().describe('The original content to be adapted.'),
  tone: z
    .enum(['Professional', 'Witty', 'Minimalist', 'Technical'])
    .describe('The desired writing tone for the content.'),
});
export type AdaptContentToneInput = z.infer<typeof AdaptContentToneInputSchema>;

const AdaptContentToneOutputSchema = z.object({
  adaptedContent: z.string().describe('The content rewritten in the specified tone.'),
});
export type AdaptContentToneOutput = z.infer<typeof AdaptContentToneOutputSchema>;

export async function adaptContentTone(input: AdaptContentToneInput): Promise<AdaptContentToneOutput> {
  return adaptContentToneFlow(input);
}

const adaptTonePrompt = ai.definePrompt({
  name: 'adaptTonePrompt',
  input: {schema: AdaptContentToneInputSchema},
  output: {schema: AdaptContentToneOutputSchema},
  prompt: `You are an expert content strategist and writer. Your task is to rewrite the provided content to match a specific writing style.

**Tone to Adapt To:** {{{tone}}}

**Instructions:**
Rewrite the following content in a way that perfectly embodies the "{{{tone}}}" writing style.
Consider vocabulary, sentence structure, formality, and overall feel to align with the chosen tone.

Original Content:
{{{content}}}`,
});

const adaptContentToneFlow = ai.defineFlow(
  {
    name: 'adaptContentToneFlow',
    inputSchema: AdaptContentToneInputSchema,
    outputSchema: AdaptContentToneOutputSchema,
  },
  async input => {
    const {output} = await adaptTonePrompt(input);
    return output!;
  }
);
