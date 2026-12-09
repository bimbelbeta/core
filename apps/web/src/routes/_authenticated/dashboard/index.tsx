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
					className="relative flex min-h-44 flex-col justify-between overflow-hidden md:col-span-5 md:min-h-72"
				>
					<div className="relative z-10 min-w-0 space-y-1">
						<div className="text-neutral-1000">
							<Typography truncate variant="title" weight="bold" title={firstName}>
								Halo, {firstName}!
							</Typography>
						</div>
						<Typography variant="caption" tone="muted">
							Kembali belajar bersama BimbelBeta!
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
						height={176}
						alt=""
						className="pointer-events-none absolute bottom-10 scale-175 select-none"
					/>
				</Card>

				<div className="flex flex-col justify-between gap-3 md:col-span-7">
					<DashboardMainCard
						title="Lihat semua kelas!"
						description="Gabung kelas untuk dapat mengikuti pelajaran"
						to="/classes"
						src="/images/dashboard-card-1.png"
						accent="teal"
						imageClassName="scale-180 translate-y-1/2 origin-bottom-right"
					/>
					<DashboardMainCard
						title="Tryout UTBK"
						description="Yuk belajar bersama untuk sukses dalam UTBK!"
						to="/tryout"
						search={{ level: "utbk" }}
						src="/images/dashboard-card-2.png"
						accent="blue"
						imageClassName="translate-y-1/8 origin-bottom"
					/>
					<DashboardMainCard
						title="Tryout TKA"
						description="Yuk belajar bersama untuk sukses dalam TKA!"
						to="/tryout"
						search={{ level: "tka" }}
						src="/images/dashboard-card-3.png"
						accent="purple"
						imageClassName="translate-y-1/7 -scale-x-100"
					/>
				</div>
			</section>

			<TargetUniversityCard />

			<ActiveTryoutsSection />

			<LastClasses />
		</div>
	);
}
