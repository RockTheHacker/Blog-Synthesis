import { config } from 'dotenv';
config();

import '@/ai/flows/filter-content-sources.ts';
import '@/ai/flows/adapt-content-tone.ts';
import '@/ai/flows/add-inline-citations.ts';
import '@/ai/flows/generate-blog-content.ts';