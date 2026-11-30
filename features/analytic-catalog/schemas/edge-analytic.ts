import { z } from "zod";

export const edgeAnalyticsResponseSchema = z.object({
  analytics: z.array(
    z.object({
      id: z.string(),
      label: z.string(),
      group: z.object({
        slug: z.string(),
        title: z.string().nullable(),
        description: z.string(),
      }),
      severity: z.enum(["info", "alert"]).catch("info"),
      recognizer: z.string().nullable(),
      has_stats: z.boolean(),
    }),
  ),
});
