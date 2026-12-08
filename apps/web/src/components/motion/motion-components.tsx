import * as m from "motion/react-m";

export function MotionFloat({
	children,
	className = "",
	delay = 0,
}: {
	children: React.ReactNode;
	className?: string;
	delay?: number;
}) {
	return (
		<m.div
			initial={{ opacity: 0, y: 0 }}
			animate={{ opacity: 1, y: -6 }}
			transition={{ duration: 0.35, ease: [0.23, 1, 0.32, 1], delay }}
			className={className}
		>
			{children}
		</m.div>
	);
}
