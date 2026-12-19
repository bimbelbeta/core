import type { RefObject } from "react";
import { useEffect } from "react";

const SUPPORTS_VIEW_TIMELINE = "(animation-timeline: view()) and (animation-range: entry)";

export function useRevealOnScroll(rootRef: RefObject<HTMLElement | null>) {
	useEffect(() => {
		const root = rootRef.current;
		if (!root) return;

		if (CSS.supports(SUPPORTS_VIEW_TIMELINE) || !window.matchMedia("(prefers-reduced-motion: no-preference)").matches) {
			return;
		}

		root.setAttribute("data-reveal-ready", "");
		const targets = root.querySelectorAll("[data-reveal]");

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

		for (const target of targets) {
			if (target.getBoundingClientRect().top < window.innerHeight) {
				target.setAttribute("data-revealed", "");
				continue;
			}
			observer.observe(target);
		}

		return () => {
			observer.disconnect();
			root.removeAttribute("data-reveal-ready");
		};
	}, [rootRef]);
}
