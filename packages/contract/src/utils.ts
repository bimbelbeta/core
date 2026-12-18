export function generateSlug(name: string): string {
	return name
		.toLowerCase()
		.trim()
		.replaceAll(/\s+/g, "-")
		.replaceAll(/[^\w-]+/g, "");
}
