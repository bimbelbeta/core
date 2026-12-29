import { Link, useMatches } from "@tanstack/react-router";
import { Fragment } from "react";
import {
	Breadcrumb,
	BreadcrumbItem,
	BreadcrumbLink,
	BreadcrumbList,
	BreadcrumbPage,
	BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { cn } from "@/lib/utils";

export function AdminBreadcrumb() {
	const matches = useMatches();
	const allParams: Record<string, string> = {};
	for (const match of matches) {
		Object.assign(allParams, match.params);
	}
	const resolve = (value: string) => value.replaceAll(/\$(\w+)/g, (_: string, key: string) => allParams[key] ?? value);

	const items = matches.flatMap((match) => {
		const staticData = match.staticData;
		if (!staticData?.breadcrumb) return [];
		const leaf = { label: resolve(staticData.breadcrumb), to: resolve(match.pathname) };
		const parents = [
			...(staticData.breadcrumbParents ?? []),
			...(staticData.breadcrumbParent ? [staticData.breadcrumbParent] : []),
		];
		return [...parents.map((parent) => ({ label: resolve(parent.label), to: resolve(parent.to) })), leaf];
	});

	if (items.length === 0) return null;

	return (
		<Breadcrumb className="min-w-0">
			<BreadcrumbList className="flex-nowrap">
				{items.map((item, index) => {
					const isLast = index === items.length - 1;
					const phoneHidden = index < items.length - 2 && "max-sm:hidden";

					return (
						<Fragment key={item.to}>
							<BreadcrumbItem className={cn(isLast ? "min-w-0" : "shrink-0", phoneHidden)}>
								{isLast ? (
									<BreadcrumbPage className="min-w-0">
										<span className="block truncate">{item.label}</span>
									</BreadcrumbPage>
								) : (
									<BreadcrumbLink render={<Link to={item.to} />}>{item.label}</BreadcrumbLink>
								)}
							</BreadcrumbItem>
							{!isLast && <BreadcrumbSeparator className={cn("shrink-0", phoneHidden)} />}
						</Fragment>
					);
				})}
			</BreadcrumbList>
		</Breadcrumb>
	);
}
