import { z } from 'zod';
import { AnalyzeInput, ReportSchema } from '../../server/schema.js';

const count = z.number().int().nonnegative();
const marketSample = z.object({
  source: z.string(), fetchedAt: z.iso.datetime(), role: z.string(),
  scope: z.enum(['global', 'location']), sampleSize: count, localMatches: count,
  lowSample: z.boolean(), degraded: z.boolean().optional(),
  detailsFailed: count.optional(), truncated: count.optional(),
  boards: z.object({ queried: count, ok: count }),
  companies: z.array(z.string()),
  skills: z.array(z.object({ skill: z.string(), count, share: count, employerCount: count.optional(),
    example: z.object({ company: z.string(), url: z.url({ protocol: /^https$/ }) }).optional() })),
  postings: z.array(z.object({ title: z.string(), company: z.string(), url: z.url({ protocol: /^https$/ }) })),
});

const savedPlan = z.object({
  submitted: AnalyzeInput, data: ReportSchema, tab: count.catch(0),
  disclaimer: z.string().catch(''), market: marketSample.nullable().catch(null),
});

// Loaded only when the user opens a saved plan.
export function readPlan(raw) {
  const plan = savedPlan.parse(JSON.parse(raw));
  if (plan.tab >= plan.data.careerPaths.length) plan.tab = 0;
  return plan;
}
