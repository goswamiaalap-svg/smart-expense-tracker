import { z } from "zod";
import { MONTH_PATTERN } from "@/lib/constants";

export const budgetSchema = z.object({
  month: z
    .string()
    .trim()
    .regex(MONTH_PATTERN, "Enter a valid month (YYYY-MM)."),
  amount: z.coerce
    .number({ message: "Enter a valid budget amount." })
    .finite("Enter a valid budget amount.")
    .positive("Budget must be greater than ₹0.")
    .max(9999999999.99, "Budget amount is too large.")
    .refine(
      (val) => Math.abs(val * 100 - Math.round(val * 100)) < 1e-6,
      "Budget can have at most 2 decimal places."
    ),
});

export type BudgetInput = z.infer<typeof budgetSchema>;
