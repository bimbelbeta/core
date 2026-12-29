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
	return <div className="flex flex-wrap items-center justify-end gap-2">{children}</div>;
}

export function AdminContentFormActions({
	deletion,
	isSaving,
	isUploading = false,
	onSave,
}: {
	deletion: Omit<AdminContentDeleteDialogProps, "triggerLabel"> | false;
	isSaving: boolean;
	isUploading?: boolean;
	onSave: () => void;
}) {
	return (
		<AdminContentEditorActions>
			{isUploading && <span className="text-muted-foreground text-xs">Menunggu unggahan gambar...</span>}
			{deletion && <AdminContentDeleteDialog triggerLabel={deletion.confirmLabel} {...deletion} />}
			<Button isPending={isSaving} disabled={isUploading} size="xs" onClick={onSave}>
				Simpan perubahan
			</Button>
		</AdminContentEditorActions>
	);
}

export function ContentEditorField({
	label,
	onUploadingChange,
}: {
	label: string;
	onUploadingChange?: (isUploading: boolean) => void;
}) {
	const field = useFieldContext<Record<string, unknown>>();
	return (
		<div className="space-y-2">
			<TiptapSimpleEditor
				label={label}
				content={field.state.value}
				onChange={field.handleChange}
				onUploadingChange={onUploadingChange}
			/>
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
