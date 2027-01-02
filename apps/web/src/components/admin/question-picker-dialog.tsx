import { QuestionTypeSchema, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { QuestionType, SubjectCategory } from "@bimbelbeta/contract/common/enums";
import {
	ArrowLeftIcon,
	CheckCircleIcon,
	EyeIcon,
	ImageIcon,
	MagnifyingGlassIcon,
	PlusIcon,
} from "@phosphor-icons/react";
import { useState } from "react";
import { ErrorState } from "@/components/shared/error-state";
import { TiptapTextPreview } from "@/components/tiptap/tiptap-renderer";
import { ActionError } from "@/components/ui/action-error";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { FilterMenu } from "@/components/ui/filter-menu";
import { SearchInput } from "@/components/ui/search-input";
import { Spinner } from "@/components/ui/spinner";
import { TableRowStack } from "@/components/ui/table-row-stack";
import { useInfiniteQuestions } from "@/hooks/use-infinite-scroll";
import { extractTextFromTiptap, hasTiptapImage } from "@/lib/content-text";
import { QUESTION_TYPE_SHORT_LABELS, SUBJECT_CATEGORY_OPTIONS } from "@/lib/schemas";
import { cn } from "@/lib/utils";
import { QuestionDetail } from "@/routes/admin/questions/-components/question-detail";

type CategoryFilter = "all" | SubjectCategory;
type TypeFilter = "all" | QuestionType;
type QuestionAttachState = { kind: "attaching" } | { kind: "added" } | { kind: "failed"; error: unknown };

const isCategoryFilter = (value: string): value is CategoryFilter =>
	value === "all" || SubjectCategorySchema.allows(value);

const isTypeFilter = (value: string): value is TypeFilter => value === "all" || QuestionTypeSchema.allows(value);

interface AdminQuestionPickerDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	attachedIds: number[];
	onAttach: (questionId: number) => Promise<void>;
	attachedLabel: (questionId: number) => string;
}

