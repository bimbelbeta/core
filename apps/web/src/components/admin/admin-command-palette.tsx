import { ROLES } from "@bimbelbeta/contract/common/roles";
import { ORPCError } from "@orpc/client";
import {
	ArchiveIcon,
	BooksIcon,
	FileTextIcon,
	MagnifyingGlassIcon,
	PlusIcon,
	UserIcon,
	WarningCircleIcon,
} from "@phosphor-icons/react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { linkOptions, useNavigate, useRouteContext } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { TiptapTextPreview } from "@/components/tiptap/tiptap-renderer";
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
import { orpc } from "@/lib/orpc";
import { getAdminNavGroups } from "./app-sidebar";

const RESULT_LIMIT = 5;
const DEBOUNCE_MS = 250;

const QUICK_ACTIONS = [
	{ noun: "soal", link: linkOptions({ to: "/admin/questions/create" }), superadminOnly: false },
	{ noun: "tryout", link: linkOptions({ to: "/admin/tryouts", search: { create: true } }), superadminOnly: false },
	{ noun: "produk", link: linkOptions({ to: "/admin/products/create" }), superadminOnly: true },
];

function parseQuestionNumber(value: string): number | null {
	const match = /^#?(\d+)$/.exec(value);
	if (!match) return null;
	const parsed = Number.parseInt(match[1] ?? "", 10);
	return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function isNotFoundError(error: unknown): boolean {
	return error instanceof ORPCError && error.status === 404;
}

function GroupError({ heading, message }: { heading?: string; message: string }) {
	return (
		<div className="flex flex-col gap-1 px-2.5 py-2">
			{heading && <div className="text-muted-foreground text-xs font-medium">{heading}</div>}
			<div role="alert" className="text-destructive flex min-w-0 items-center gap-1.5 text-sm">
				<WarningCircleIcon aria-hidden="true" className="size-4 shrink-0" />
				<span className="min-w-0 wrap-anywhere">{message}</span>
			</div>
		</div>
	);
}

export function AdminCommandPalette() {
	const [open, setOpen] = useState(false);
	const [query, setQuery] = useState("");
	const [debouncedQuery, setDebouncedQuery] = useState("");
	const { session } = useRouteContext({ from: "/admin" });
	const navigate = useNavigate();

	const isSuperadmin = session?.user?.role === ROLES.SUPER_ADMIN;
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
	const questionNumber = parseQuestionNumber(debouncedQuery);
	const isExplicitQuestionId = /^#\d+$/.test(debouncedQuery);

	const tryoutsQuery = useQuery(
		orpc.admin.tryout.list.queryOptions({
			input: { limit: RESULT_LIMIT, search: debouncedQuery },
			enabled: canSearch,
			placeholderData: keepPreviousData,
		}),
	);

	const questionsQuery = useQuery(
		orpc.admin.tryout.questions.list.queryOptions({
			input: { limit: RESULT_LIMIT, search: debouncedQuery },
			enabled: canSearch && !isExplicitQuestionId,
			placeholderData: keepPreviousData,
		}),
	);

	const questionByIdQuery = useQuery(
		orpc.admin.tryout.questions.find.queryOptions({
			input: { id: questionNumber ?? 0 },
			enabled: canSearch && questionNumber !== null,
			retry: false,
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

	const usersQuery = useQuery(
		orpc.admin.users.list.queryOptions({
			input: { limit: RESULT_LIMIT, search: debouncedQuery },
			enabled: canSearch && isSuperadmin,
			placeholderData: keepPreviousData,
		}),
	);

	const navGroups = getAdminNavGroups(isSuperadmin).flatMap((group) => {
		const items = hasQuery
			? group.items.filter((item) => item.title.toLowerCase().includes(normalizedQuery))
			: group.items;
		return items.length > 0 ? [{ ...group, items }] : [];
	});

	const actions = QUICK_ACTIONS.filter(
		(action) =>
			(!action.superadminOnly || isSuperadmin) &&
			["tambah", "buat"].some((verb) => `${verb} ${action.noun}`.includes(normalizedQuery)),
	);

	const tryoutItems = hasQuery && !tryoutsQuery.isError ? (tryoutsQuery.data?.items ?? []) : [];
	const classItems = hasQuery && !classesQuery.isError ? (classesQuery.data?.items ?? []) : [];
	const userItems = hasQuery && isSuperadmin && !usersQuery.isError ? (usersQuery.data?.items ?? []) : [];

	const directQuestion =
		hasQuery &&
		questionNumber !== null &&
		!questionByIdQuery.isError &&
		questionByIdQuery.data?.question?.id === questionNumber
			? questionByIdQuery.data.question
			: null;
	const listedQuestions =
		hasQuery && !isExplicitQuestionId && !questionsQuery.isError ? (questionsQuery.data?.items ?? []) : [];
	const questionItems = directQuestion
		? [directQuestion, ...listedQuestions.filter((item) => item.id !== directQuestion.id)]
		: listedQuestions;

	const questionByIdFailed =
		questionNumber !== null && questionByIdQuery.isError && !isNotFoundError(questionByIdQuery.error);
	const questionFailed = hasQuery && ((!isExplicitQuestionId && questionsQuery.isError) || questionByIdFailed);
	const tryoutFailed = hasQuery && tryoutsQuery.isError;
	const classFailed = hasQuery && classesQuery.isError;
	const userFailed = hasQuery && isSuperadmin && usersQuery.isError;
	const hasAnyError = tryoutFailed || questionFailed || classFailed || userFailed;

	const isFetchingAny =
		hasQuery &&
		(isDebouncing ||
			tryoutsQuery.isFetching ||
			(!isExplicitQuestionId && questionsQuery.isFetching) ||
			(questionNumber !== null && questionByIdQuery.isFetching) ||
			classesQuery.isFetching ||
			(isSuperadmin && usersQuery.isFetching));

	const hasAnyItems =
		navGroups.length > 0 ||
		actions.length > 0 ||
		tryoutItems.length > 0 ||
		questionItems.length > 0 ||
		classItems.length > 0 ||
		userItems.length > 0;

	return (
		<CommandDialog
			title="Cari di admin"
			description="Cari halaman, tryout, soal, kelas, atau pengguna."
			open={open}
			onOpenChange={handleOpenChange}
			trigger={
				<DialogTrigger shortcut="mod+k" render={<Button variant="outline" size="xs" className="ml-auto shrink-0" />}>
					<MagnifyingGlassIcon aria-hidden="true" className="text-muted-foreground" />
					<span className="text-muted-foreground hidden sm:inline">Cari…</span>
					<span className="sr-only sm:hidden">Cari</span>
					<kbd className="bg-muted text-muted-foreground hidden rounded-xs border px-1.5 py-0.5 font-sans text-xs sm:inline">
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
					aria-label="Cari di admin"
					placeholder="Cari tryout, soal (#412), kelas…"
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
					{navGroups.map((group) => (
						<CommandGroup key={group.label} heading={group.label}>
							{group.items.map((item) => (
								<CommandItem
									key={item.url}
									value={`page:${item.url}`}
									onSelect={() => navigateAndClose(() => void navigate({ to: item.url }))}
								>
									<item.icon className="text-muted-foreground" />
									<span className="min-w-0 truncate">{item.title}</span>
								</CommandItem>
							))}
						</CommandGroup>
					))}

					{actions.length > 0 && (
						<CommandGroup heading="Aksi">
							{actions.map((action) => (
								<CommandItem
									key={action.noun}
									value={`action:${action.noun}`}
									onSelect={() => navigateAndClose(() => void navigate(action.link))}
								>
									<PlusIcon className="text-muted-foreground" />
									<span className="truncate">Tambah {action.noun}</span>
								</CommandItem>
							))}
						</CommandGroup>
					)}

					{hasQuery && tryoutFailed ? (
						<GroupError heading="Tryout" message="Tryout gagal dimuat." />
					) : (
						tryoutItems.length > 0 && (
							<CommandGroup heading="Tryout">
								{tryoutItems.map((tryout) => (
									<CommandItem
										key={tryout.id}
										value={`tryout:${tryout.id}`}
										onSelect={() =>
											navigateAndClose(
												() =>
													void navigate({
														to: "/admin/tryouts/$tryoutId",
														params: { tryoutId: tryout.id.toString() },
													}),
											)
										}
									>
										<FileTextIcon className="text-muted-foreground" />
										<span className="min-w-0 truncate">{tryout.title}</span>
									</CommandItem>
								))}
							</CommandGroup>
						)
					)}

					{questionItems.length > 0 && (
						<CommandGroup heading="Soal">
							{questionItems.map((question) => (
								<CommandItem
									key={question.id}
									value={`question:${question.id}`}
									onSelect={() =>
										navigateAndClose(
											() =>
												void navigate({
													to: "/admin/questions/$questionId",
													params: { questionId: question.id.toString() },
												}),
										)
									}
								>
									<ArchiveIcon className="text-muted-foreground" />
									<span className="text-muted-foreground shrink-0 font-mono text-xs tabular-nums">#{question.id}</span>
									<span className="min-w-0 truncate">
										<TiptapTextPreview content={question.content} fallback="(Konten kosong)" />
									</span>
								</CommandItem>
							))}
						</CommandGroup>
					)}
					{questionFailed && (
						<GroupError heading={questionItems.length === 0 ? "Soal" : undefined} message="Soal gagal dimuat." />
					)}

					{hasQuery && classFailed ? (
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
														to: "/admin/classes/$subjectId",
														params: { subjectId: subject.id.toString() },
													}),
											)
										}
									>
										<BooksIcon className="text-muted-foreground" />
										<span className="min-w-0 truncate">{subject.name}</span>
									</CommandItem>
								))}
							</CommandGroup>
						)
					)}

					{isSuperadmin &&
						(hasQuery && userFailed ? (
							<GroupError heading="Pengguna" message="Pengguna gagal dimuat." />
						) : (
							userItems.length > 0 && (
								<CommandGroup heading="Pengguna">
									{userItems.map((item) => (
										<CommandItem
											key={item.id}
											value={`user:${item.id}`}
											onSelect={() =>
												navigateAndClose(
													() =>
														void navigate({
															to: "/admin/users/$userId",
															params: { userId: item.id },
														}),
												)
											}
										>
											<UserIcon className="text-muted-foreground" />
											<span className="min-w-0 truncate">{item.name}</span>
											<span className="text-muted-foreground ml-auto max-w-48 shrink-0 truncate text-xs">
												{item.email}
											</span>
										</CommandItem>
									))}
								</CommandGroup>
							)
						))}
				</CommandList>
			</Command>
		</CommandDialog>
	);
}
