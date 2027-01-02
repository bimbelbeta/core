import {
	ArrowCounterClockwiseIcon,
	ArrowLeftIcon,
	CaretDownIcon,
	CaretUpIcon,
	CheckCircleIcon,
} from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { IndexMarker } from "@/components/ui/index-marker";
import { Skeleton } from "@/components/ui/skeleton";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";
import { cn } from "@/lib/utils";

import { QuestionReviewItem } from "./-components/question-review-item";
import { RetakeButton } from "./-components/retake-button";
import { classifyReviewStatus, getReviewCounts, matchesReviewFilter } from "./-utils/review";
import type { ReviewFilter, ReviewStatus } from "./-utils/review";

export const Route = createFileRoute("/_authenticated/tryout/review/$attemptId/$subtestId")({
	component: RouteComponent,
});

const FILTER_OPTIONS: readonly {
	value: ReviewFilter;
	label: string;
	swatchClassName?: string;
}[] = [
	{ value: "all", label: "Semua" },
	{ value: "wrong", label: "Salah", swatchClassName: "bg-red-200" },
	{ value: "unanswered", label: "Belum dijawab", swatchClassName: "bg-neutral-400" },
	{ value: "doubtful", label: "Ragu-ragu", swatchClassName: "ring-2 ring-yellow-500 bg-white" },
	{ value: "correct", label: "Benar", swatchClassName: "bg-green-200" },
];

const EMPTY_STATES: Record<ReviewFilter, { title: string; desc: string }> = {
	all: {
		title: "Belum ada soal",
		desc: "Soal di subtest ini akan muncul setelah tersedia.",
	},
	wrong: {
		title: "Tidak ada soal salah",
		desc: "Tidak ada soal dengan jawaban salah di subtest ini.",
	},
	unanswered: {
		title: "Tidak ada soal yang belum dijawab",
		desc: "Semua soal di subtest ini sudah kamu jawab.",
	},
	doubtful: {
		title: "Tidak ada soal ragu-ragu",
		desc: "Kamu tidak menandai soal sebagai ragu-ragu di subtest ini.",
	},
	correct: {
		title: "Tidak ada soal benar",
		desc: "Belum ada jawaban benar di subtest ini.",
	},
};

const STATUS_ARIA_LABELS: Record<ReviewStatus, string> = {
	correct: "benar",
	wrong: "salah",
	unanswered: "belum dijawab",
};

const RAIL_STATUS_CLASSES: Record<ReviewStatus, string> = {
	correct: "border-green-200 bg-green-50 text-green-800 hover:bg-green-100/50",
	wrong: "border-red-200 bg-red-50 text-red-800 hover:bg-red-100/50",
	unanswered: "border-input bg-muted text-muted-foreground hover:bg-neutral-200",
};

function isReviewFilter(value: string | null): value is ReviewFilter {
	return value !== null && FILTER_OPTIONS.some((option) => option.value === value);
}

function getScrollBehavior() {
	return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
}

function scrollToQuestion(questionId: number) {
	const element = document.getElementById(`review-question-${questionId}`);
	if (!element) return false;
	element.scrollIntoView({ behavior: getScrollBehavior(), block: "start" });
	return true;
}

