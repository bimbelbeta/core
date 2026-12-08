import { CoinsIcon } from "@phosphor-icons/react";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { type } from "arktype";
import ErrorComponent from "@/components/shared/error";
import { PageBanner, PageBannerPill } from "@/components/ui/page-banner";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { orpc } from "@/lib/orpc";
import { cn } from "@/lib/utils";
import { TargetSelectionDialog } from "@/routes/_authenticated/-components/target-selection-dialog";
import { GuidelineActivity } from "./-components/guideline-activity";
import { PassingGradeDialog } from "./-components/passing-grade-dialog";
import { ResultsActivity } from "./-components/results-activity";

const levelSchema = type({
	"level?": '"tka" | "utbk"',
});

export const Route = createFileRoute("/_authenticated/tryout/")({
	component: RouteComponent,
	validateSearch: (search) => levelSchema.assert(search),
});

const TRYOUT_LEVELS = {
	tka: {
		label: "TKA",
		title: "Tryout TKA",
		description: "Uji kemampuanmu dengan simulasi tryout TKA yang disesuaikan untuk jenjangmu!",
	},
	utbk: {
		label: "UTBK",
		title: "Tryout UTBK",
		description: "Uji kemampuanmu dengan simulasi tryout yang mirip dengan UTBK asli!",
	},
} as const;

type TryoutLevel = keyof typeof TRYOUT_LEVELS;

function TryoutHeader({ creditBalance, level }: { creditBalance: number; level: TryoutLevel }) {
	const currentLevel = TRYOUT_LEVELS[level];

	return (
		<PageBanner
			title={currentLevel.title}
			description={
				<span className="grid">
					{Object.entries(TRYOUT_LEVELS).map(([levelKey, config]) => (
						<span
							key={levelKey}
							aria-hidden={levelKey !== level}
							className={cn("col-start-1 row-start-1", levelKey !== level && "invisible")}
						>
							{config.description}
						</span>
					))}
				</span>
			}
			image={{ src: "/stock/tryout.webp", alt: "Tryout Header Avatar" }}
		>
			{creditBalance > 0 ? (
				<PageBannerPill>
					<CoinsIcon weight="fill" className="text-yellow-300" />
					<span>
						Kredit Tryout: <strong>{creditBalance}</strong>
					</span>
				</PageBannerPill>
			) : (
				<PageBannerPill asChild>
					<Link to="/premium">
						<CoinsIcon />
						Beli Kredit Tryout
					</Link>
				</PageBannerPill>
			)}
		</PageBanner>
	);
}

function RouteComponent() {
	const { level } = Route.useSearch();
	const navigate = useNavigate();
	const activeLevel = level ?? "utbk";

	const setLevel = (nextLevel: TryoutLevel) => {
		navigate({
			to: "/tryout",
			search: { level: nextLevel },
		});
	};

	const creditBalanceQuery = useQuery(orpc.credit.balance.queryOptions());
	const creditBalance = creditBalanceQuery.data?.balance ?? 0;

	if (creditBalanceQuery.isError) {
		return <ErrorComponent error={creditBalanceQuery.error} />;
	}

	return (
		<>
			<TargetSelectionDialog />
			<TryoutHeader creditBalance={creditBalance} level={activeLevel} />
			<Tabs value={activeLevel} onValueChange={(value) => setLevel(value as TryoutLevel)}>
				<TabsList>
					{Object.entries(TRYOUT_LEVELS).map(([levelKey, config]) => (
						<TabsTrigger key={levelKey} value={levelKey}>
							{config.label}
						</TabsTrigger>
					))}
				</TabsList>
			</Tabs>

			<div className="flex flex-col gap-12">
				<GuidelineActivity level={activeLevel} />

				<section className="space-y-4">
					<div className="flex items-center gap-4">
						<Typography variant="subtitle2">Hasil TryOut</Typography>
						{activeLevel === "utbk" && <PassingGradeDialog className="ml-auto" />}
					</div>
					<ResultsActivity />
				</section>
			</div>
		</>
	);
}
