import { Info, Warning } from "@phosphor-icons/react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

export function ProductFormHelpAccordion() {
	return (
		<Accordion collapsible defaultValue={["variant-guide"]} className="flex flex-col">
			<AccordionItem value="variant-guide">
				<AccordionTrigger className="[&>svg]:hidden">
					<span className="flex items-start gap-2">
						<Info className="mt-0.5 size-3.5 shrink-0" />
						Panduan varian produk
					</span>
				</AccordionTrigger>
				<AccordionContent>
					<div className="space-y-2">
						<p>
							<strong>Fixed Date:</strong> Premium berakhir pada tanggal tetap setiap tahun (contoh: 31 Mei). Berapa pun
							tanggal pembeliannya, akses selalu berakhir di tanggal tersebut.
						</p>
						<p>
							<strong>Monthly:</strong> Premium berlangsung sesuai durasi yang ditentukan (contoh: 30 hari), dihitung
							sejak tanggal pembelian.
						</p>
						<p>
							<strong>Kredit:</strong> Hanya menambah saldo kredit untuk mengerjakan tryout. Tidak memberikan akses
							premium, dan kredit tidak pernah kedaluwarsa.
						</p>
					</div>
				</AccordionContent>
			</AccordionItem>

			<AccordionItem value="transaction-processing">
				<AccordionTrigger className="[&>svg]:hidden">
					<span className="flex items-start gap-2">
						<Warning className="text-destructive mt-0.5 size-3.5 shrink-0" />
						Pemrosesan transaksi
					</span>
				</AccordionTrigger>
				<AccordionContent>
					<div className="space-y-2">
						<p>Setelah transaksi berhasil, manfaat diberikan otomatis sesuai varian produk:</p>
						<p>
							<strong>Fixed Date &amp; Monthly:</strong> Status premium pelanggan langsung aktif, dan tanggal
							berakhirnya dihitung otomatis sesuai varian.
						</p>
						<p>
							<strong>Kredit:</strong> Saldo kredit pelanggan langsung bertambah, tanpa mengubah status premiumnya.
						</p>
					</div>
				</AccordionContent>
			</AccordionItem>
		</Accordion>
	);
}
