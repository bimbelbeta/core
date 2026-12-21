import { EmptyState } from "@/components/shared/empty-state";
import { Typography } from "@/components/ui/typography";
import type { SubjectListItem } from "./classes-types";
import { SubjectCard } from "./subject-card";

export function SubjectList({
	items,
	isLoading,
	error,
	searchQuery,
}: {
	items?: SubjectListItem[];
	isLoading?: boolean;
	error?: string;
	searchQuery?: string;
}) {
	return (
		<div>
			{isLoading && !error && <Typography variant="caption">Memuat...</Typography>}

			{error && (
				<Typography variant="body" tone="destructive">
					{error}
				</Typography>
			)}

			{searchQuery && (items?.length ?? 0) > 0 && (
				<Typography variant="body" tone="muted" className="mb-4">
					{items?.length} hasil untuk "{searchQuery}"
				</Typography>
			)}

			{items && items.length > 0 ? (
				<div className="space-y-3.5">
					{items.map((item) => (
						<SubjectCard key={item.id} subject={item} />
					))}
				</div>
			) : (
				!isLoading &&
				!error && (
					<EmptyState
						title={searchQuery ? `Tidak ada kelas untuk "${searchQuery}"` : "Belum ada kelas"}
						desc={
							searchQuery
								? "Coba kata kunci lain atau hapus pencarian."
								: "Kelas belajar yang tersedia akan muncul di sini."
						}
					/>
				)
			)}
		</div>
	);
}
