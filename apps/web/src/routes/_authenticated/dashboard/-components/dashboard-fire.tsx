const ENTRANCE_EMBERS = [
	{ id: "left", className: "size-1.5 bg-chart-4 animate-fire-ember-left" },
	{ id: "center", className: "size-1 bg-chart-5 animate-fire-ember-center" },
	{ id: "right", className: "size-1.5 bg-chart-1 animate-fire-ember-right" },
] as const;

export function DashboardFire() {
	return (
		<div aria-hidden="true" className="relative inline-flex size-14 shrink-0 items-center justify-center select-none">
			<span className="from-chart-4/50 via-chart-1/25 animate-fire-glow pointer-events-none absolute inset-1 rounded-full bg-radial to-transparent blur-md motion-reduce:animate-none motion-reduce:opacity-45" />

			{ENTRANCE_EMBERS.map((ember) => (
				<span
					key={ember.id}
					className={`pointer-events-none absolute top-1/2 left-1/2 rounded-full motion-reduce:hidden ${ember.className}`}
				/>
			))}

			<div className="animate-fire-ignite relative origin-bottom text-5xl leading-none transition-transform duration-300 hover:scale-110 motion-reduce:animate-none">
				<span className="animate-fire-flicker inline-block origin-bottom motion-reduce:animate-none">🔥</span>
			</div>
		</div>
	);
}
