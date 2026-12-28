import { CaretRightIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { TiptapTextPreview } from "@/components/tiptap/tiptap-renderer";
import { Button } from "@/components/ui/button";
import { tableRowLinkClass } from "@/components/ui/table-row-link-class";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { Typography } from "@/components/ui/typography";
import { formatDateMedium } from "@/lib/format-date";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";

const TYPE_LABELS: Record<string, string> = {
	multiple_choice: "Pilihan ganda",
	multiple_choice_complex: "PG kompleks",
	essay: "Esai",
};

export function RecentQuestions() {
	const { data, isLoading, isLoadingError, error, refetch } = useQuery(
		orpc.admin.tryout.questions.list.queryOptions({ input: { limit: 6 } }),
	);
	const questions = data?.items ?? [];

	return (
		<section>
			<header className="flex min-h-8 flex-wrap items-center justify-between gap-3 pb-3">
				<Typography variant="subtitle4" as="h2">
					Soal terbaru
				</Typography>
				<Button variant="ghost-muted" size="xs" render={<Link to="/admin/questions" />}>
					Lihat semua soal
					<CaretRightIcon className="size-3" />
				</Button>
			</header>

			<AdminTableRoot>
				<AdminTable>
					<AdminTableHeader>
						<AdminTableHead>Soal</AdminTableHead>
						<AdminTableHead className="hidden w-10 sm:table-cell">
							<span className="sr-only">Buka</span>
						</AdminTableHead>
					</AdminTableHeader>
					<AdminTableBody
						loadingRows={6}
						isLoading={isLoading}
						isError={isLoadingError}
						error={error}
						onRetry={refetch}
						isEmpty={!isLoading && questions.length === 0}
						emptyMessage="Belum ada soal"
						emptyAction={
							<Button size="xs" render={<Link to="/admin/questions/create" />}>
								Tambah soal
							</Button>
						}
						columns={2}
					>
						{questions.map((question) => (
							<AdminTableRow key={question.id}>
								<AdminTableCell className="w-full max-w-0">
									<TableRowStack
										title={
											<Link
												to="/admin/questions/$questionId"
												params={{ questionId: question.id.toString() }}
												className={cn(tableRowLinkClass, "line-clamp-2")}
											>
												<TiptapTextPreview content={question.content} fallback="(Konten kosong)" />
											</Link>
										}
										subtitle={
											<>
												<span className="font-mono tabular-nums">#{question.id}</span>
												<span aria-hidden>·</span>
												{TYPE_LABELS[question.type] ?? question.type}
												{question.createdAt && (
													<>
														<span aria-hidden>·</span>
														<span className="tabular-nums">{formatDateMedium(new Date(question.createdAt))}</span>
													</>
												)}
											</>
										}
									/>
								</AdminTableCell>
								<AdminTableCell variant="muted" className="hidden sm:table-cell">
									<CaretRightIcon className="size-3.5" />
								</AdminTableCell>
							</AdminTableRow>
						))}
					</AdminTableBody>
				</AdminTable>
			</AdminTableRoot>
		</section>
	);
}
