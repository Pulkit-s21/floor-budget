import { z } from "zod"
import { MAX_CATEGORY_LENGTH } from "../../../lib/budget"

export const addExpenseSchema = z.object({
  amount: z.number().min(1, "Amount should be positive"),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(
      MAX_CATEGORY_LENGTH,
      `Category cannot exceed ${MAX_CATEGORY_LENGTH} characters`,
    ),

  date: z.iso.date().optional(),
})

export const getExpensesSchema = z
  .object({
    minAmount: z.number().nonnegative().optional(),
    maxAmount: z.number().nonnegative().optional(),
    category: z
      .string()
      .trim()
      .min(1, "Category is required")
      .max(
        MAX_CATEGORY_LENGTH,
        `Category cannot exceed ${MAX_CATEGORY_LENGTH} characters`,
      )
      .optional(),
    startDate: z.iso.date().optional(),
    endDate: z.iso.date().optional(),
  })
  .refine(
    (data) => (
      data.minAmount === undefined ||
        data.maxAmount === undefined ||
        data.minAmount <= data.maxAmount,
      {
        message: "Minimum Amount cannot exceed Maximum Amount",
      }
    ),
  )
  .refine(
    (data) =>
      data.startDate === undefined ||
      data.endDate === undefined ||
      data.startDate <= data.endDate,
    {
      message: "StartDate cannot be after the EndDate",
    },
  )

export const deleteExpenseSchema = z.object({
  id: z.number().int().positive(),
})
