import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { useInfiniteQuery, useMutation } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { useEffect } from "react";
import { ClassHeader, ClassHeaderSkeleton } from "@/components/classes/class-header";
import { ContentCardSkeleton } from "@/components/classes/content-card";
import { ContentList } from "@/components/classes/content-list";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { Typography } from "@/components/ui/typography";
import { authClient } from "@/lib/auth-client";
import { orpc } from "@/lib/orpc";
import { SUBJECT_CATEGORY_LABELS } from "@/lib/schemas";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

const searchSchema = type({
	"q?": "string",
	"after?": "string",
});

export const Route = createFileRoute("/_authenticated/classes/$subjectId/")({
	component: RouteComponent,
	validateSearch: searchSchema,
});

const initialPageParam = (): string | undefined => undefined;

function RouteComponent() {
	const { subjectId: rawSubjectId } = Route.useParams();
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const session = authClient.useSession();
	const userIsPremium = hasActivePremium(session.data?.user?.premiumExpiresAt);
	const userRole = session.data?.user?.role;

	const { q: query = "" } = Route.useSearch();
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
							<Skeleton className="h-4 w-12" />
						</BreadcrumbItem>
						<BreadcrumbSeparator className="[&>svg]:size-5" />
						<BreadcrumbItem>
							<Skeleton className="h-4 w-32" />
						</BreadcrumbItem>
					</BreadcrumbList>
				</Breadcrumb>
				<ClassHeaderSkeleton />
				<div className="space-y-2">
					{Array.from({ length: 4 }).map((_, i) => (
						// oxlint-disable-next-line react/no-array-index-key -- skeleton items
						<ContentCardSkeleton key={i.toString()} index={i} />
					))}
				</div>
			</>
		);
	}

	if (contents.isError) {
		return <Typography tone="destructive">Error: {contents.error.message}</Typography>;
	}
	if (!firstPage) throw notFound();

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
						<BreadcrumbPage>{firstPage.subject.name}</BreadcrumbPage>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>

			<ClassHeader subject={firstPage.subject} />

			<ContentList
				items={allItems}
				isLoading={contents.isPending}
				error={undefined}
				searchQuery={searchQuery}
				showCount={Boolean(searchQuery)}
				hasMore={contents.hasNextPage}
				onLoadMore={() => contents.fetchNextPage()}
				userIsPremium={userIsPremium}
				userRole={userRole}
			/>
		</>
	);
}
