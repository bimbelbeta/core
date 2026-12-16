import { type RefObject, useEffect } from "react";

export function useRevealOnScroll(rootRef: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;

		const targets = root.querySelectorAll("[data-reveal]");
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
			for (const target of targets) target.setAttribute("data-revealed", "");
			return;
		}

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.setAttribute("data-revealed", "");
					observer.unobserve(entry.target);
				}
			},
			{ rootMargin: "0px 0px -4% 0px", threshold: 0.05 },
		);

		for (const target of targets) observer.observe(target);

		return () => observer.disconnect();
	}, [rootRef]);
}
