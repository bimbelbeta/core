import { createFileRoute } from "@tanstack/react-router";
import { Typography } from "@/components/ui/typography";
import { createMeta } from "@/lib/seo-utils";
import { LastClasses } from "../-components/last-classes";
import { DashboardFire } from "./-components/dashboard-fire";
import { DashboardMainCard } from "./-components/dashboard-main-card";

export const Route = createFileRoute("/_authenticated/dashboard/")({
	head: () => ({
		meta: createMeta({
			title: "Dashboard",
			description: "Dashboard belajar bimbelbeta untuk persiapan SNBT/UTBK.",
			noIndex: true,
		}),
	}),
	component: RouteComponent,
});

function RouteComponent() {
	const { session } = Route.useRouteContext();
	const firstName = session?.user.name.split(" ")[0] || "User";

	return (
		<>
			<section className="flex items-center gap-2">
				<DashboardFire />
				<div className="min-w-0 space-y-1">
					<Typography truncate variant="display" title={firstName}>
						Halo, {firstName}!
					</Typography>
					<Typography>Kembali belajar bersama bimbel-beta</Typography>
				</div>
			</section>

			<section className="grid gap-6 md:grid-cols-2">
				<DashboardMainCard
					title="Lihat semua kelas!"
					description="Gabung kelas untuk dapat mengikuti pelajaran"
					to="/classes"
					src="/images/main-card-kelas.webp"
				/>
				<DashboardMainCard
					title="Tryout UTBK"
					description="Yuk belajar bersama untuk sukses dalam UTBK!"
					to="/tryout"
					src="/images/main-card-tryout.webp"
				/>
			</section>

			<LastClasses />
		</>
	);
}
