import { useQuery } from "@tanstack/react-query";
import { notFound } from "@tanstack/react-router";
import Loader from "@/components/shared/loader";
import TiptapSimpleEditor from "@/components/tiptap/tiptap-simple-editor";
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
	AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FieldError } from "@/components/ui/field";
import { Typography } from "@/components/ui/typography";
import { useFieldContext } from "@/lib/form-context";
import { type BodyOutputs, orpc } from "@/lib/orpc";
import { parseRouteParamToNumber } from "@/lib/tanstack-router-utils";

interface AdminContentDeleteDialogProps {
	triggerLabel: string;
	title: string;
	description: string;
	confirmLabel: string;
	onConfirm: () => Promise<unknown>;
}

export function AdminContentDeleteDialog({
	triggerLabel,
	title,
	description,
	confirmLabel,
	onConfirm,
}: AdminContentDeleteDialogProps) {
	return (
		<AlertDialog>
			<AlertDialogTrigger render={<Button variant="destructive" size="xs" />}>{triggerLabel}</AlertDialogTrigger>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{title}</AlertDialogTitle>
					<AlertDialogDescription>{description}</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel size="xs">Batal</AlertDialogCancel>
					<AlertDialogAction size="xs" variant="destructive" action={onConfirm}>
						{confirmLabel}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}

interface AdminContentEditorHeaderProps {
	title: string;
	children: React.ReactNode;
}

export function AdminContentEditorHeader({ title, children }: AdminContentEditorHeaderProps) {
	return (
		<div className="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
			<Typography variant="subtitle4">{title}</Typography>
			<div className="flex items-center gap-2">{children}</div>
		</div>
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

	if (content.isError) {
		return <Typography tone="destructive">Error: {content.error.message}</Typography>;
	}

	if (!content.data) throw notFound();

	return <>{children(contentId, content.data)}</>;
}
