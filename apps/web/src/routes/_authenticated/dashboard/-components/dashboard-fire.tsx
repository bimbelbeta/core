import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";

const ENTRANCE_EMBERS = [
	{ id: "left", x: -12, y: -22, delay: 0.14, duration: 0.72, className: "size-1.5 bg-chart-4" },
	{ id: "center", x: 3, y: -28, delay: 0.2, duration: 0.82, className: "size-1 bg-chart-5" },
	{ id: "right", x: 14, y: -20, delay: 0.26, duration: 0.68, className: "size-1.5 bg-chart-1" },
] as const;

export function DashboardFire() {
	const prefersReducedMotion = useReducedMotion();

	if (prefersReducedMotion) {
		return (
			<m.div
				aria-hidden="true"
				className="inline-flex size-14 shrink-0 items-center justify-center text-5xl leading-none select-none"
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ duration: 0.2 }}
			>
				🔥
			</m.div>
		);
	}

	return (
		<div aria-hidden="true" className="relative inline-flex size-14 shrink-0 items-center justify-center select-none">
			<m.span
				className="from-chart-4/50 via-chart-1/25 pointer-events-none absolute inset-1 rounded-full bg-radial to-transparent blur-md"
				initial={{ opacity: 0, scale: 0.2 }}
				animate={{
					opacity: [0, 0.9, 0.45, 0.6, 0.45],
					scale: [0.2, 1.35, 0.95, 1.08, 0.95],
				}}
				transition={{
					duration: 0.85,
					ease: [0.22, 1, 0.36, 1],
					times: [0, 0.35, 0.65, 0.85, 1],
				}}
			/>

			{ENTRANCE_EMBERS.map((ember) => (
				<m.span
					key={ember.id}
					className={`pointer-events-none absolute top-1/2 left-1/2 rounded-full ${ember.className}`}
					initial={{ opacity: 0, x: 0, y: 4, scale: 0 }}
					animate={{
						opacity: [0, 1, 0],
						x: [0, ember.x * 0.6, ember.x],
						y: [4, ember.y * 0.65, ember.y],
						scale: [0, 1.1, 0.2],
					}}
					transition={{
						duration: ember.duration,
						delay: ember.delay,
						ease: "easeOut",
					}}
				/>
			))}

			<m.div
				className="relative origin-bottom text-5xl leading-none"
				initial={{ opacity: 0, scale: 0.35, scaleY: 0.2, y: 10, rotate: -10 }}
				animate={{
					opacity: 1,
					scale: [0.35, 1.16, 0.95, 1.03, 1],
					scaleY: [0.2, 1.24, 0.93, 1.04, 1],
					y: [10, -4, 1, -1, 0],
					rotate: [-10, 6, -4, 1.5, 0],
				}}
				transition={{
					duration: 0.65,
					ease: [0.22, 1, 0.36, 1],
					times: [0, 0.42, 0.68, 0.85, 1],
				}}
				whileHover={{
					scale: 1.12,
					rotate: [0, -5, 4, 0],
					transition: { duration: 0.35, ease: "easeInOut" },
				}}
			>
				<m.span
					className="inline-block origin-bottom"
					animate={{
						scaleX: [1, 1.03, 0.97, 1.02, 1],
						scaleY: [1, 1.05, 0.98, 1.04, 1],
						rotate: [0, -2, 1.8, -1, 0],
					}}
					transition={{
						duration: 2.4,
						delay: 0.7,
						repeat: Number.POSITIVE_INFINITY,
						ease: "easeInOut",
					}}
				>
					🔥
				</m.span>
			</m.div>
		</div>
	);
}
