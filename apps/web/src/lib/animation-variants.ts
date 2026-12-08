import type { Variants } from "motion/react";

const TRANSITION = {
	duration: 0.25,
	ease: [0.23, 1, 0.32, 1] as const,
};

export const staggerContainer: Variants = {
	animate: {
		transition: {
			staggerChildren: 0.05,
		},
	},
};

export const staggerChild: Variants = {
	initial: {
		opacity: 0,
		y: 15,
	},
	animate: {
		opacity: 1,
		y: 0,
		transition: TRANSITION,
	},
};
