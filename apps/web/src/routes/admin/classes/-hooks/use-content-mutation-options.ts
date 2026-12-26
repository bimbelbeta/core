import { useQueryClient } from "@tanstack/react-query";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";

/** The save and delete behaviour shared by the notes and video editors of a lesson. */
export function useContentMutationOptions() {
	const queryClient = useQueryClient();
	const refreshContent = () => queryClient.invalidateQueries({ queryKey: orpc.subject.key() });

	return {
		saveOptions: { meta: saveStatusMeta, onSuccess: refreshContent },
		deleteOptions: { onSuccess: refreshContent },
	};
}
