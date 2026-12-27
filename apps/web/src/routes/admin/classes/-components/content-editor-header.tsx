import { useQuery } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import { AdminDeleteConfirm } from "@/components/admin/admin-row-actions";
import { ErrorState } from "@/components/shared/error-state";
import Loader from "@/components/shared/loader";
import TiptapSimpleEditor from "@/components/tiptap/tiptap-simple-editor";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { useFieldContext } from "@/lib/form-context";
import { orpc } from "@/lib/orpc";
import type { BodyOutputs } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

interface AdminContentDeleteDialogProps {
	triggerLabel: string;
	title: string;
	description: string;
	confirmLabel: string;
	onConfirm: () => Promise<void>;
}

export function AdminContentDeleteDialog({
	triggerLabel,
	title,
	description,
	confirmLabel,
	onConfirm,
}: AdminContentDeleteDialogProps) {
	return (
		<AdminDeleteConfirm
			trigger={
				<Button variant="ghost-destructive" size="xs">
					{triggerLabel}
				</Button>
			}
			title={title}
			description={description}
			confirmLabel={confirmLabel}
			onConfirm={onConfirm}
		/>
	);
}

export function AdminContentEditorActions({ children }: { children: React.ReactNode }) {
	return <div className="flex items-center justify-end gap-2">{children}</div>;
}

export function AdminContentFormActions({
	deletion,
	isSaving,
	onSave,
}: {
	deletion: Omit<AdminContentDeleteDialogProps, "triggerLabel"> | false;
	isSaving: boolean;
	onSave: () => void;
}) {
	return (
		<AdminContentEditorActions>
			{deletion && <AdminContentDeleteDialog triggerLabel={deletion.confirmLabel} {...deletion} />}
			<Button isPending={isSaving} size="xs" onClick={onSave}>
				Simpan perubahan
			</Button>
		</AdminContentEditorActions>
	);
}

export function ContentEditorField({ label }: { label: string }) {
	const field = useFieldContext<Record<string, unknown>>();
	return (
		<div className="space-y-2">
			<TiptapSimpleEditor label={label} content={field.state.value} onChange={field.handleChange} />
			<FieldError errors={field.state.meta.errors} />
		</div>
	);
}

type AdminContentData = NonNullable<BodyOutputs["subject"]["findContent"]>;

export function AdminContentEditorLoader({
	rawContentId,
	children,
}: {
	rawContentId: string;
	children: (contentId: number, data: AdminContentData) => React.ReactNode;
}) {
	const contentId = parseRouteParamToNumber(rawContentId);
	const content = useQuery(
		orpc.subject.findContent.queryOptions({
			input: { contentId },
		}),
	);

	if (content.isPending) {
		return <Loader />;
	}

	if (content.isLoadingError) {
		return <ErrorState title="Konten gagal dimuat" error={content.error} onRetry={content.refetch} />;
	}

	if (!content.data) throw notFound();

	return <>{children(contentId, content.data)}</>;
}
