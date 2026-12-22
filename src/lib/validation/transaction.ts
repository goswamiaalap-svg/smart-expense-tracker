import { z } from "zod";
import {
  DATE_PATTERN,
  TRANSACTION_TYPES,
  type TransactionType,
} from "@/lib/constants";

export const transactionSchema = z.object({
  type: z.enum(TRANSACTION_TYPES, {
    message: "Select income or expense.",
  }),
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(120, "Title must be 120 characters or fewer."),
  amount: z.coerce
    .number({ message: "Enter a valid amount." })
    .finite("Enter a valid amount.")
    .positive("Amount must be greater than ₹0.")
    .max(9999999999.99, "Amount is too large.")
    .refine(
      (val) => Math.abs(val * 100 - Math.round(val * 100)) < 1e-6,
      "Amount can have at most 2 decimal places."
    ),
  category: z
    .string()
    .trim()
    .min(1, "Category is required.")
    .max(60, "Category must be 60 characters or fewer."),
  date: z
    .string()
    .trim()
    .regex(DATE_PATTERN, "Enter a valid date (YYYY-MM-DD)."),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer.")
    .optional()
    .default(""),
});

export type TransactionInput = z.infer<typeof transactionSchema>;

export interface TransactionRow {
  id: string;
  user_id: string;
  type: TransactionType;
  title: string;
  amount: number;
  category: string;
  date: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export const transactionIdSchema = z.string().uuid("Invalid transaction ID.");
