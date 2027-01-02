import { useState } from "react";
import YouTube from "react-youtube";

export default function YouTubePlayer({ videoId }: { videoId: string }) {
	const [isPlayerReady, setIsPlayerReady] = useState(false);

	const opts = {
		width: "100%",
		playerVars: {
			autoplay: 0,
			controls: 1,
			modestbranding: 0,
			rel: 0,
		},
	};

	return (
		<div className="relative aspect-video h-full w-full overflow-hidden rounded-xl">
			<div
				className={`absolute inset-0 z-10 flex items-center justify-center transition-opacity duration-200 ease-(--ease-out) motion-reduce:transition-none ${
					isPlayerReady ? "pointer-events-none opacity-0" : "opacity-100"
				}`}
				aria-hidden={isPlayerReady}
			>
				<div className="bg-muted aspect-video h-full w-full animate-pulse rounded-xl motion-reduce:animate-none" />
			</div>
			<div
				className={`absolute inset-0 transition-opacity duration-200 ease-(--ease-out) motion-reduce:transition-none ${isPlayerReady ? "opacity-100" : "pointer-events-none opacity-0"}`}
			>
				<YouTube
					videoId={videoId}
					opts={opts}
					className="h-full w-full"
					iframeClassName="w-full h-full aspect-video rounded-xl"
					onReady={() => setIsPlayerReady(true)}
					onError={() => setIsPlayerReady(true)}
				/>
			</div>
		</div>
	);
}
