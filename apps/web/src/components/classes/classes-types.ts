import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import type { BodyOutputs } from "@/lib/orpc";

export type SubjectListItem = BodyOutputs["subject"]["list"]["items"][number];

export type ContentListItem = NonNullable<BodyOutputs["subject"]["listContent"]>["items"][number];

export type ContentActionItem = Pick<ContentListItem, "hasVideo" | "hasNote" | "hasPracticeQuestions"> &
	Partial<Pick<ContentListItem, "videoCompleted" | "noteCompleted" | "practiceQuestionsCompleted">>;

export type LastContentViewedItem = ContentActionItem & Pick<ContentListItem, "id" | "title">;

export type SubjectFilter = "all" | SubjectCategory;
