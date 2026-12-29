import { InfoIcon, KeyIcon } from "@phosphor-icons/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { AdminFieldRow, AdminFormShell, AdminSection } from "@/components/admin/admin-page";
import { adminStatusLabel } from "@/components/admin/admin-status-labels";
import {
	AdminTable,
	AdminTableBody,
	AdminTableCell,
	AdminTableHead,
	AdminTableHeader,
	AdminTableRoot,
	AdminTableRow,
} from "@/components/admin/admin-table";
import { ErrorState } from "@/components/shared/error-state";
import { ActionError } from "@/components/ui/action-error";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Copyable } from "@/components/ui/copyable";
import { DateTimePicker } from "@/components/ui/date-picker";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NumberInput } from "@/components/ui/number-input";
import { Switch } from "@/components/ui/switch";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

export function AccessCodeSection({ tryoutId }: { tryoutId: number }) {
	const queryClient = useQueryClient();
	const [label, setLabel] = useState("");
	const [code, setCode] = useState("");
	const [maxUses, setMaxUses] = useState<number | null>(null);
	const [maxUsesError, setMaxUsesError] = useState<string>();
	const [expiresAt, setExpiresAt] = useState<Date | null>(null);

	const accessCodesQuery = useQuery(
		orpc.admin.tryout.listAccessCodes.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const createAccessCodeMutation = useMutation(
		orpc.admin.tryout.createAccessCode.mutationOptions({
			onSuccess: async () => {
				await queryClient.invalidateQueries({
					queryKey: orpc.admin.tryout.listAccessCodes.queryKey({ input: { id: tryoutId } }),
				});
				setLabel("");
				setCode("");
				setMaxUses(null);
				setExpiresAt(null);
			},
		}),
	);

	const toggleAccessCodeMutation = useMutation(
		orpc.admin.tryout.updateAccessCodeStatus.mutationOptions({
			onSuccess: () =>
				queryClient.invalidateQueries({
					queryKey: orpc.admin.tryout.listAccessCodes.queryKey({ input: { id: tryoutId } }),
				}),
		}),
	);

	const handleCreate = () => {
		if (maxUses !== null && maxUses <= 0) {
			setMaxUsesError("Isi dengan angka minimal 1, atau kosongkan.");
			return;
		}

		createAccessCodeMutation.mutate({
			id: tryoutId,
			label: label.trim() || undefined,
			code: code.trim() || undefined,
			maxUses: maxUses ?? undefined,
			expiresAt: expiresAt?.toISOString(),
		});
	};

	return (
		<div className="space-y-8">
			<Alert variant="info">
				<InfoIcon />
				<AlertDescription>
					Kode akses belum berfungsi. Peserta tetap bisa memulai tryout tanpa kode, dan kode yang dibuat tidak
					diperiksa.
				</AlertDescription>
			</Alert>

			<AdminSection title="Buat kode akses">
				<AdminFormShell>
					<AdminFieldRow label="Label" htmlFor="access-code-label">
						<Input
							id="access-code-label"
							value={label}
							onChange={(event) => setLabel(event.target.value)}
							placeholder="Contoh: Gelombang 1"
						/>
					</AdminFieldRow>
					<AdminFieldRow label="Kode" htmlFor="access-code-value" hint="Kosongkan untuk dibuat otomatis.">
						<Input
							id="access-code-value"
							value={code}
							onChange={(event) => setCode(event.target.value.toUpperCase())}
							placeholder="Contoh: TRYOUT2026"
						/>
					</AdminFieldRow>
					<AdminFieldRow
						label="Maksimal penggunaan"
						htmlFor="access-code-max-uses"
						optional
						invalid={maxUsesError !== undefined}
					>
						<div className="flex flex-col gap-1.5">
							<NumberInput
								id="access-code-max-uses"
								min={1}
								value={maxUses}
								onValueChange={(value) => {
									setMaxUses(value);
									setMaxUsesError(undefined);
								}}
								placeholder="Tanpa batas"
							/>
							<FieldError errors={[maxUsesError]} />
						</div>
					</AdminFieldRow>
					<AdminFieldRow label="Kedaluwarsa" htmlFor="access-code-expires-at" optional>
						<DateTimePicker id="access-code-expires-at" value={expiresAt} onValueChange={setExpiresAt} />
					</AdminFieldRow>
					<div className="flex flex-wrap items-center justify-end gap-2">
						<ActionError error={createAccessCodeMutation.error} className="mr-auto" />
						<Button
							size="xs"
							isPending={createAccessCodeMutation.isPending}
							onClick={handleCreate}
							disabled={createAccessCodeMutation.isPending}
						>
							Buat kode akses
						</Button>
					</div>
				</AdminFormShell>
			</AdminSection>

			<AdminSection title="Daftar kode" description="Kode yang sudah dibuat untuk tryout ini.">
				{accessCodesQuery.isLoadingError ? (
					<AdminTableRoot>
						<ErrorState
							title="Kode akses gagal dimuat"
							error={accessCodesQuery.error}
							onRetry={accessCodesQuery.refetch}
						/>
					</AdminTableRoot>
				) : (
					<AdminTableRoot>
						<AdminTable>
							<AdminTableHeader>
								<AdminTableHead className="w-56">Kode</AdminTableHead>
								<AdminTableHead>Label</AdminTableHead>
								<AdminTableHead className="w-32">Penggunaan</AdminTableHead>
								<AdminTableHead className="w-44">Kedaluwarsa</AdminTableHead>
								<AdminTableHead className="w-28 text-right">Status</AdminTableHead>
							</AdminTableHeader>
							<AdminTableBody
								columns={5}
								isLoading={accessCodesQuery.isPending}
								isEmpty={accessCodesQuery.data?.length === 0}
								emptyIcon={<KeyIcon />}
								emptyMessage="Belum ada kode akses"
								emptyDescription="Kode akses yang dibuat akan muncul di sini."
							>
								{accessCodesQuery.data?.map((accessCodeItem) => (
									<AdminTableRow key={accessCodeItem.id}>
										<AdminTableCell>
											<Copyable value={accessCodeItem.codePreview}>
												<span className="text-meta font-mono tabular-nums">{accessCodeItem.codePreview}</span>
											</Copyable>
										</AdminTableCell>
										<AdminTableCell>
											<span className="block max-w-xs truncate" title={accessCodeItem.label ?? undefined}>
												{accessCodeItem.label || "Tanpa label"}
											</span>
											{toggleAccessCodeMutation.variables?.accessCodeId === accessCodeItem.id && (
												<ActionError error={toggleAccessCodeMutation.error} />
											)}
										</AdminTableCell>
										<AdminTableCell variant="muted">
											{formatCount(accessCodeItem.usedCount)}
											{accessCodeItem.maxUses ? ` / ${formatCount(accessCodeItem.maxUses)}` : ""}
										</AdminTableCell>
										<AdminTableCell variant="muted" className="whitespace-nowrap">
											{accessCodeItem.expiresAt ? formatDateTime(accessCodeItem.expiresAt) : "—"}
										</AdminTableCell>
										<AdminTableCell className="text-right">
											<div className="flex items-center justify-end gap-2">
												<span className="text-muted-foreground w-14 shrink-0 text-right text-xs whitespace-nowrap">
													{adminStatusLabel(accessCodeItem.isActive ? "active" : "inactive")}
												</span>
												<Switch
													aria-label={`Aktifkan kode akses ${accessCodeItem.label ?? accessCodeItem.codePreview}`}
													checked={accessCodeItem.isActive}
													onCheckedChange={(checked) => {
														toggleAccessCodeMutation.mutate({
															id: tryoutId,
															accessCodeId: accessCodeItem.id,
															isActive: checked,
														});
													}}
													disabled={toggleAccessCodeMutation.isPending}
												/>
											</div>
										</AdminTableCell>
									</AdminTableRow>
								))}
							</AdminTableBody>
						</AdminTable>
					</AdminTableRoot>
				)}
			</AdminSection>
		</div>
	);
}
