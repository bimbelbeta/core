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

export function AdminBreadcrumb() {
	const matches = useMatches();
	const allParams: Record<string, string> = {};
	for (const match of matches) {
		Object.assign(allParams, match.params);
	}
	const resolve = (value: string) => value.replaceAll(/\$(\w+)/g, (_, key) => allParams[key] ?? value);

	const items = matches
		.filter((match) => match.staticData?.breadcrumb)
		.flatMap((match) => {
			const staticData = match.staticData;
			const leaf = { label: resolve(staticData.breadcrumb!), to: resolve(match.pathname) };
			const parents = [
				...(staticData.breadcrumbParents ?? []),
				...(staticData.breadcrumbParent ? [staticData.breadcrumbParent] : []),
			];
			return [...parents.map((parent) => ({ label: resolve(parent.label), to: resolve(parent.to) })), leaf];
		});

	if (items.length === 0) return null;

	return (
		<Breadcrumb>
			<BreadcrumbList className="flex-nowrap">
				{items.map((item, index) => {
					const isLast = index === items.length - 1;

					return (
						<Fragment key={item.to}>
							<BreadcrumbItem className={isLast ? "min-w-0" : "shrink-0"}>
								{isLast ? (
									<BreadcrumbPage className="min-w-0">
										<span className="block truncate">{item.label}</span>
									</BreadcrumbPage>
								) : (
									<BreadcrumbLink render={<Link to={item.to} />}>{item.label}</BreadcrumbLink>
								)}
							</BreadcrumbItem>
							{!isLast && <BreadcrumbSeparator className="shrink-0" />}
						</Fragment>
					);
				})}
			</BreadcrumbList>
		</Breadcrumb>
	);
}
