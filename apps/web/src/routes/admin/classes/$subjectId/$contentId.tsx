import { useQuery } from "@tanstack/react-query";
import { createFileRoute, notFound, Outlet, useLocation, useNavigate } from "@tanstack/react-router";
import { AdminBackLink, AdminPageContent, AdminPageHeader, AdminPageRoot } from "@/components/admin/admin-page";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

export const Route = createFileRoute("/admin/classes/$subjectId/$contentId")({
	staticData: {
		breadcrumb: "Materi",
		breadcrumbParents: [{ label: "Kelas", to: "/admin/classes" }],
		breadcrumbParent: { label: "Detail kelas", to: "/admin/classes/$subjectId" },
	},
	component: RouteComponent,
});

function RouteComponent() {
	const { subjectId: rawSubjectId, contentId: rawContentId } = Route.useParams();
	const subjectId = parseRouteParamToNumber(rawSubjectId);
	const contentId = parseRouteParamToNumber(rawContentId);
	const navigate = useNavigate();
	const location = useLocation();

	const content = useQuery(
		orpc.subject.findContent.queryOptions({
			input: { contentId },
		}),
	);

	const currentPath = location.pathname;
	const currentTab: "video" | "notes" | "latihan-soal" = currentPath.endsWith("/notes")
		? "notes"
		: currentPath.endsWith("/latihan-soal")
			? "latihan-soal"
			: "video";

	const handleTabChange = (value: string | null) => {
		if (!value) return;
		void navigate({
			to:
				value === "video"
					? "/admin/classes/$subjectId/$contentId/video"
					: value === "notes"
						? "/admin/classes/$subjectId/$contentId/notes"
						: "/admin/classes/$subjectId/$contentId/latihan-soal",
			params: { subjectId: subjectId.toString(), contentId: contentId.toString() },
			replace: true,
		});
	};

	const displayTitle = content.data?.title || contentId;

	if (!content.isPending && !content.data) throw notFound();

	return (
		<AdminPageRoot>
			<AdminPageHeader>
				<AdminBackLink to="/admin/classes/$subjectId" params={{ subjectId: subjectId.toString() }}>
					Kembali ke detail kelas
				</AdminBackLink>
				{content.isPending ? (
					<Skeleton className="h-7 w-48" />
				) : content.isError ? (
					<Typography variant="title" tone="destructive">
						Gagal memuat konten. Muat ulang halaman dan coba lagi.
					</Typography>
				) : (
					<Typography variant="title">{displayTitle}</Typography>
				)}
			</AdminPageHeader>

			<AdminPageContent>
				<Tabs value={currentTab} onValueChange={handleTabChange}>
					<TabsList>
						<TabsTrigger value="video">Video</TabsTrigger>
						<TabsTrigger value="notes">Catatan</TabsTrigger>
						<TabsTrigger value="latihan-soal">Latihan soal</TabsTrigger>
					</TabsList>

					<TabsContent value={currentTab}>
						<Outlet />
					</TabsContent>
				</Tabs>
			</AdminPageContent>
		</AdminPageRoot>
	);
}
