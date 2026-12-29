import { EyeIcon, EyeSlashIcon } from "@phosphor-icons/react";
import {
	PasswordInput as PasswordInputPrimitive,
	PasswordInputControl as PasswordInputControlPrimitive,
	PasswordInputToggle as PasswordInputTogglePrimitive,
} from "@ui-sdk/react/password-input";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";
import type { WithClassName } from "./surfaces";

function PasswordInput({ className, ...props }: WithClassName<ComponentProps<typeof PasswordInputPrimitive>>) {
	return (
		<PasswordInputPrimitive
			data-slot="password-input"
			className={cn(
				"border-primary-100 has-[input:focus-visible]:border-primary-600 has-[input:focus-visible]:ring-primary-600/20 has-[[aria-invalid=true]]:border-destructive has-[[aria-invalid=true]]:ring-destructive/20 relative flex w-full min-w-0 items-center rounded-md border transition-[color,border-color,box-shadow] duration-150 ease-(--ease-out) outline-none has-[input:focus-visible]:ring-3",
				className,
			)}
			{...props}
		/>
	);
}

function PasswordInputControl({
	className,
	...props
}: WithClassName<ComponentProps<typeof PasswordInputControlPrimitive>>) {
	return (
		<PasswordInputControlPrimitive
			data-slot="password-input-control"
			className={cn(
				"flex h-auto w-full min-w-0 flex-1 rounded-none border-0 bg-transparent px-3 py-2.5 text-base outline-none placeholder:text-neutral-500 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
				className,
			)}
			{...props}
		/>
	);
}

function PasswordInputToggle({
	className,
	children,
	...props
}: WithClassName<ComponentProps<typeof PasswordInputTogglePrimitive>>) {
	return (
		<PasswordInputTogglePrimitive
			data-slot="password-input-toggle"
			className={cn(
				"group/password-toggle text-secondary-700 hover:bg-muted focus-visible:ring-ring/50 relative mr-2 flex size-6 shrink-0 items-center justify-center rounded-sm transition-[color,background-color,transform] duration-150 ease-(--ease-out) outline-none focus-visible:ring-2 active:scale-95 disabled:pointer-events-none disabled:opacity-50 pointer-coarse:before:absolute pointer-coarse:before:-inset-2.5 pointer-coarse:before:content-['']",
				className,
			)}
			{...props}
		>
			{children ?? (
				<>
					<EyeIcon aria-hidden="true" className="size-4 group-data-visible/password-toggle:hidden" />
					<EyeSlashIcon aria-hidden="true" className="hidden size-4 group-data-visible/password-toggle:block" />
				</>
			)}
		</PasswordInputTogglePrimitive>
	);
}

export { PasswordInput, PasswordInputControl, PasswordInputToggle };
