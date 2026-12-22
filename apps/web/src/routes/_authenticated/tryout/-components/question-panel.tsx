import { TiptapRenderer } from "@/components/tiptap/tiptap-renderer";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { useTryoutStore } from "../-hooks/use-tryout-store";

export function QuestionPanel() {
	const currentQuestion = useTryoutStore((state) => state.currentQuestion);
	const isComplexQuestion = currentQuestion?.type === "multiple_choice_complex";

	return (
		<div
			className={cn(
				"flex h-full min-h-0 flex-col overflow-hidden",
				isComplexQuestion ? "border-b pb-4" : "max-lg:border-b max-lg:pb-4 lg:border-r lg:pr-4",
			)}
		>
			<div key={currentQuestion?.id} className="enter-fade flex-1 overflow-y-auto">
				{currentQuestion ? (
					<TiptapRenderer content={currentQuestion.content} />
				) : (
					<div className="space-y-3 py-1">
						<Skeleton className="h-5 w-full" />
						<Skeleton className="h-5 w-11/12" />
						<Skeleton className="h-5 w-4/5" />
						<Skeleton className="h-5 w-2/3" />
					</div>
				)}
			</div>
		</div>
	);
}
