import { CalendarBlankIcon, PencilSimpleIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type } from "arktype";
import { useState } from "react";
import type { ReactNode } from "react";
import { AdminDeleteConfirm, AdminRowActions, AdminRowDeleteItem } from "@/components/admin/admin-row-actions";
import {
	AdminTable,
	AdminTableActionsCell,
	AdminTableActionsHead,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ActionError } from "@/components/ui/action-error";
import { Button } from "@/components/ui/button";
import { Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { modalFormSurface } from "@/components/ui/surfaces";
import { useDone } from "@/components/ui/use-done";
import { useAppForm } from "@/hooks/use-app-form";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

const metrics = [
	{ key: "averageGrade", label: "Rata-rata nilai", placeholder: "650" },
	{ key: "passingGrade", label: "Passing grade", placeholder: "700" },
	{ key: "applicantCount", label: "Peminat", placeholder: "1.200" },
	{ key: "passedCount", label: "Diterima", placeholder: "80" },
] as const;

const yearFormat = { useGrouping: false, maximumFractionDigits: 0 };
const wholeNumberFormat = { maximumFractionDigits: 0 };

const metricSchema = type("number.integer >= 0 | null").configure({ message: "Isi angka bulat, minimal 0" });

const yearlyDataSchema = type({
	year: type("number | null").narrow(
		(year, ctx) =>
			(year !== null && Number.isInteger(year) && year >= 1900 && year <= 2100) ||
			ctx.reject({ message: "Isi tahun antara 1900 dan 2100" }),
	),
	averageGrade: metricSchema,
	passingGrade: metricSchema,
	applicantCount: metricSchema,
	passedCount: metricSchema,
});

function useUniversityProgram(id: number) {
	return useQuery(orpc.admin.university.universityPrograms.find.queryOptions({ input: { id } }));
}

interface YearlyDataDialogProps {
	universityProgramId: number | null;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function YearlyDataDialog({ universityProgramId, open, onOpenChange }: YearlyDataDialogProps) {
	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent size="lg" aria-describedby={undefined}>
				{universityProgramId !== null && <YearlyDataContent universityProgramId={universityProgramId} />}
			</DialogContent>
		</Dialog>
	);
}

function YearlyDataContent({ universityProgramId }: { universityProgramId: number }) {
	const { data: program, isPending } = useUniversityProgram(universityProgramId);
	const [formYear, setFormYear] = useState<number | "new" | null>(null);
	const title = formYear === null ? "Data tahunan" : formYear === "new" ? "Tambah data tahunan" : "Edit data tahunan";

	return (
		<>
			<DialogHeader>
				<DialogTitle className="wrap-anywhere">
					{title} {program?.studyProgram.name}
					{isPending && <Skeleton className="ml-1.5 inline-block h-4 w-28 align-middle" />}
				</DialogTitle>
			</DialogHeader>
			{formYear === null ? (
				<YearlyDataList
					universityProgramId={universityProgramId}
					onAdd={() => setFormYear("new")}
					onEdit={setFormYear}
				/>
			) : (
				<YearlyDataForm
					universityProgramId={universityProgramId}
					year={formYear === "new" ? null : formYear}
					onClose={() => setFormYear(null)}
				/>
			)}
		</>
	);
}

interface YearlyDataListProps {
	universityProgramId: number;
	onAdd: () => void;
	onEdit: (year: number) => void;
}

function YearlyDataList({ universityProgramId, onAdd, onEdit }: YearlyDataListProps) {
	const queryClient = useQueryClient();
	const { data: program, isLoadingError, error, refetch } = useUniversityProgram(universityProgramId);
	const [deletingYear, setDeletingYear] = useState<number | null>(null);
	const isEmpty = program?.yearlyData.length === 0;

	const deleteYearlyData = useMutation(
		orpc.admin.university.universityPrograms.removeYearlyData.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				setDeletingYear(null);
			},
		}),
	);

	return (
		<>
			<DialogBody variant="plain">
				<AdminTableRoot>
					<AdminTable>
						<AdminTableHeader>
							<AdminTableHead>Tahun</AdminTableHead>
							{metrics.map(({ key, label }) => (
								<AdminTableHead key={key} className="hidden text-right sm:table-cell">
									{label}
								</AdminTableHead>
							))}
							<AdminTableActionsHead />
						</AdminTableHeader>
						<AdminTableBody
							isError={isLoadingError}
							error={error}
							onRetry={refetch}
							isEmpty={isEmpty}
							emptyMessage="Belum ada data tahunan"
							emptyDescription="Nilai, peminat, dan jumlah diterima per tahun akan tampil di sini."
							emptyIcon={<CalendarBlankIcon />}
							emptyAction={
								<Button size="xs" onClick={onAdd}>
									Tambah data tahunan
								</Button>
							}
							columns={metrics.length + 2}
						>
							{program
								? program.yearlyData.map((yearlyData) => (
										<YearlyDataRow
											key={yearlyData.year}
											yearlyData={yearlyData}
											actions={
												<AdminRowActions label={`Aksi data tahun ${yearlyData.year}`}>
													<DropdownMenuItem onSelect={() => onEdit(yearlyData.year)}>
														<PencilSimpleIcon className="size-4" /> Edit data tahunan
													</DropdownMenuItem>
													<AdminRowDeleteItem onSelect={() => setDeletingYear(yearlyData.year)}>
														Hapus data tahunan
													</AdminRowDeleteItem>
												</AdminRowActions>
											}
										/>
									))
								: ["first", "second", "third"].map((key) => <YearlyDataRow key={key} />)}
						</AdminTableBody>
					</AdminTable>
				</AdminTableRoot>
			</DialogBody>
			{!isEmpty && !isLoadingError && (
				<DialogFooter>
					<Button size="xs" disabled={!program} onClick={onAdd}>
						Tambah data tahunan
					</Button>
				</DialogFooter>
			)}
			<AdminDeleteConfirm
				open={Boolean(program && deletingYear !== null)}
				onOpenChange={(open) => {
					if (!open) setDeletingYear(null);
				}}
				title={deletingYear !== null ? `Hapus data tahun ${deletingYear}?` : "Hapus data tahunan?"}
				description={
					program && deletingYear !== null
						? `Data tahun ${deletingYear} akan dihapus dari ${program.studyProgram.name}. Kamu tidak dapat membatalkan tindakan ini.`
						: "Data tahunan akan dihapus permanen."
				}
				confirmLabel="Hapus data tahunan"
				onConfirm={async () => {
					if (deletingYear !== null) {
						await deleteYearlyData.mutateAsync({ id: universityProgramId, year: deletingYear });
					}
				}}
			/>
		</>
	);
}

