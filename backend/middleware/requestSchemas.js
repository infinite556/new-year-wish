import { z } from "zod";

export const createTreeSchema = z
  .object({
    treeId: z.string().trim().min(1).max(64).optional(),
    title: z.string().trim().min(2).max(50).optional(),
    displayName: z.string().trim().min(2).max(50).optional(),
    slug: z
      .string()
      .trim()
      .min(1)
      .max(60)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .optional(),
    greetingMessage: z.string().max(300).optional(),
    theme: z.record(z.string(), z.unknown()).optional(),
  })
  .refine((value) => value.title || value.displayName, {
    message: "A tree title is required.",
  });

export const wishSchema = z
  .object({
    content: z.string().trim().min(1).max(500),
    senderType: z.enum(["anonymous", "named"]),
    senderName: z.string().trim().max(50).optional(),
  })
  .superRefine((wish, context) => {
    if (wish.senderType === "named" && !wish.senderName) {
      context.addIssue({
        code: "custom",
        path: ["senderName"],
        message: "A sender name is required for named messages.",
      });
    }
  });
