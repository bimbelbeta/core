import { useRouteContext } from "@tanstack/react-router";
import { useState } from "react";
import { getInitials } from "@/lib/formatter";

export function ProfileAvatar() {
	const { session } = useRouteContext({ from: "/_authenticated" });
	const [failedImageUrl, setFailedImageUrl] = useState<string | null>(null);
	const name = session?.user.name ?? "";
	const image = session?.user.image;
	const showImage = Boolean(image) && image !== failedImageUrl;

	return (
		<div className="bg-secondary-800 flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-3 border-white text-3xl font-bold text-white">
			{showImage && image ? (
				<img
					src={image}
					alt={`Foto profil ${name}`}
					referrerPolicy="no-referrer"
					onError={() => setFailedImageUrl(image)}
					className="size-full object-cover"
				/>
			) : (
				getInitials(name) || "U"
			)}
		</div>
	);
}
