import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogBody,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Typography } from "@/components/ui/typography";
import { cn } from "@/lib/utils";
import { CreateProgramTab } from "./create-program-tab";
import { ProgramDetailsStep } from "./program-details-step";
import { SearchProgramTab } from "./search-program-tab";

interface AddProgramDialogProps {
	universityId: number;
	onSuccess: () => void;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

const STEPS = ["Pilih Program", "Detail"] as const;

export function AddProgramDialog({ universityId, onSuccess, open, onOpenChange }: AddProgramDialogProps) {
	const [step, setStep] = useState<1 | 2>(1);
	const [activeTab, setActiveTab] = useState<"search" | "create">("search");
	const [selectedProgram, setSelectedProgram] = useState<{ id: number; name: string } | null>(null);

	const handleOpenChange = (isOpen: boolean) => {
		onOpenChange(isOpen);
		if (!isOpen) {
			setStep(1);
			setActiveTab("search");
			setSelectedProgram(null);
		}
	};

	const handleProgramSelect = (program: { id: number; name: string }) => {
		setSelectedProgram(program);
		setStep(2);
	};

	const handleBack = () => {
		setStep(1);
	};

	const handleSuccess = () => {
		onSuccess();
		onOpenChange(false);
		setStep(1);
		setActiveTab("search");
		setSelectedProgram(null);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogTrigger render={<Button size="xs" />}>Tambah program studi</DialogTrigger>
			<DialogContent size="xl">
				<DialogHeader>
					<DialogTitle>Tambah program studi</DialogTitle>
					<DialogDescription className="sr-only">Tambah program studi ke universitas ini.</DialogDescription>

					<div className="flex flex-col gap-1 pt-1">
						<div className="flex items-baseline justify-between gap-2">
							<Typography variant="caption">
								Langkah {step} dari {STEPS.length}
							</Typography>
							<Typography weight="medium" variant="caption">
								{STEPS[step - 1]}
							</Typography>
						</div>
						<div className="flex gap-1">
							{STEPS.map((label, i) => (
								<div
									key={label}
									className={cn(
										"h-1 flex-1 rounded-full transition-colors",
										i < step ? "bg-primary" : "bg-primary-1000/10",
									)}
								/>
							))}
						</div>
					</div>
				</DialogHeader>

				{step === 1 ? (
					<DialogBody className="overflow-hidden">
						<Tabs
							value={activeTab}
							onValueChange={(value) => setActiveTab(value === "create" ? "create" : "search")}
							className="flex min-h-0 flex-1 flex-col"
						>
							<TabsList className="shrink-0">
								<TabsTrigger value="search">Cari program</TabsTrigger>
								<TabsTrigger value="create">Buat baru</TabsTrigger>
							</TabsList>
							<TabsContent value="search" className="flex min-h-0 flex-1 flex-col">
								<SearchProgramTab onProgramSelect={handleProgramSelect} />
							</TabsContent>
							<TabsContent value="create" className="min-h-0 flex-1 overflow-y-auto">
								<CreateProgramTab onProgramCreate={handleProgramSelect} />
							</TabsContent>
						</Tabs>
					</DialogBody>
				) : (
					selectedProgram && (
						<ProgramDetailsStep
							universityId={universityId}
							programId={selectedProgram.id}
							onSuccess={handleSuccess}
							onBack={handleBack}
							summary={
								<div className="bg-muted/50 rounded-lg border px-3 py-2">
									<Typography truncate weight="medium" variant="body">
										{selectedProgram.name}
									</Typography>
									<Typography variant="caption">Program studi terpilih</Typography>
								</div>
							}
						/>
					)
				)}
			</DialogContent>
		</Dialog>
	);
}
