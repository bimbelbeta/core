import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Typography } from "@/components/ui/typography";

export function AnswerCollapsible({
	children,
	title = "Jawaban",
	defaultOpen = false,
}: {
	children: React.ReactNode;
	title?: string;
	defaultOpen?: boolean;
}) {
	return (
		<Collapsible defaultOpen={defaultOpen}>
			<CollapsibleTrigger className="group flex items-center">
				<Typography weight="medium" variant="body" as="span">
					{title}
				</Typography>
				<EyeIcon className="hidden size-4 group-data-open:block" />
				<EyeSlashIcon className="size-4 group-data-open:hidden" />
			</CollapsibleTrigger>
			<CollapsibleContent>
				<div className="pt-2">{children}</div>
			</CollapsibleContent>
		</Collapsible>
	);
}
