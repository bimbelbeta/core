// Plain values with no drizzle import, so the web app can use them without bundling the database schema.
export const USER_ROLES = ["user", "admin", "superadmin"] as const;
export const SUBJECT_CATEGORIES = ["sd", "smp", "sma", "utbk"] as const;
export const STUDY_PROGRAM_CATEGORIES = ["SAINTEK", "SOSHUM"] as const;
export const TRYOUT_CATEGORIES = ["sd", "smp", "sma", "utbk"] as const;
export const TRYOUT_LEVELS = ["utbk", "tka"] as const;
export const TRYOUT_STATUSES = ["draft", "published", "archived"] as const;
export const TRYOUT_ATTEMPT_STATUSES = ["not_started", "ongoing", "finished"] as const;
export const QUESTION_ORDERS = ["random", "sequential"] as const;
export const QUESTION_TYPES = ["multiple_choice", "multiple_choice_complex", "essay"] as const;
export const PRODUCT_TYPES = ["subscription", "product"] as const;
export const PRODUCT_VARIANTS = ["fixed_date", "monthly", "credits"] as const;
