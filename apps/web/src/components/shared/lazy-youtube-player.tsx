import { lazy, Suspense } from "react";
import type { ComponentProps } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import type YouTubePlayer from "./youtube-player";

const YouTubePlayerLazy = lazy(() => import("./youtube-player"));

export const prefetchYouTubePlayer = () => {
	void import("./youtube-player");
};

export function LazyYouTubePlayer(props: ComponentProps<typeof YouTubePlayer>) {
	return (
		<Suspense fallback={<Skeleton className="aspect-video w-full" />}>
			<YouTubePlayerLazy {...props} />
		</Suspense>
	);
}
