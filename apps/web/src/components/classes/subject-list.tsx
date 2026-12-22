import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import type { SubjectListItem } from "./classes-types";
import { SubjectCard } from "./subject-card";

export function SubjectList({ items, category }: { items: SubjectListItem[]; category?: SubjectCategory }) {
	return (
		<div className="space-y-3.5">
			{items.map((item) => (
				<SubjectCard key={item.id} subject={item} category={category} />
			))}
		</div>
	);
}
