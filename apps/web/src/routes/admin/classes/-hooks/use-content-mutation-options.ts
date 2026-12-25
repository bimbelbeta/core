import { useQueryClient } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { getErrorMessage } from "@/lib/error-message";
import { orpc } from "@/lib/orpc";
import { saveStatusMeta } from "@/lib/save-status";

function onError(error: Error) {
	toast.error(getErrorMessage(error));
}

/** The save and delete behaviour shared by the notes and video editors of a lesson. */
export function useContentMutationOptions() {
	const queryClient = useQueryClient();
	const refreshContent = () => queryClient.invalidateQueries({ queryKey: orpc.subject.key() });

	return {
		saveOptions: { meta: saveStatusMeta, onSuccess: refreshContent, onError },
		deleteOptions: {
			onSuccess: ({ message }: { message: string }) => {
				toast.success(message);
				void refreshContent();
			},
			onError,
		},
	};
}
