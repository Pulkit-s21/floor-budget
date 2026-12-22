import { FunctionDeclaration, Type } from "@google/genai"

export const addExpenseTool: FunctionDeclaration = {
  name: "add_expense",
  description: "Add a new expense to user's budget...",
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: {
        type: Type.NUMBER,
        description: "The amount in INR",
      },
      category: {
        type: Type.STRING,
        description: "The category for the entry",
      },
      date: {
        type: Type.STRING,
        description:
          "Optional expense date in YYYY-MM-DD format. If the user does not specify a date, omit this parameter.",
      },
    },
    required: ["amount", "category"],
  },
}

export const getExpensesTool: FunctionDeclaration = {
  name: "get_expenses",
  description:
    "Retrieve expenses with optional filters for category, date range, and amount.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      minAmount: {
        type: Type.NUMBER,
        description: "Minimum amount in INR",
      },
      maxAmount: {
        type: Type.NUMBER,
        description: "Maximum amount in INR",
      },
      category: {
        type: Type.STRING,
        description: "The category for the expense",
      },
      startDate: {
        type: Type.STRING,
        description:
          "Start of the expense date range in YYYY-MM-DD format, inclusive.",
      },
      endDate: {
        type: Type.STRING,
        description:
          "End of the expense date range in YYYY-MM-DD format, inclusive.",
      },
    },
  },
}

export const deleteExpenseTool: FunctionDeclaration = {
  name: "delete_expense",
  description: "Delete an expense based on the id",
  parameters: {
    type: Type.OBJECT,
    properties: {
      id: {
        type: Type.NUMBER,
        description: "ID of the expense entry that needs to be deleted",
      },
    },
    required: ["id"],
  },
}