export function AdminQuestionPickerDialog({
	open,
	onOpenChange,
	title,
	description,
	attachedIds,
	onAttach,
	attachedLabel,
}: AdminQuestionPickerDialogProps) {
	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
	const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
	const [attachStatusByQuestionId, setAttachStatusByQuestionId] = useState<Record<number, QuestionAttachState>>({});
	const [previewedQuestionId, setPreviewedQuestionId] = useState<number>();

	const { questions, isPending, isLoadingError, error, refetch, isFetchingNextPage, scrollRef, handleScroll } =
		useInfiniteQuestions({
			search,
			category: categoryFilter !== "all" ? categoryFilter : undefined,
			type: typeFilter !== "all" ? typeFilter : undefined,
		});

	const handleAttach = async (questionId: number) => {
		setAttachStatusByQuestionId((currentMap) => ({ ...currentMap, [questionId]: { kind: "attaching" } }));
		try {
			await onAttach(questionId);
			setAttachStatusByQuestionId((currentMap) => ({ ...currentMap, [questionId]: { kind: "added" } }));
			setPreviewedQuestionId((currentId) => (currentId === questionId ? undefined : currentId));
		} catch (attachError) {
			setAttachStatusByQuestionId((currentMap) => ({
				...currentMap,
				[questionId]: { kind: "failed", error: attachError },
			}));
		}
	};

	const resetFilters = () => {
		setSearch("");
		setCategoryFilter("all");
		setTypeFilter("all");
	};

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) {
			resetFilters();
			setAttachStatusByQuestionId({});
		}
		onOpenChange(nextOpen);
	};

	const attachedIdSet = new Set(attachedIds);
	const isQuestionAttached = (questionId: number) =>
		attachedIdSet.has(questionId) || attachStatusByQuestionId[questionId]?.kind === "added";
	const isQuestionAttaching = (questionId: number) => attachStatusByQuestionId[questionId]?.kind === "attaching";
	const getQuestionAttachError = (questionId: number) => {
		const attachState = attachStatusByQuestionId[questionId];
		return attachState?.kind === "failed" ? attachState.error : undefined;
	};

	return (
		<Dialog
			open={open}
			onOpenChange={handleOpenChange}
			onOpenChangeComplete={(isOpen) => {
				if (!isOpen) setPreviewedQuestionId(undefined);
			}}
		>
			<DialogContent size="full" className="sm:max-w-5xl">
				<DialogHeader>
					<div className="flex min-w-0 items-center gap-1">
						{previewedQuestionId !== undefined && (
							<Button
								variant="ghost"
								size="icon-xs"
								aria-label="Kembali ke daftar soal"
								onClick={() => setPreviewedQuestionId(undefined)}
								className="-my-1.5 -ml-2 shrink-0"
							>
								<ArrowLeftIcon />
							</Button>
						)}
						<DialogTitle className="min-w-0">
							<span className="block truncate">
								{previewedQuestionId === undefined ? title : `Soal #${previewedQuestionId}`}
							</span>
						</DialogTitle>
					</div>
				</DialogHeader>

				{previewedQuestionId !== undefined && (
					<>
						<DialogBody variant="plain">
							<QuestionDetail questionId={previewedQuestionId} />
						</DialogBody>
						<DialogFooter>
							<ActionError error={getQuestionAttachError(previewedQuestionId)} />
							<Button
								size="xs"
								isPending={isQuestionAttaching(previewedQuestionId)}
								disabled={isQuestionAttached(previewedQuestionId)}
								onClick={() => handleAttach(previewedQuestionId)}
							>
								{isQuestionAttached(previewedQuestionId) ? "Sudah ditambahkan" : "Tambah soal"}
							</Button>
						</DialogFooter>
					</>
				)}
				{/* Stays laid out behind the preview, so going back keeps the search and the scroll position. */}
				<DialogBody
					inert={previewedQuestionId !== undefined}
					className={cn(
						"overflow-hidden",
						previewedQuestionId !== undefined && "invisible absolute inset-x-1.5 top-12 bottom-1.5",
					)}
				>
					{description && <DialogDescription>{description}</DialogDescription>}
					<SearchInput
						value={search}
						onChange={setSearch}
						debounceMs={300}
						placeholder="Cari soal..."
						className="shrink-0"
						onReset={search || categoryFilter !== "all" || typeFilter !== "all" ? resetFilters : undefined}
						filters={
							<FilterMenu
								fields={[
									{
										key: "category",
										label: "Kategori",
										value: categoryFilter,
										onValueChange: (value) => {
											if (isCategoryFilter(value)) setCategoryFilter(value);
										},
										options: SUBJECT_CATEGORY_OPTIONS,
									},
									{
										key: "type",
										label: "Tipe",
										value: typeFilter,
										onValueChange: (value) => {
											if (isTypeFilter(value)) setTypeFilter(value);
										},
										options: Object.entries(QUESTION_TYPE_SHORT_LABELS).map(([value, label]) => ({ value, label })),
									},
								]}
							/>
						}
					/>

					<div
						ref={scrollRef}
						onScroll={handleScroll}
						className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain"
					>
						{isPending ? (
							<div className="text-muted-foreground flex items-center justify-center py-8">
								<Spinner />
							</div>
						) : isLoadingError ? (
							<ErrorState title="Soal gagal dimuat" error={error} onRetry={refetch} />
						) : questions.length === 0 ? (
							<Empty className="min-h-40">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<MagnifyingGlassIcon />
									</EmptyMedia>
									<EmptyTitle>Tidak ada soal ditemukan</EmptyTitle>
									<EmptyDescription>Coba ubah kata kunci pencarian atau filter.</EmptyDescription>
								</EmptyHeader>
								{(search || categoryFilter !== "all" || typeFilter !== "all") && (
									<Button variant="outline" size="xs" onClick={resetFilters}>
										Hapus filter
									</Button>
								)}
							</Empty>
						) : (
							<div className="divide-y">
								{questions.map((question) => {
									const isAttached = isQuestionAttached(question.id);
									const isAttaching = isQuestionAttaching(question.id);
									const text = extractTextFromTiptap(question.content);
									const hasImage = hasTiptapImage(question.content);
									return (
										<div key={question.id}>
											<div className="flex items-center gap-1">
												<button
													type="button"
													disabled={isAttached || isAttaching}
													onClick={() => handleAttach(question.id)}
													aria-label={isAttached ? attachedLabel(question.id) : `Tambah soal #${question.id}`}
													className={cn(
														"group hover:bg-muted focus-visible:bg-muted flex min-w-0 flex-1 cursor-(--cursor-interactive) items-center gap-3 px-3 py-2.5 text-left outline-none disabled:cursor-default disabled:hover:bg-transparent",
														isAttached && "opacity-60",
													)}
												>
													<TableRowStack
														className="flex-1"
														title={
															<span className="line-clamp-2">
																<TiptapTextPreview
																	content={question.content}
																	fallback={hasImage ? "Soal ini hanya berisi gambar" : "(Konten kosong)"}
																/>
															</span>
														}
														subtitle={
															<>
																<span className="font-mono">#{question.id}</span>
																<span aria-hidden>·</span>
																<span>{QUESTION_TYPE_SHORT_LABELS[question.type]}</span>
																{text && hasImage && (
																	<>
																		<span aria-hidden>·</span>
																		<span className="inline-flex items-center gap-1">
																			<ImageIcon className="size-3.5" />
																			Bergambar
																		</span>
																	</>
																)}
																{question.tags?.slice(0, 3).map((tag) => (
																	<Badge key={tag} variant="outline">
																		{tag}
																	</Badge>
																))}
																{question.tags && question.tags.length > 3 && <span>+{question.tags.length - 3}</span>}
															</>
														}
													/>
													{isAttached ? (
														<CheckCircleIcon className="size-5 shrink-0 text-green-800" weight="fill" />
													) : isAttaching ? (
														<Spinner className="size-5 shrink-0" />
													) : (
														<PlusIcon className="text-muted-foreground group-hover:text-foreground size-5 shrink-0" />
													)}
												</button>
												<Button
													variant="ghost"
													size="icon-xs"
													aria-label={`Lihat soal #${question.id}`}
													onClick={() => setPreviewedQuestionId(question.id)}
												>
													<EyeIcon />
												</Button>
											</div>
											<ActionError error={getQuestionAttachError(question.id)} className="mx-3 mt-1.5 mb-2.5" />
										</div>
									);
								})}
								{isFetchingNextPage && (
									<div className="text-muted-foreground flex items-center justify-center gap-2 py-4 text-sm">
										<Spinner size="sm" />
										<span>Memuat lebih banyak soal...</span>
									</div>
								)}
							</div>
						)}
					</div>
				</DialogBody>
			</DialogContent>
		</Dialog>
	);
}
