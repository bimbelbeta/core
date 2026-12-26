import { GraduationCapIcon } from "@phosphor-icons/react";
import type { ComponentProps } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function UniversityLogo({
	logo,
	...props
}: { logo: string | null } & Pick<ComponentProps<typeof Avatar>, "className" | "onLoadingStatusChange">) {
	return (
		<Avatar variant="logo" {...props}>
			{logo && <AvatarImage src={logo} alt="" referrerPolicy="no-referrer" className="object-contain" />}
			<AvatarFallback variant="logo">
				<GraduationCapIcon aria-hidden className="size-1/2" />
			</AvatarFallback>
		</Avatar>
	);
}
