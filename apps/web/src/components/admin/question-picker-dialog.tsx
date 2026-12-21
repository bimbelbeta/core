import { QuestionTypeSchema, SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { QuestionType, SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { CheckCircleIcon, MagnifyingGlassIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Badge } from "@/components/ui/badge";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Item } from "@/components/ui/item";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { useInfiniteQuestions } from "@/hooks/use-infinite-scroll";
import { QUESTION_TYPE_BADGE, QUESTION_TYPE_LABELS, SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";

type CategoryFilter = "all" | SubjectCategory;
type TypeFilter = "all" | QuestionType;

const isCategoryFilter = (value: string): value is CategoryFilter =>
	value === "all" || SubjectCategorySchema.allows(value);

const isTypeFilter = (value: string): value is TypeFilter => value === "all" || QuestionTypeSchema.allows(value);

interface AdminQuestionPickerDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	attachedIds: number[];
	excludeIds?: number[];
	isAttaching: boolean;
	onAttach: (questionId: number) => Promise<void>;
	attachedLabel: (questionId: number) => string;
}

export function AdminQuestionPickerDialog({
	open,
	onOpenChange,
	title,
	description,
	attachedIds,
	excludeIds,
	isAttaching,
	onAttach,
	attachedLabel,
}: AdminQuestionPickerDialogProps) {
	const [search, setSearch] = useState("");
	const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("all");
	const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
	const [addedIds, setAddedIds] = useState<number[]>([]);

	const { questions, isPending, isFetchingNextPage, scrollRef, handleScroll } = useInfiniteQuestions({
		search,
		category: categoryFilter !== "all" ? categoryFilter : undefined,
		type: typeFilter !== "all" ? typeFilter : undefined,
		excludeIds,
	});

	const handleAttach = async (questionId: number) => {
		if (isAttaching) return;
		try {
			await onAttach(questionId);
			setAddedIds((prev) => [...prev, questionId]);
		} catch {
			// The attach mutation's onError already shows the failure.
		}
	};

	const handleOpenChange = (nextOpen: boolean) => {
		if (!nextOpen) {
			setSearch("");
			setCategoryFilter("all");
			setTypeFilter("all");
			setAddedIds([]);
		}
		onOpenChange(nextOpen);
	};

	const attachedIdSet = new Set([...attachedIds, ...addedIds]);

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent size="full" aria-describedby={description ? undefined : undefined}>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
				</DialogHeader>

				<DialogBody className="overflow-hidden">
					{description && <DialogDescription>{description}</DialogDescription>}
					<div className="flex flex-wrap items-center gap-3">
						<div className="flex-1">
							<InputGroup className="w-full">
								<InputGroupAddon>
									<MagnifyingGlassIcon />
								</InputGroupAddon>
								<InputGroupInput
									value={search}
									onChange={(event) => setSearch(event.target.value)}
									placeholder="Cari soal..."
								/>
							</InputGroup>
						</div>
						<Select
							value={categoryFilter}
							onValueChange={(value) => {
								if (isCategoryFilter(value)) setCategoryFilter(value);
							}}
						>
							<SelectTrigger className="w-28">
								<SelectValue placeholder="Kategori" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">Semua</SelectItem>
								{Object.entries(SUBJECT_CATEGORY_LABELS).map(([value, label]) => (
									<SelectItem key={value} value={value}>
										{label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select
							value={typeFilter}
							onValueChange={(value) => {
								if (isTypeFilter(value)) setTypeFilter(value);
							}}
						>
							<SelectTrigger className="w-36">
								<SelectValue placeholder="Tipe" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">Semua tipe</SelectItem>
								{Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
									<SelectItem key={value} value={value}>
										{label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto">
						{isPending ? (
							<div className="text-muted-foreground flex items-center justify-center py-8">
								<Spinner />
							</div>
						) : questions.length === 0 ? (
							<Empty className="min-h-40">
								<EmptyHeader>
									<EmptyMedia variant="icon">
										<MagnifyingGlassIcon />
									</EmptyMedia>
									<EmptyTitle>Tidak ada soal ditemukan</EmptyTitle>
									<EmptyDescription>
										{excludeIds && excludeIds.length > 0
											? `${excludeIds.length} soal sudah ditambahkan. Coba kata kunci atau filter lain.`
											: "Coba ubah kata kunci pencarian atau filter."}
									</EmptyDescription>
								</EmptyHeader>
							</Empty>
						) : (
							<div className="space-y-2">
								{questions.map((question) => {
									const isAttached = attachedIdSet.has(question.id);
									return (
										<Item
											key={question.id}
											variant="outline"
											size="sm"
											selected={isAttached}
											aria-disabled={isAttached}
											className="flex-nowrap items-start text-left"
										>
											<button
												type="button"
												disabled={isAttached || isAttaching}
												onClick={() => handleAttach(question.id)}
												aria-label={isAttached ? attachedLabel(question.id) : `Tambah soal #${question.id}`}
												className="flex min-w-0 flex-1 items-start gap-3 text-left disabled:cursor-default"
											>
												<div className="min-w-0 flex-1 space-y-1">
													<div className="line-clamp-2 min-w-0 text-sm [&_*]:!m-0 [&_p]:line-clamp-2">
														<TiptapRenderer content={question.content} />
													</div>
													<div className="flex flex-wrap items-center gap-1.5">
														<Badge variant={QUESTION_TYPE_BADGE[question.type]}>
															{QUESTION_TYPE_LABELS[question.type]}
														</Badge>
														<span className="text-muted-foreground text-meta font-mono">#{question.id}</span>
														{question.tags?.slice(0, 3).map((tag) => (
															<Badge key={tag} variant="secondary">
																{tag}
															</Badge>
														))}
														{question.tags && question.tags.length > 3 && (
															<span className="text-muted-foreground text-xs">+{question.tags.length - 3}</span>
														)}
													</div>
												</div>
												{isAttached && <CheckCircleIcon className="size-4 shrink-0 text-green-800" weight="fill" />}
											</button>
										</Item>
									);
								})}
								{isFetchingNextPage && (
									<div className="text-muted-foreground flex animate-pulse items-center justify-center py-4 text-sm">
										Memuat lebih banyak soal...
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
