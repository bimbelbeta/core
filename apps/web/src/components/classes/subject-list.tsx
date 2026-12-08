import { PlusIcon } from "@phosphor-icons/react";
import { Reorder } from "motion/react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Typography } from "@/components/ui/typography";
import { useIsAdmin } from "@/hooks/use-is-admin";
import type { SubjectListItem } from "./classes-types";
import { SubjectCard } from "./subject-card";
import { useDebouncedReorder } from "./use-debounced-reorder";

export function SubjectList({
	items,
	isLoading,
	error,
	onCreate,
	onReorder,
	searchQuery,
}: {
	items?: SubjectListItem[];
	isLoading?: boolean;
	error?: string;
	onCreate?: () => void;
	onReorder?: (newItems: SubjectListItem[]) => void;
	searchQuery?: string;
}) {
	const isAdmin = useIsAdmin();
	const { localItems, handleReorder } = useDebouncedReorder(items, onReorder);
	const canReorder = Boolean(isAdmin && onReorder);

	return (
		<div>
			<SubjectListHeader
				isLoading={isLoading}
				error={error}
				isAdmin={isAdmin}
				onCreate={onCreate}
				searchQuery={searchQuery}
				itemCount={items?.length ?? 0}
			/>

			{localItems && localItems.length > 0 ? (
				<SubjectListItems items={localItems} canReorder={canReorder} onReorder={handleReorder} />
			) : (
				!isLoading &&
				!error && (
					<EmptyState
						title="Tidak ada subject yang ditemukan"
						desc="Coba cari dengan kata kunci lain atau hubungi admin."
					/>
				)
			)}
		</div>
	);
}

function SubjectListHeader({
	isLoading,
	error,
	isAdmin,
	onCreate,
	searchQuery,
	itemCount,
}: {
	isLoading?: boolean;
	error?: string;
	isAdmin: boolean;
	onCreate?: () => void;
	searchQuery?: string;
	itemCount: number;
}) {
	return (
		<>
			<div className="flex items-center justify-between">
				{isLoading && !error && <Typography variant="caption">Memuat...</Typography>}
				{isAdmin && onCreate && (
					<Button type="button" variant="destructive" size="sm" onClick={onCreate} className="mb-4">
						<PlusIcon size={16} className="mr-2" weight="bold" />
						Tambah Subject
					</Button>
				)}
			</div>

			{error && (
				<Typography variant="body" tone="destructive">
					{error}
				</Typography>
			)}

			{searchQuery && itemCount > 0 && (
				<Typography variant="body" tone="muted" className="mb-4">
					{itemCount} hasil untuk "{searchQuery}"
				</Typography>
			)}
		</>
	);
}

function SubjectListItems({
	items,
	canReorder,
	onReorder,
}: {
	items: SubjectListItem[];
	canReorder: boolean;
	onReorder: (newItems: SubjectListItem[]) => void;
}) {
	if (canReorder) {
		return (
			<Reorder.Group as="div" axis="y" values={items} onReorder={onReorder} className="space-y-2">
				{items.map((item) => (
					<SubjectCard key={item.id} subject={item} />
				))}
			</Reorder.Group>
		);
	}

	return (
		<div className="space-y-2">
			{items.map((item) => (
				<SubjectCard key={item.id} subject={item} />
			))}
		</div>
	);
}
