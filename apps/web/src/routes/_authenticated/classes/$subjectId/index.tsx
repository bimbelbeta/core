import { hasActivePremium } from "@bimbelbeta/contract/common/premium";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { type } from "arktype";
import { useEffect } from "react";
import { ClassHeader } from "@/components/classes/class-header";
import { ContentList } from "@/components/classes/content-list";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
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

function RouteComponent() {
	const { subjectId: rawSubjectId } = Route.useParams();
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const session = authClient.useSession();
	const userIsPremium = hasActivePremium(session.data?.user?.premiumExpiresAt);
	const userRole = session.data?.user?.role;

	const { q = "", after } = Route.useSearch();
	const searchQuery = q;

	const navigate = Route.useNavigate();
	const updateSearch = (updates: { q?: string; after?: string }) => {
		const newQ = updates.q !== undefined ? updates.q : q;
		const newAfter = updates.q !== undefined && updates.q !== q ? undefined : updates.after;

		navigate({
			search: {
				q: newQ || undefined,
				after: newAfter,
			},
		});
	};

	const contents = useQuery({
		...orpc.subject.listContent.queryOptions({
			input: {
				subjectId,
				search: searchQuery || undefined,
				limit: 20,
				after,
			},
		}),
		placeholderData: (previousData) => previousData,
		staleTime: 1000 * 60 * 5,
	});

	const trackSubjectViewMutation = useMutation(orpc.subject.trackSubjectView.mutationOptions());

	const { mutate } = trackSubjectViewMutation;

	// Track subject view when content loads successfully
	useEffect(() => {
		if (contents.data?.subject?.id) {
			mutate({ subjectId: contents.data.subject.id });
		}
	}, [contents.data?.subject?.id, mutate]);

	if (contents.isPending) {
		return <Skeleton className="h-70 w-full" />;
	}

	if (contents.isError) {
		return <Typography tone="destructive">Error: {contents.error.message}</Typography>;
	}
	if (!contents.data) return notFound();

	return (
		<>
			<ClassHeader subject={contents.data.subject} />

			{/* Since search is admin only feature */}
			{/*<div className="space-y-4">
				<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
					<div className="max-w-md flex-1">
						<SearchInput value={searchQuery} onChange={(q) => updateSearch({ q })} placeholder="Cari konten..." />
					</div>
				</div>
			</div>*/}

			<Breadcrumb>
				<BreadcrumbList>
					<BreadcrumbItem>
						<BreadcrumbLink asChild>
							<Link to="/classes">Kelas</Link>
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator />
					<BreadcrumbItem>
						<BreadcrumbLink asChild>
							<Link to="/classes" search={{ category: contents.data.subject.category }}>
								{SUBJECT_CATEGORY_LABELS[contents.data.subject.category]}
							</Link>
						</BreadcrumbLink>
					</BreadcrumbItem>
					<BreadcrumbSeparator />
					<BreadcrumbItem>
						<BreadcrumbLink asChild>
							<Link to="/classes/$subjectId" params={{ subjectId: rawSubjectId }}>
								{contents.data.subject.name}
							</Link>
						</BreadcrumbLink>
					</BreadcrumbItem>
				</BreadcrumbList>
			</Breadcrumb>

			<ContentList
				items={contents.data.items}
				isLoading={contents.isPending}
				error={undefined}
				searchQuery={searchQuery}
				showCount={Boolean(searchQuery)}
				hasMore={!!contents.data.pageInfo?.hasNextPage}
				onLoadMore={() => updateSearch({ after: contents.data?.pageInfo?.endCursor ?? undefined })}
				userIsPremium={userIsPremium}
				userRole={userRole}
			/>
		</>
	);
}
