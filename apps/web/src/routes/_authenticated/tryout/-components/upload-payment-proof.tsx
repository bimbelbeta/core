import { useUploadFile } from "@better-upload/client";
import { UploadSimpleIcon, XIcon } from "@phosphor-icons/react";
import { type CSSProperties, useState } from "react";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Typography } from "@/components/ui/typography";
import { getApiUrl } from "@/lib/orpc";
import { cn } from "@/lib/utils";

interface UploadPaymentProofProps {
	onUploadComplete?: (url: string) => void;
	onError?: (error: { message: string }) => void;
	onRemove?: () => void;
	disabled?: boolean;
}

export function UploadPaymentProof({ onUploadComplete, onError, onRemove, disabled = false }: UploadPaymentProofProps) {
	const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	const [error, setError] = useState<string | null>(null);

	const {
		upload,
		progress,
		isPending: isUploading,
		reset: resetUpload,
	} = useUploadFile({
		route: "tryout",
		api: `${getApiUrl()}/upload`,
		credentials: "include",
		onUploadComplete: ({ file }) => {
			setUploadedUrl(file.objectInfo.key);
			setError(null);
			onUploadComplete?.(file.objectInfo.key);
		},
		onError: (err) => {
			setError(err.message);
			setPreviewUrl(null);
			onError?.(err);
		},
	});
	const progressStyle: CSSProperties & Record<"--upload-progress", string> = {
		"--upload-progress": `${progress}`,
	};

	const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			const reader = new FileReader();
			reader.onload = () => {
				if (typeof reader.result === "string") {
					setPreviewUrl(reader.result);
				}
			};
			reader.readAsDataURL(file);
			setError(null);
			upload(file);
		}
		e.target.value = "";
	};

	const handleRemoveFile = () => {
		setUploadedUrl(null);
		setPreviewUrl(null);
		resetUpload();
		onRemove?.();
	};

	const isComplete = uploadedUrl && !isUploading;

	return (
		<div className="space-y-2">
			{!previewUrl ? (
				<label
					className={cn(
						"flex cursor-(--cursor-interactive) flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-6 transition-colors",
						"hover:border-primary hover:bg-muted/50",
						(isUploading || disabled) && "pointer-events-none opacity-50",
					)}
				>
					<UploadSimpleIcon className="text-muted-foreground size-8" />
					<span className="text-muted-foreground text-sm">Klik untuk memilih gambar atau drag & drop</span>
					<span className="text-muted-foreground text-xs">PNG, JPG, GIF (maks 2MB)</span>
					<input
						type="file"
						accept="image/*"
						className="hidden"
						onChange={handleFileSelect}
						disabled={isUploading || disabled}
					/>
				</label>
			) : (
				<div className="relative">
					<div className="relative overflow-hidden rounded-lg border">
						<img src={previewUrl} alt="Preview bukti pembayaran" className="h-48 w-full object-cover" />
						{!isUploading && (
							<Button
								type="button"
								variant="white"
								size="icon"
								aria-label="Hapus bukti pembayaran"
								onClick={handleRemoveFile}
								className="absolute top-2 right-2"
							>
								<XIcon className="size-4" />
							</Button>
						)}
						{isUploading && (
							<div className="bg-background/60 absolute inset-0 flex items-center justify-center">
								<div className="flex flex-col items-center gap-2">
									<Spinner />
									<span className="text-sm font-medium">{Math.round(progress * 100)}%</span>
								</div>
							</div>
						)}
					</div>
					{isUploading && (
						<div className="bg-muted mt-2 h-2 overflow-hidden rounded-full">
							<div
								className="bg-primary h-full w-full origin-left scale-x-(--upload-progress) transition-transform duration-300"
								style={progressStyle}
							/>
						</div>
					)}
					{isComplete && (
						<Typography tone="success" className="mt-2 text-center">
							Upload berhasil!
						</Typography>
					)}
				</div>
			)}
			{error && <Typography tone="destructive">{error}</Typography>}
		</div>
	);
}
