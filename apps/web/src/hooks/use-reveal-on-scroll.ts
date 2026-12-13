import { type RefObject, useEffect } from "react";

export function useRevealOnScroll(rootRef: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;

		const observer = new IntersectionObserver(
			(entries) => {
				for (const entry of entries) {
					if (!entry.isIntersecting) continue;
					entry.target.setAttribute("data-revealed", "");
					observer.unobserve(entry.target);
				}
			},
			{ rootMargin: "0px 0px -10% 0px" },
		);

		for (const target of root.querySelectorAll("[data-reveal]")) observer.observe(target);

		return () => observer.disconnect();
	}, [rootRef]);
}
