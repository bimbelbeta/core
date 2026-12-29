import { SubjectCategorySchema } from "@bimbelbeta/contract/common/enums";
import type { SubjectCategory } from "@bimbelbeta/contract/common/enums";
import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { useEffect } from "react";
import { ClassHeader, ClassHeaderSkeleton } from "@/components/classes/class-header";
import { isContentCompleted } from "@/components/classes/classes-constants";
import { ContentCardSkeleton } from "@/components/classes/content-card";
import { ContentList } from "@/components/classes/content-list";
import { ErrorState } from "@/components/shared/error-state";
import { LoadMore } from "@/components/shared/load-more";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress, ProgressIndicator, ProgressLabel, ProgressTrack, ProgressValue } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { authClient } from "@/lib/auth-client";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

type SubjectContentSearch = {
	q?: string;
	after?: string;
	category?: SubjectCategory;
};

const validateSearch = (search: Record<string, unknown>): SubjectContentSearch => {
	const parsedCategory = SubjectCategorySchema(search.category);
	return {
		q: typeof search.q === "string" ? search.q : undefined,
		after: typeof search.after === "string" ? search.after : undefined,
		category: parsedCategory instanceof type.errors ? undefined : parsedCategory,
	};
};

export const Route = createFileRoute("/_authenticated/classes/$subjectId/")({
	component: RouteComponent,
	validateSearch,
});

const initialPageParam = (): string | undefined => undefined;

function RouteComponent() {
	const { subjectId: rawSubjectId } = Route.useParams();
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const session = authClient.useSession();
	const userIsPremium = hasActivePremium(session.data?.user?.premiumExpiresAt);
	const userRole = session.data?.user?.role;

	const { q: query = "", category } = Route.useSearch();
	const searchQuery = query;

	const contents = useInfiniteQuery({
		...orpc.subject.listContent.infiniteOptions({
			input: (pageParam) => ({
				subjectId,
				search: searchQuery || undefined,
				limit: 20,
				after: pageParam,
			}),
			initialPageParam: initialPageParam(),
			getNextPageParam: (lastPage) =>
				lastPage.pageInfo.hasNextPage ? (lastPage.pageInfo.endCursor ?? undefined) : undefined,
		}),
		placeholderData: (previousData) => previousData,
		staleTime: 1000 * 60 * 5,
	});

	const firstPage = contents.data?.pages[0];
	const allItems = contents.data?.pages.flatMap((page) => page.items) ?? [];

	const trackSubjectViewMutation = useMutation(orpc.subject.trackSubjectView.mutationOptions());

	const { mutate } = trackSubjectViewMutation;

	// Track subject view when content loads successfully
	useEffect(() => {
		if (firstPage?.subject?.id) {
			mutate({ subjectId: firstPage.subject.id });
		}
	}, [firstPage?.subject?.id, mutate]);

	if (contents.isPending) {
		return (
			<>
				<Breadcrumb>
					<BreadcrumbList>
						<BreadcrumbItem>
							<BreadcrumbLink render={<Link to="/classes" />}>Kelas</BreadcrumbLink>
						</BreadcrumbItem>
						<BreadcrumbSeparator className="[&>svg]:size-5" />
						<BreadcrumbItem>
							<div className="flex h-5 items-center">
								<Skeleton className="h-3.5 w-12" />
							</div>
						</BreadcrumbItem>
						<BreadcrumbSeparator className="[&>svg]:size-5" />
						<BreadcrumbItem>
							<div className="flex h-5 items-center">
								<Skeleton className="h-3.5 w-32" />
							</div>
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				<ClassHeaderSkeleton category={category} />
				{!searchQuery && (
					<Card variant="panel" aria-hidden>
						<div className="flex w-full flex-col gap-1.5">
							<div className="flex items-center justify-between gap-4">
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-28" />
								</div>
								<div className="flex h-4 items-center">
									<Skeleton className="h-3 w-24" />
								</div>
							</div>
							<Skeleton className="h-2 w-full" />
						</div>
					</Card>
				)}
				<div className="space-y-3">
					{Array.from({ length: 4 }).map((_, i) => (
						// eslint-disable-next-line react/no-array-index-key -- skeleton items
						<ContentCardSkeleton key={i.toString()} index={i} />
					))}
				</div>
			</>
		);
	}

	if (contents.isLoadingError) {
		return (
			<ErrorState
				title="Kelas gagal dimuat"
				error={contents.error}
				onRetry={contents.refetch}
				action={
					<Button variant="outline" size="sm" render={<Link to="/classes" />}>
						Lihat semua kelas
					</Button>
				}
			/>
		);
	}
	if (!firstPage) throw notFound();

	const completedCount = allItems.filter(isContentCompleted).length;

	return (
		<>
			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink render={<Link to="/classes" />}>Kelas</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator className="[&>svg]:size-5" />
					<BreadcrumbItem>
						<BreadcrumbLink render={<Link to="/classes" search={{ category: firstPage.subject.category }} />}>
							{SUBJECT_CATEGORY_LABELS[firstPage.subject.category]}
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator className="[&>svg]:size-5" />
					<BreadcrumbItem>
						<BreadcrumbPage className="max-w-48 sm:max-w-none" title={firstPage.subject.name}>
							<span className="block truncate">{firstPage.subject.name}</span>
						</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>

			<ClassHeader subject={firstPage.subject} category={category} />

			{!searchQuery && allItems.length > 0 && !contents.hasNextPage && (
				<Card variant="panel">
					<Progress
						value={completedCount}
						min={0}
						max={allItems.length}
						getValueLabel={(_, { max }) => `${completedCount}/${max} materi selesai`}
					>
						<div className="flex items-center justify-between gap-4">
							<ProgressLabel>
								<span className="block truncate">Progres belajar</span>
							</ProgressLabel>
							<ProgressValue className="shrink-0">
								{completedCount}/{allItems.length} materi selesai
							</ProgressValue>
						</div>
						<ProgressTrack>
							<ProgressIndicator />
						</ProgressTrack>
					</Progress>
				</Card>
			)}

			<div className="space-y-3">
				<ContentList
					items={allItems}
					category={category}
					isLoading={contents.isPending}
					searchQuery={searchQuery}
					showCount={Boolean(searchQuery)}
					userIsPremium={userIsPremium}
					userRole={userRole}
				/>
				<LoadMore query={contents} errorTitle="Materi berikutnya gagal dimuat">
					<ContentCardSkeleton index={allItems.length} />
				</LoadMore>
			</div>
		</>
	);
}
