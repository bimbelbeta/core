import { domMax, LazyMotion, MotionConfig } from "motion/react";

export function MotionProvider(props: { children: React.ReactNode }) {
	return (
		<MotionConfig reducedMotion="user">
			<LazyMotion features={domMax}>{props.children}</LazyMotion>
		</MotionConfig>
	);
}
