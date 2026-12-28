import { SimilarQuestionTextSchema } from "@bimbelbeta/contract/common/question";
import { keepPreviousData, skipToken, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Item, ItemContent, ItemTitle } from "@/components/ui/item";
import { useDebounceValue } from "@/hooks/use-debounce-value";
import { extractTextFromTiptap } from "@/lib/content-text";
import { orpc } from "@/lib/orpc";

/** Shows nothing while there is nothing similar, including when the check fails: it is only a hint. */
export function SimilarQuestionsNotice({ content, questionId }: { content: unknown; questionId?: number }) {
	const text = useDebounceValue(extractTextFromTiptap(content));
	const canCompare = SimilarQuestionTextSchema.allows(text);
	const { data } = useQuery(
		orpc.admin.tryout.questions.listSimilar.queryOptions({
			input: canCompare ? { text, excludeId: questionId } : skipToken,
			placeholderData: canCompare ? keepPreviousData : undefined,
			// Never refetched in the background, where a failure would show the global error toast,
			// and never cached, so a question saved a moment ago is found by the next draft.
			staleTime: Infinity,
			gcTime: 0,
			retry: false,
		}),
	);

	if (!data || data.items.length === 0) return null;

	return (
		<Item variant="warning" size="sm">
			<ItemContent className="min-w-0">
				<ItemTitle>Cek dulu, ada soal yang mirip</ItemTitle>
				<ul className="flex flex-col gap-1">
					{data.items.map((item) => (
						<li key={item.id}>
							<Link
								to="/admin/questions/$questionId"
								params={{ questionId: item.id.toString() }}
								target="_blank"
								className="focus-visible:ring-ring/50 decoration-foreground/30 hover:decoration-foreground line-clamp-2 rounded-sm underline underline-offset-4 outline-none focus-visible:ring-2"
							>
								<span className="font-medium tabular-nums">#{item.id}</span> {item.preview}
							</Link>
						</li>
					))}
				</ul>
			</ItemContent>
		</Item>
	);
}
