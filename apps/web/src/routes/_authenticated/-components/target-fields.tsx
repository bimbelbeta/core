import { useQuery } from "@tanstack/react-query";
import { InlineError } from "@/components/shared/error-state";
import { FieldError } from "@/components/ui/field";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Typography } from "@/components/ui/typography";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

export function UniversityField({
	name,
	value,
	onChange,
}: {
	name: string;
	value: number | null;
	onChange: (value: number) => void;
}) {
	const {
		data: universities,
		isPending,
		isLoadingError,
		refetch,
	} = useQuery(orpc.university.list.queryOptions({ input: { limit: 100 } }));

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={name}>
				Target universitas
				{isPending && <Spinner className="inline size-3" />}
			</Label>
			<Select
				value={(universities && value?.toString()) ?? ""}
				onValueChange={(next) => onChange(Number.parseInt(next, 10))}
				disabled={!universities?.items.length}
			>
				<SelectTrigger id={name} className="w-full">
					<SelectValue placeholder="Pilih universitas" />
				</SelectTrigger>
				<SelectContent search={{ placeholder: "Cari universitas", empty: "Universitas tidak ditemukan." }}>
					{universities?.items.map((university) => (
						<SelectItem
							key={university.id}
							value={university.id.toString()}
							description={university.location ?? undefined}
						>
							{university.name}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			{isLoadingError && <InlineError title="Daftar universitas gagal dimuat" onRetry={refetch} />}
			{universities?.items.length === 0 && (
				<Typography variant="caption" tone="destructive">
					Belum ada daftar universitas. Coba muat ulang halaman nanti.
				</Typography>
			)}
		</div>
	);
}

export function StudyProgramField({
	universityId,
	name,
	value,
	onChange,
	errors = [],
}: {
	universityId: number | null;
	name: string;
	value: number | null;
	onChange: (value: number) => void;
	errors?: readonly unknown[];
}) {
	const {
		data: studyPrograms,
		isFetching,
		isLoadingError,
		refetch,
	} = useQuery(
		orpc.university.listProgramsByUniversity.queryOptions({
			input: { universityId: universityId ?? 0 },
			enabled: universityId !== null,
		}),
	);

	return (
		<div className="flex flex-col gap-2">
			<Label htmlFor={name}>
				Target program studi
				{isFetching && <Spinner className="inline size-3" />}
			</Label>
			<Select
				value={(studyPrograms && value?.toString()) ?? ""}
				onValueChange={(val) => onChange(Number.parseInt(val, 10))}
				disabled={isFetching || !studyPrograms?.items}
			>
				<SelectTrigger id={name} className="w-full">
					<SelectValue placeholder={universityId === null ? "Pilih universitas dulu" : "Pilih program studi"} />
				</SelectTrigger>
				<SelectContent search={{ placeholder: "Cari program studi", empty: "Program studi tidak ditemukan." }}>
					{studyPrograms?.items?.map((program) => (
						<SelectItem
							key={program.id}
							value={program.id.toString()}
							description={`Passing grade ${formatCount(program.averageScore)}`}
						>
							{program.name}
						</SelectItem>
					))}
				</SelectContent>
			</Select>
			{isLoadingError && <InlineError title="Daftar program studi gagal dimuat" onRetry={refetch} />}
			{studyPrograms?.items && studyPrograms.items.length < 1 && (
				<Typography variant="caption" tone="destructive">
					Belum ada daftar program studi untuk universitas ini. Pilih universitas lain atau coba lagi nanti.
				</Typography>
			)}
			<FieldError errors={errors} />
		</div>
	);
}
