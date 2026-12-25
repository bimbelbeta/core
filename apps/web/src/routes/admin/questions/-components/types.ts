export const CHOICE_CODES = ["A", "B", "C", "D", "E", "F", "G"] as const;

import type { BodyOutputs } from "@/lib/orpc";

type ApiChoice = BodyOutputs["admin"]["tryout"]["questions"]["find"]["choices"][number];

export type Choice = Pick<ApiChoice, "id" | "code" | "content" | "isCorrect">;
