import type { ProductVariant, QuestionType, SubjectCategory, TryoutStatus } from "@bimbelbeta/contract/common/enums";
import { ArchiveIcon, CalendarIcon, ClockIcon, CreditCardIcon, EyeIcon, FileIcon } from "@phosphor-icons/react";

export const SUBJECT_CATEGORY_LABELS: Record<SubjectCategory, string> = {
	sd: "SD",
	smp: "SMP",
	sma: "SMA",
	utbk: "UTBK",
};

export const TRYOUT_STATUS_BADGE = {
	draft: {
		label: "Draf",
		variant: "outline",
		icon: FileIcon,
		iconClassName: "text-muted-foreground",
	},
	published: {
		label: "Terbit",
		variant: "success",
		icon: EyeIcon,
		iconClassName: "text-green-600",
	},
	archived: {
		label: "Arsip",
		variant: "danger",
		icon: ArchiveIcon,
		iconClassName: "text-red-600",
	},
} as const satisfies Record<
	TryoutStatus,
	{
		label: string;
		variant: "outline" | "success" | "danger";
		icon: React.ComponentType<{ className?: string }>;
		iconClassName: string;
	}
>;

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
	multiple_choice: "Pilihan Ganda",
	multiple_choice_complex: "Pilihan Ganda Kompleks",
	essay: "Esai",
};

export const QUESTION_TYPE_SHORT_LABELS: Record<QuestionType, string> = {
	multiple_choice: "Pilihan ganda",
	multiple_choice_complex: "PG kompleks",
	essay: "Esai",
};

export const isSubscriptionVariant = (variant: ProductVariant) => variant !== "credits";

export const variantConfig = {
	fixed_date: {
		label: "Tanggal tetap",
		icon: CalendarIcon,
	},
	monthly: {
		label: "Bulanan",
		icon: ClockIcon,
	},
	credits: {
		label: "Kredit",
		icon: CreditCardIcon,
	},
} as const;

export const QUESTION_TYPE_BADGE = {
	multiple_choice: "default",
	multiple_choice_complex: "secondary",
	essay: "outline",
} as const satisfies Record<QuestionType, "default" | "secondary" | "outline" | "destructive">;