function RouteComponent() {
	const { attemptId: rawAttemptId, subtestId: rawSubtestId } = Route.useParams();
	const attemptId = parseRouteParamToNumber(rawAttemptId);
	const subtestId = parseRouteParamToNumber(rawSubtestId);
	const { data, isPending, error, refetch } = useQuery(
		orpc.tryout.review.queryOptions({ input: { attemptId, subtestId } }),
	);

	const [filter, setFilter] = useState<ReviewFilter>("all");
	const [openIds, setOpenIds] = useState<Set<number>>(() => new Set());
	const pendingScrollIdRef = useRef<number | null>(null);

	useEffect(() => {
		const questionId = pendingScrollIdRef.current;
		if (questionId === null) return;
		if (scrollToQuestion(questionId)) {
			pendingScrollIdRef.current = null;
		}
	}, [filter]);

	if (isPending) {
		return (
			<div className="flex flex-col gap-6" aria-busy>
				<Button
					variant="outline-secondary"
					className="self-start"
					render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
				>
					<ArrowLeftIcon />
					Kembali
				</Button>
				<Card variant="panel" className="sm:flex-row sm:items-center sm:justify-between" render={<header />}>
					<div className="flex min-w-0 flex-col">
						<div className="flex h-5 items-center">
							<Skeleton className="h-3.5 w-48 sm:w-80" />
						</div>
						<div className="flex h-7.5 items-center">
							<Skeleton className="h-6 w-64 max-w-full" />
						</div>
					</div>
					<Button variant="outline-secondary" disabled className="self-start sm:self-center">
						<ArrowCounterClockwiseIcon />
						Kerjakan ulang
					</Button>
				</Card>

				<div className="flex flex-col gap-3">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<div className="flex flex-wrap gap-2.5">
							{FILTER_OPTIONS.map((option) => (
								<Skeleton key={option.value} className="h-8 w-24" />
							))}
						</div>
						<Skeleton className="h-8 w-28 self-start sm:self-auto" />
					</div>
					<div className="flex flex-wrap gap-1.5 rounded-lg border bg-white p-3 sm:gap-2 sm:p-4">
						{Array.from({ length: 10 }).map((_, i) => (
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							<Skeleton key={i.toString()} className="size-8 sm:size-9" />
						))}
					</div>
				</div>

				<ol className="flex flex-col gap-3">
					{Array.from({ length: 5 }).map((_, i) => (
						<li
							// eslint-disable-next-line react/no-array-index-key -- skeleton items
							key={i.toString()}
							className="flex flex-col"
						>
							<div className="flex min-h-20 w-full items-center gap-4 rounded-t-lg bg-neutral-100 px-4 py-2">
								<IndexMarker>{i + 1}</IndexMarker>
								<div className="flex min-w-0 flex-1 flex-col gap-2">
									<Skeleton className="h-4 w-full" />
									<Skeleton className="h-4 w-2/3" />
								</div>
							</div>
							<div className="flex h-11 items-center justify-between rounded-b-lg border border-t-0 bg-white px-4">
								<Skeleton className="h-3 w-20" />
							</div>
						</li>
					))}
				</ol>
			</div>
		);
	}

	if (!data) {
		return (
			<ErrorState
				title="Pembahasan gagal dimuat"
				error={error}
				onRetry={refetch}
				action={
					<Button
						variant="outline"
						size="sm"
						render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
					>
						Kembali ke hasil
					</Button>
				}
			/>
		);
	}

	const entries = data.questions.map((question, index) => ({
		question,
		number: index + 1,
		status: classifyReviewStatus(question),
		isDoubtful: Boolean(question.userAnswer.isDoubtful),
	}));
	const counts = getReviewCounts(entries);
	const filteredEntries = entries.filter((entry) => matchesReviewFilter(entry.question, entry.status, filter));
	const allExpanded = filteredEntries.length > 0 && filteredEntries.every((entry) => openIds.has(entry.question.id));

	const handleToggleAll = () => {
		setOpenIds((previous) => {
			const next = new Set(previous);
			if (allExpanded) {
				for (const entry of filteredEntries) next.delete(entry.question.id);
			} else {
				for (const entry of filteredEntries) next.add(entry.question.id);
			}
			return next;
		});
	};

	const handleItemOpenChange = (questionId: number, isOpen: boolean) => {
		setOpenIds((previous) => {
			const next = new Set(previous);
			if (isOpen) next.add(questionId);
			else next.delete(questionId);
			return next;
		});
	};

	const handleJumpToQuestion = (questionId: number) => {
		setOpenIds((previous) => {
			if (previous.has(questionId)) return previous;
			const next = new Set(previous);
			next.add(questionId);
			return next;
		});

		const isVisible = filteredEntries.some((entry) => entry.question.id === questionId);
		if (!isVisible) {
			pendingScrollIdRef.current = questionId;
			setFilter("all");
			return;
		}

		if (!scrollToQuestion(questionId)) {
			requestAnimationFrame(() => {
				scrollToQuestion(questionId);
			});
		}
	};

	const emptyState = EMPTY_STATES[filter];

	return (
		<div className="flex flex-col gap-6">
			<Button
				variant="outline-secondary"
				className="self-start"
				render={<Link to="/tryout/results/$attemptId" params={{ attemptId: rawAttemptId }} />}
			>
				<ArrowLeftIcon />
				Kembali
			</Button>
			<Card variant="panel" className="sm:flex-row sm:items-center sm:justify-between" render={<header />}>
				<div className="text-neutral-1000 flex min-w-0 flex-col">
					<Typography variant="body" tone="muted">
						Pembahasan {data.tryout.title || "Tryout"}
						{data.isRetake && ` · Percobaan ${data.attemptNumber} (Latihan)`}
					</Typography>
					<Typography variant="page" as="h1">
						{data.subtest.name}
					</Typography>
				</div>
				<RetakeButton
					tryoutId={data.tryout.id}
					disabled={!data.tryout.isOpen}
					withIcon
					className="self-start sm:self-center"
				/>
			</Card>

			{entries.length > 0 && (
				<div className="flex flex-col gap-3">
					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
						<ToggleGroup
							variant="pill"
							aria-label="Filter soal pembahasan"
							className="flex-wrap"
							value={filter}
							onValueChange={(next) => {
								if (isReviewFilter(next)) setFilter(next);
							}}
						>
							{FILTER_OPTIONS.map((option) => (
								<ToggleGroupItem key={option.value} value={option.value}>
									<span className="inline-flex items-center gap-1.5">
										{option.swatchClassName && (
											<span aria-hidden className={cn("size-2 shrink-0 rounded-full", option.swatchClassName)} />
										)}
										<span>{option.label}</span>
										<span className="tabular-nums opacity-80">{counts[option.value]}</span>
									</span>
								</ToggleGroupItem>
							))}
						</ToggleGroup>

						<Button
							variant="outline-secondary"
							size="sm"
							disabled={filteredEntries.length === 0}
							onClick={handleToggleAll}
							className="shrink-0 self-start sm:self-auto"
						>
							{allExpanded ? <CaretUpIcon /> : <CaretDownIcon />}
							{allExpanded ? "Tutup semua" : "Buka semua"}
						</Button>
					</div>

					<nav
						aria-label="Navigasi soal"
						className="flex flex-wrap gap-1.5 rounded-lg border bg-white p-3 sm:gap-2 sm:p-4"
					>
						{entries.map((entry) => {
							const isFilteredOut = !matchesReviewFilter(entry.question, entry.status, filter);
							return (
								<button
									key={entry.question.id}
									type="button"
									onClick={() => handleJumpToQuestion(entry.question.id)}
									aria-label={`Lompat ke soal ${entry.number}, ${STATUS_ARIA_LABELS[entry.status]}${entry.isDoubtful ? ", ragu-ragu" : ""}`}
									className={cn(
										"focus-visible:ring-ring/50 transition-press flex h-8 min-w-8 cursor-(--cursor-interactive) items-center justify-center rounded-md border px-1.5 text-xs font-semibold tabular-nums duration-150 ease-(--ease-out) outline-none focus-visible:ring-2 focus-visible:ring-offset-1 active:scale-95 sm:h-9 sm:min-w-9 pointer-coarse:h-9 pointer-coarse:min-w-9",
										RAIL_STATUS_CLASSES[entry.status],
										entry.isDoubtful && "ring-2 ring-yellow-500 ring-offset-1",
										isFilteredOut && "opacity-45 hover:opacity-80",
									)}
								>
									{entry.number}
								</button>
							);
						})}
					</nav>
				</div>
			)}

			{filteredEntries.length === 0 ? (
				<div className="rounded-lg border bg-white">
					<EmptyState
						icon={<CheckCircleIcon size={64} aria-hidden className="text-secondary-700 shrink-0" />}
						title={emptyState.title}
						desc={emptyState.desc}
						action={
							filter !== "all" ? (
								<Button variant="outline-secondary" size="sm" onClick={() => setFilter("all")}>
									Tampilkan semua
								</Button>
							) : undefined
						}
					/>
				</div>
			) : (
				<ol className="flex flex-col gap-3">
					{filteredEntries.map((entry) => (
						<li key={entry.question.id} id={`review-question-${entry.question.id}`} className="scroll-mt-24">
							<QuestionReviewItem
								number={entry.number}
								question={entry.question}
								open={openIds.has(entry.question.id)}
								onOpenChange={(isOpen) => handleItemOpenChange(entry.question.id, isOpen)}
							/>
						</li>
					))}
				</ol>
			)}
		</div>
	);
}
