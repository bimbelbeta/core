import { Typography } from "@/components/ui/typography";

export function PracticeQuestionHeader({ content }: { content: string }) {
	return (
		<div className="bg-tertiary-200 relative overflow-hidden">
			{/* Ellipse background (dekoratif): center vertically, stick to the right, with some overflow */}
			<div className="bg-tertiary-400 absolute top-1/2 -right-12.5 z-0 size-45 -translate-y-1/2 rounded-full" />

			{/* Main content (penentu height) */}
			<div className="relative z-10 flex items-center gap-6 px-6 py-4">
				<Typography variant="title">{content}</Typography>
			</div>
		</div>
	);
}
