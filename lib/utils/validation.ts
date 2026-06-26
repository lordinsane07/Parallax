import { z } from "zod";

/**
 * Zod schema for the /api/research/start request body.
 */
export const researchStartSchema = z.object({
  company: z
    .string()
    .min(1, "Company name is required")
    .max(100, "Company name must be 100 characters or less")
    .regex(
      /^[a-zA-Z0-9\s.,&'\-()]+$/,
      "Company name contains invalid characters"
    ),
});

/**
 * Zod schema for the /api/research/[slug]/chat request body.
 */
export const chatRequestSchema = z.object({
  message: z
    .string()
    .min(1, "Message is required")
    .max(2000, "Message must be 2000 characters or less"),
  history: z.array(
    z.object({
      role: z.enum(["user", "assistant"]),
      content: z.string(),
    })
  ),
});

/**
 * Zod schema for slug path parameter.
 */
export const slugSchema = z
  .string()
  .min(1)
  .regex(/^[a-z0-9\-]+$/, "Invalid slug format");

/**
 * Standard error response shape used across all API routes.
 */
export const apiErrorSchema = z.object({
  error: z.string(),
  code: z.string(),
});

export type ApiError = z.infer<typeof apiErrorSchema>;
