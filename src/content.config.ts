import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

// Each case study is one markdown file in src/content/work/.
// The front matter (between the --- lines) feeds the public teaser;
// the body is the full case study, served only behind the password.
const work = defineCollection({
  loader: glob({ pattern: "**/*.md", base: "./src/content/work" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(), // public teaser, one or two sentences
    role: z.string(),
    timeframe: z.string(),
    kind: z.enum(["Leadership", "Craft"]),
    order: z.number().default(99), // lower shows first
    draft: z.boolean().default(false), // drafts are not published
  }),
});

export const collections = { work };
