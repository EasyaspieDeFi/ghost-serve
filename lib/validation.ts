import { z } from "zod";

export const createServiceSchema = z
  .object({
    attorneyEmail: z.string().email(),
    caseName: z.string().min(2).max(160),
    recipientName: z.string().min(2).max(120),
    recipientEmail: z.string().email().optional(),
    recipientPhone: z.string().min(7).max(25).optional(),
    channels: z.array(z.enum(["email", "sms"])).min(1),
    subpoenaText: z.string().max(15000).optional(),
    subpoenaFileName: z.string().max(255).optional(),
    trackingEnabled: z.boolean(),
    ironcladReport: z.boolean(),
    subjectLine: z.string().max(200).optional()
  })
  .superRefine((data, ctx) => {
    if (data.channels.includes("email") && !data.recipientEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Recipient email is required when email channel is enabled.",
        path: ["recipientEmail"]
      });
    }

    if (data.channels.includes("sms") && !data.recipientPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Recipient phone is required when SMS channel is enabled.",
        path: ["recipientPhone"]
      });
    }
  });

export type CreateServicePayload = z.infer<typeof createServiceSchema>;
