import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Typography } from "@/components/ui/typography";
import { createMeta } from "@/lib/seo-utils";
import { LastClasses } from "../-components/last-classes";
import { ActiveTryoutsSection } from "./-components/active-tryouts-section";
import { DashboardMainCard } from "./-components/dashboard-main-card";
import { TargetUniversityCard } from "./-components/target-university-card";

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
		<div className="space-y-8 pb-15">
			<section className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-stretch md:gap-6">
				<Card
					variant="greeting"
					className="relative flex min-h-44 flex-col justify-between overflow-hidden md:col-span-4 md:min-h-93"
				>
					<div className="relative z-10 min-w-0 space-y-1">
						<div className="text-neutral-1000">
							<Typography truncate variant="title" weight="bold" title={firstName}>
								Halo, {firstName}!
							</Typography>
						</div>
						<Typography variant="caption" tone="muted">
							Kembali belajar bersama bimbel-beta
						</Typography>
					</div>

					<div
						aria-hidden
						className="bg-secondary-100/80 pointer-events-none absolute -right-15 -bottom-30 size-44 rounded-full md:size-80"
					/>
					<div
						aria-hidden
						className="border-primary-100 pointer-events-none absolute left-3 size-8 rounded-full border-3 md:bottom-35 md:size-17"
					/>
					<div
						aria-hidden
						className="border-secondary-700/40 pointer-events-none absolute left-7 size-8 rounded-full border-3 md:bottom-20 md:size-6"
					/>
					<div
						aria-hidden
						className="border-secondary-700/30 pointer-events-none absolute left-25 size-8 rounded-full border-3 md:bottom-50 md:size-4"
					/>
					<img
						src="/images/dashboard-main.png"
						width={176}
						height={132}
						alt=""
						className="pointer-events-none absolute bottom-10 aspect-4/3 scale-175 select-none"
					/>
				</Card>

				<div className="grid grid-rows-3 gap-3 md:col-span-8 md:gap-4">
					<DashboardMainCard
						title="Lihat semua kelas!"
						description="Gabung kelas untuk dapat mengikuti pelajaran"
						to="/classes"
						src="/images/dashboard-card-1.png"
						accent="teal"
						imageClassName="top-1/2 left-1/2 w-39/20 -translate-x-3/4 -translate-y-9/20"
					/>
					<DashboardMainCard
						title="Tryout UTBK"
						description="Yuk belajar bersama untuk sukses dalam UTBK!"
						to="/tryout"
						search={{ level: "utbk" }}
						src="/images/dashboard-card-2.png"
						accent="blue"
						imageClassName="inset-0 size-full object-cover"
					/>
					<DashboardMainCard
						title="Tryout TKA"
						description="Yuk belajar bersama untuk sukses dalam TKA!"
						to="/tryout"
						search={{ level: "tka" }}
						src="/images/dashboard-card-3.png"
						accent="purple"
						imageClassName="inset-0 size-full -scale-x-100 object-cover"
					/>
				</div>
			</section>

			<ActiveTryoutsSection />

			<TargetUniversityCard />

			<LastClasses />
		</div>
	);
}
