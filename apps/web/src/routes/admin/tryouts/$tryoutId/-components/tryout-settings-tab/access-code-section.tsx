import { KeyIcon } from "@phosphor-icons/react";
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
import { Button } from "@/components/ui/button";
import { Copyable } from "@/components/ui/copyable";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { Typography } from "@/components/ui/typography";
import { formatDateTime } from "@/lib/format-date";
import { formatCount } from "@/lib/formatter";
import { orpc } from "@/lib/orpc";

export function AccessCodeSection({ tryoutId }: { tryoutId: number }) {
	const queryClient = useQueryClient();
	const [label, setLabel] = useState("");
	const [code, setCode] = useState("");
	const [maxUses, setMaxUses] = useState("");
	const [expiresAt, setExpiresAt] = useState("");

	const accessCodesQuery = useQuery(
		orpc.admin.tryout.listAccessCodes.queryOptions({
			input: { id: tryoutId },
		}),
	);

	const createAccessCodeMutation = useMutation(
		orpc.admin.tryout.createAccessCode.mutationOptions({
			onSuccess: (data) => {
				toast.success(`Kode akses berhasil dibuat: ${data.code}`);
				setLabel("");
				setCode("");
				setMaxUses("");
				setExpiresAt("");
				void queryClient.invalidateQueries({
					queryKey: orpc.admin.tryout.listAccessCodes.queryKey({ input: { id: tryoutId } }),
				});
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	const toggleAccessCodeMutation = useMutation(
		orpc.admin.tryout.updateAccessCodeStatus.mutationOptions({
			onSuccess: () => {
				void queryClient.invalidateQueries({
					queryKey: orpc.admin.tryout.listAccessCodes.queryKey({ input: { id: tryoutId } }),
				});
			},
			onError: (error) => {
				toast.error(error.message);
			},
		}),
	);

	const handleCreate = () => {
		const parsedMaxUses = maxUses.trim() ? Number(maxUses) : undefined;

		if (parsedMaxUses !== undefined && (Number.isNaN(parsedMaxUses) || parsedMaxUses <= 0)) {
			toast.error("Masukkan angka lebih dari 0 untuk maksimal penggunaan.");
			return;
		}

		createAccessCodeMutation.mutate({
			id: tryoutId,
			label: label.trim() || undefined,
			code: code.trim() || undefined,
			maxUses: parsedMaxUses,
			expiresAt: expiresAt || undefined,
		});
	};

	return (
		<div className="space-y-8">
			<AdminSection title="Buat kode akses" description="Kode akses membuka tryout tanpa bukti pembayaran.">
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
					<AdminFieldRow label="Maksimal penggunaan" htmlFor="access-code-max-uses" optional>
						<Input
							id="access-code-max-uses"
							type="number"
							min={1}
							value={maxUses}
							onChange={(event) => setMaxUses(event.target.value)}
							placeholder="Tanpa batas"
						/>
					</AdminFieldRow>
					<AdminFieldRow label="Kadaluarsa" htmlFor="access-code-expires-at" optional>
						<Input
							id="access-code-expires-at"
							type="datetime-local"
							value={expiresAt}
							onChange={(event) => setExpiresAt(event.target.value)}
						/>
					</AdminFieldRow>
					<div className="flex items-center justify-end gap-1">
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
				{accessCodesQuery.isPending ? (
					<Typography variant="body" tone="muted">
						Memuat kode akses...
					</Typography>
				) : accessCodesQuery.isLoadingError ? (
					<AdminTableRoot>
						<ErrorState
							title="Kode akses gagal dimuat"
							error={accessCodesQuery.error}
							onRetry={accessCodesQuery.refetch}
						/>
					</AdminTableRoot>
				) : accessCodesQuery.data && accessCodesQuery.data.length > 0 ? (
					<AdminTableRoot>
						<AdminTable>
							<AdminTableHeader>
								<AdminTableHead className="w-56">Kode</AdminTableHead>
								<AdminTableHead>Label</AdminTableHead>
								<AdminTableHead className="w-32">Penggunaan</AdminTableHead>
								<AdminTableHead className="w-44">Kadaluarsa</AdminTableHead>
								<AdminTableHead className="w-28 text-right">Status</AdminTableHead>
							</AdminTableHeader>
							<AdminTableBody columns={5}>
								{accessCodesQuery.data.map((accessCodeItem) => (
									<AdminTableRow key={accessCodeItem.id}>
										<AdminTableCell>
											<Copyable value={accessCodeItem.codePreview}>
												<span className="text-meta font-mono tabular-nums">{accessCodeItem.codePreview}</span>
											</Copyable>
										</AdminTableCell>
										<AdminTableCell>{accessCodeItem.label || "Tanpa label"}</AdminTableCell>
										<AdminTableCell variant="muted">
											{formatCount(accessCodeItem.usedCount)}
											{accessCodeItem.maxUses ? ` / ${accessCodeItem.maxUses}` : ""}
										</AdminTableCell>
										<AdminTableCell variant="muted">
											{accessCodeItem.expiresAt ? formatDateTime(accessCodeItem.expiresAt) : "—"}
										</AdminTableCell>
										<AdminTableCell className="text-right">
											<div className="flex items-center justify-end gap-2">
												<span className="text-muted-foreground text-xs">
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
				) : (
					<AdminTableRoot>
						<Empty className="min-h-40">
							<EmptyHeader>
								<EmptyMedia variant="icon">
									<KeyIcon />
								</EmptyMedia>
								<EmptyTitle>Belum ada kode akses</EmptyTitle>
								<EmptyDescription>Kode akses yang dibuat akan muncul di sini.</EmptyDescription>
							</EmptyHeader>
						</Empty>
					</AdminTableRoot>
				)}
			</AdminSection>
		</div>
	);
}
