import {
	BooksIcon,
	ChartBarIcon,
	ClockCounterClockwiseIcon,
	CrownIcon,
	ExamIcon,
	FileTextIcon,
	GraduationCapIcon,
	HouseIcon,
	MagnifyingGlassIcon,
	NotebookIcon,
	UserCircleIcon,
	WarningCircleIcon,
	XCircleIcon,
} from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { linkOptions, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Command,
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "@/components/ui/command";
import { DialogShortcut, DialogTrigger } from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { formatScore, gradeLabel } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";

const RESULT_LIMIT = 5;
const TRYOUT_FETCH_LIMIT = 100;
const DEBOUNCE_MS = 250;

const QUICK_LINKS = [
	{
		key: "dashboard",
		title: "Dashboard",
		icon: HouseIcon,
		link: linkOptions({ to: "/dashboard" }),
	},
	{
		key: "classes",
		title: "Kelas",
		icon: BooksIcon,
		link: linkOptions({ to: "/classes" }),
	},
	{
		key: "tryout-utbk",
		title: "Tryout UTBK",
		icon: ExamIcon,
		link: linkOptions({ to: "/tryout", search: { level: "utbk" } }),
	},
	{
		key: "tryout-tka",
		title: "Tryout TKA",
		icon: NotebookIcon,
		link: linkOptions({ to: "/tryout", search: { level: "tka" } }),
	},
	{
		key: "soal-salah",
		title: "Soal salah",
		icon: XCircleIcon,
		link: linkOptions({ to: "/tryout/soal-salah" }),
	},
	{
		key: "passing-grade",
		title: "Passing grade",
		icon: ChartBarIcon,
		link: linkOptions({ to: "/tryout", search: { level: "utbk", tab: "passing-grade" } }),
	},
	{
		key: "profile",
		title: "Profil",
		icon: UserCircleIcon,
		link: linkOptions({ to: "/profile" }),
	},
	{
		key: "premium",
		title: "Premium",
		icon: CrownIcon,
		link: linkOptions({ to: "/premium" }),
	},
] as const;

function GroupError({ heading, message }: { heading: string; message: string }) {
	return (
		<div className="flex flex-col gap-1 px-2.5 py-2">
			<div className="text-muted-foreground text-xs font-medium">{heading}</div>
			<div role="alert" className="text-destructive flex min-w-0 items-center gap-1.5 text-sm">
				<WarningCircleIcon aria-hidden="true" className="size-4 shrink-0" />
				<span className="min-w-0 wrap-anywhere">{message}</span>
			</div>
		</div>
	);
}

export function StudentCommandPalette() {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");
	const navigate = useNavigate();

	const trimmedQuery = query.trim();
	const normalizedQuery = trimmedQuery.toLowerCase();
	const hasQuery = trimmedQuery.length > 0;
	const isDebouncing = trimmedQuery !== debouncedQuery;
	const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

	const clearDebounce = () => {
		if (debounceTimerRef.current) {
			clearTimeout(debounceTimerRef.current);
			debounceTimerRef.current = null;
		}
	};

	useEffect(() => clearDebounce, []);

	const handleQueryChange = (nextQuery: string) => {
		clearDebounce();
		setQuery(nextQuery);
		const nextTrimmed = nextQuery.trim();
		if (!nextTrimmed) {
			setDebouncedQuery("");
			return;
		}
		debounceTimerRef.current = setTimeout(() => setDebouncedQuery(nextTrimmed), DEBOUNCE_MS);
	};

	const handleOpenChange = (nextOpen: boolean) => {
		setOpen(nextOpen);
		if (!nextOpen) {
			clearDebounce();
			setQuery("");
			setDebouncedQuery("");
		}
	};

	const navigateAndClose = (go: () => void) => {
		handleOpenChange(false);
		go();
	};

	const canSearch = open && debouncedQuery.length > 0;

	const tryoutsQuery = useQuery(
		orpc.tryout.list.queryOptions({
			input: { limit: TRYOUT_FETCH_LIMIT },
			enabled: canSearch,
			placeholderData: keepPreviousData,
		}),
	);

	const classesQuery = useQuery(
		orpc.subject.list.queryOptions({
			input: { limit: RESULT_LIMIT, search: debouncedQuery },
			enabled: canSearch,
			placeholderData: keepPreviousData,
		}),
	);

	const historyQuery = useQuery(
		orpc.tryout.history.queryOptions({
			enabled: canSearch,
			placeholderData: keepPreviousData,
		}),
	);

	const programsQuery = useQuery(
		orpc.university.listPrograms.queryOptions({
			input: { limit: RESULT_LIMIT, search: debouncedQuery },
			enabled: canSearch,
			placeholderData: keepPreviousData,
		}),
	);

	const navItems = hasQuery
		? QUICK_LINKS.filter((item) => item.title.toLowerCase().includes(normalizedQuery))
		: QUICK_LINKS;

	const tryoutItems =
		hasQuery && !tryoutsQuery.isError
			? (tryoutsQuery.data?.items ?? [])
					.filter((tryout) => tryout.title.toLowerCase().includes(normalizedQuery))
					.slice(0, RESULT_LIMIT)
			: [];

	const classItems = hasQuery && !classesQuery.isError ? (classesQuery.data?.items ?? []) : [];

	const historyItems =
		hasQuery && !historyQuery.isError
			? (historyQuery.data ?? [])
					.filter((attempt) => attempt.tryout.title.toLowerCase().includes(normalizedQuery))
					.slice(0, RESULT_LIMIT)
			: [];

	const programItems = hasQuery && !programsQuery.isError ? (programsQuery.data?.items ?? []) : [];

	const tryoutFailed = hasQuery && tryoutsQuery.isError;
	const classFailed = hasQuery && classesQuery.isError;
	const historyFailed = hasQuery && historyQuery.isError;
	const programFailed = hasQuery && programsQuery.isError;
	const hasAnyError = tryoutFailed || classFailed || historyFailed || programFailed;

	const isFetchingAny =
		hasQuery &&
		(isDebouncing ||
			tryoutsQuery.isFetching ||
			classesQuery.isFetching ||
			historyQuery.isFetching ||
			programsQuery.isFetching);

	const hasAnyItems =
		navItems.length > 0 ||
		tryoutItems.length > 0 ||
		classItems.length > 0 ||
		historyItems.length > 0 ||
		programItems.length > 0;

	return (
		<CommandDialog
			title="Cari di Bimbel Beta"
			description="Cari halaman, tryout, kelas, riwayat, atau program studi."
			open={open}
			onOpenChange={handleOpenChange}
			trigger={
				<DialogTrigger
					shortcut="mod+k"
					aria-label="Cari di Bimbel Beta"
					render={<Button variant="outline" size="xs" className="shrink-0" />}
				>
					<MagnifyingGlassIcon aria-hidden="true" className="text-muted-foreground" />
					<span className="text-muted-foreground hidden lg:inline">Cari…</span>
					<kbd className="bg-muted text-muted-foreground hidden rounded-xs border px-1.5 py-0.5 font-sans text-xs lg:inline">
						<DialogShortcut />
					</kbd>
				</DialogTrigger>
			}
		>
			<Command
				filter={false}
				query={query}
				onQueryChange={handleQueryChange}
				status={isFetchingAny ? "loading" : hasAnyError ? "error" : "idle"}
				loop
			>
				<CommandInput
					aria-label="Cari di Bimbel Beta"
					placeholder="Cari halaman, tryout, kelas, program studi…"
					trailing={
						isFetchingAny ? (
							<span className="text-muted-foreground inline-flex shrink-0">
								<Spinner size="sm" />
							</span>
						) : undefined
					}
				/>
				<CommandEmpty>
					{hasAnyError ? null : isFetchingAny && !hasAnyItems ? "Mencari…" : "Tidak ada hasil yang cocok."}
				</CommandEmpty>
				<CommandList>
					{navItems.length > 0 && (
						<CommandGroup heading="Navigasi">
							{navItems.map((item) => (
								<CommandItem
									key={item.key}
									value={`page:${item.key}`}
									onSelect={() => navigateAndClose(() => void navigate(item.link))}
								>
									<item.icon className="text-muted-foreground" />
									<span className="min-w-0 truncate">{item.title}</span>
								</CommandItem>
							))}
						</CommandGroup>
					)}

					{tryoutFailed ? (
						<GroupError heading="Tryout" message="Tryout gagal dimuat." />
					) : (
						tryoutItems.length > 0 && (
							<CommandGroup heading="Tryout">
								{tryoutItems.map((tryout) => {
									const categoryLabel =
										tryout.category === "utbk" ? "UTBK" : `TKA ${SUBJECT_CATEGORY_LABELS[tryout.category]}`;
									const destination =
										tryout.attemptStatus === "finished" && tryout.attemptId !== null
											? linkOptions({
													to: "/tryout/results/$attemptId",
													params: { attemptId: tryout.attemptId.toString() },
												})
											: tryout.attemptStatus === "ongoing"
												? linkOptions({
														to: "/tryout/$tryoutId",
														params: { tryoutId: tryout.id.toString() },
													})
												: linkOptions({
														to: "/tryout/daftar-subtes/$tryoutId",
														params: { tryoutId: tryout.id.toString() },
													});

									return (
										<CommandItem
											key={tryout.id}
											value={`tryout:${tryout.id}`}
											onSelect={() => navigateAndClose(() => void navigate(destination))}
										>
											<FileTextIcon className="text-muted-foreground" />
											<span className="min-w-0 truncate">{tryout.title}</span>
											<span className="text-muted-foreground ml-auto shrink-0 text-xs">{categoryLabel}</span>
										</CommandItem>
									);
								})}
							</CommandGroup>
						)
					)}

					{classFailed ? (
						<GroupError heading="Kelas" message="Kelas gagal dimuat." />
					) : (
						classItems.length > 0 && (
							<CommandGroup heading="Kelas">
								{classItems.map((subject) => (
									<CommandItem
										key={subject.id}
										value={`class:${subject.id}`}
										onSelect={() =>
											navigateAndClose(
												() =>
													void navigate({
														to: "/classes/$subjectId",
														params: { subjectId: subject.id.toString() },
													}),
											)
										}
									>
										<BooksIcon className="text-muted-foreground" />
										<span className="min-w-0 truncate">{subject.name}</span>
										<span className="text-muted-foreground ml-auto shrink-0 text-xs">
											{gradeLabel(subject.category, subject.gradeLevel)}
										</span>
									</CommandItem>
								))}
							</CommandGroup>
						)
					)}

					{historyFailed ? (
						<GroupError heading="Riwayat tryout" message="Riwayat tryout gagal dimuat." />
					) : (
						historyItems.length > 0 && (
							<CommandGroup heading="Riwayat tryout">
								{historyItems.map((attempt) => (
									<CommandItem
										key={attempt.id}
										value={`history:${attempt.id}`}
										onSelect={() =>
											navigateAndClose(
												() =>
													void navigate({
														to: "/tryout/results/$attemptId",
														params: { attemptId: attempt.id.toString() },
													}),
											)
										}
									>
										<ClockCounterClockwiseIcon className="text-muted-foreground" />
										<span className="min-w-0 truncate">{attempt.tryout.title}</span>
										<span className="text-muted-foreground ml-auto shrink-0 text-xs tabular-nums">
											{attempt.score !== null
												? `Skor ${formatScore(attempt.score)}`
												: attempt.status === "ongoing"
													? "Berlangsung"
													: "Selesai"}
										</span>
									</CommandItem>
								))}
							</CommandGroup>
						)
					)}

					{programFailed ? (
						<GroupError heading="Program studi PTN" message="Program studi PTN gagal dimuat." />
					) : (
						programItems.length > 0 && (
							<CommandGroup heading="Program studi PTN">
								{programItems.map((program) => (
									<CommandItem
										key={`${program.id}-${program.studyProgramId}`}
										value={`program:${program.id}-${program.studyProgramId}`}
										onSelect={() =>
											navigateAndClose(
												() =>
													void navigate({
														to: "/tryout",
														search: { level: "utbk", tab: "passing-grade" },
													}),
											)
										}
									>
										<GraduationCapIcon className="text-muted-foreground" />
										<span className="min-w-0 truncate">{program.studyProgram}</span>
										<span className="text-muted-foreground ml-auto max-w-36 shrink-0 truncate text-xs sm:max-w-48">
											{program.name}
										</span>
									</CommandItem>
								))}
							</CommandGroup>
						)
					)}
				</CommandList>
			</Command>
		</CommandDialog>
	);
}
