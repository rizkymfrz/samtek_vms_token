import type { z } from "zod";
import type {
  emailSettingsSchema,
  updateEmailSettingsInputSchema,
} from "./schemas/email-settings";

export type EmailSettings = z.output<typeof emailSettingsSchema>;

export type UpdateEmailSettingsInput = z.input<
  typeof updateEmailSettingsInputSchema
>;