interface YearlyDataRowProps {
	yearlyData?: { year: number } & Record<(typeof metrics)[number]["key"], number | null>;
	actions?: ReactNode;
}

function YearlyDataRow({ yearlyData, actions }: YearlyDataRowProps) {
	const cells = metrics.map(({ key, label }) => {
		const value = yearlyData?.[key];
		return {
			key,
			label,
			value:
				value === undefined ? <Skeleton className="ml-auto h-4 w-10" /> : value === null ? "—" : formatCount(value),
		};
	});

	return (
		<AdminTableRow>
			<AdminTableCell>
				<div className="font-medium tabular-nums">{yearlyData?.year ?? <Skeleton className="h-4 w-10" />}</div>
				<dl className="text-meta mt-1 grid grid-cols-2 gap-x-6 gap-y-1 sm:hidden">
					{cells.map(({ key, label, value }) => (
						<div key={key} className="flex items-center justify-between gap-2">
							<dt className="text-muted-foreground">{label}</dt>
							<dd className="tabular-nums">{value}</dd>
						</div>
					))}
				</dl>
			</AdminTableCell>
			{cells.map(({ key, value }) => (
				<AdminTableCell key={key} className="hidden text-right sm:table-cell">
					<div className="tabular-nums">{value}</div>
				</AdminTableCell>
			))}
			<AdminTableActionsCell>{actions ?? <div className="h-8" />}</AdminTableActionsCell>
		</AdminTableRow>
	);
}

interface YearlyDataFormProps {
	universityProgramId: number;
	year: number | null;
	onClose: () => void;
}

function YearlyDataForm({ universityProgramId, year, onClose }: YearlyDataFormProps) {
	const queryClient = useQueryClient();
	const [isDone, showDone] = useDone();
	const { data: program } = useUniversityProgram(universityProgramId);
	const isEditing = year !== null;
	const current = program?.yearlyData.find((yearlyData) => yearlyData.year === year);

	const saveYearlyData = useMutation(
		orpc.admin.university.universityPrograms.upsert.mutationOptions({
			onSuccess: async (_, input) => {
				await queryClient.invalidateQueries({ queryKey: orpc.admin.university.key() });
				await showDone(`Data tahun ${input.year} ${isEditing ? "diperbarui" : "ditambahkan"}`);
				onClose();
			},
		}),
	);

	const defaultValues: typeof yearlyDataSchema.infer = {
		year,
		averageGrade: current?.averageGrade ?? null,
		passingGrade: current?.passingGrade ?? null,
		applicantCount: current?.applicantCount ?? null,
		passedCount: current?.passedCount ?? null,
	};

	const form = useAppForm({
		defaultValues,
		onSubmit: async ({ value }) => {
			if (value.year === null) return;
			await saveYearlyData.mutateAsync({
				id: universityProgramId,
				year: value.year,
				averageGrade: value.averageGrade ?? undefined,
				passingGrade: value.passingGrade ?? undefined,
				applicantCount: value.applicantCount ?? undefined,
				passedCount: value.passedCount ?? undefined,
			});
		},
		validators: {
			onChange: yearlyDataSchema,
		},
	});

	return (
		<form.AppForm>
			<form.Form className={modalFormSurface}>
				<DialogBody>
					<form.AppField
						name="year"
						validators={{
							onChange: ({ value }) =>
								!isEditing && program?.yearlyData.some((yearlyData) => yearlyData.year === value)
									? `Data tahun ${value} sudah ada. Isi tahun lain.`
									: undefined,
						}}
					>
						{(field) => <field.NumberField label="Tahun" format={yearFormat} disabled={isEditing} placeholder="2025" />}
					</form.AppField>
					{metrics.map(({ key, label, placeholder }) => (
						<form.AppField key={key} name={key}>
							{(field) => (
								<field.NumberField
									label={label}
									optional
									min={0}
									format={wholeNumberFormat}
									placeholder={placeholder}
								/>
							)}
						</form.AppField>
					))}
				</DialogBody>

				<DialogFooter>
					<ActionError error={saveYearlyData.error} />
					<Button type="button" size="xs" variant="outline" onClick={onClose}>
						Batal
					</Button>
					<form.SubmitButton isDone={isDone}>
						{isEditing ? "Simpan perubahan" : "Tambah data tahunan"}
					</form.SubmitButton>
				</DialogFooter>
			</form.Form>
		</form.AppForm>
	);
}
