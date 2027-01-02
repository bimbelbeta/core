import { createConfirm } from "@ui-sdk/react/alert-dialog";
import type { ConfirmDialogOptions } from "./confirm";

export const confirmController = createConfirm<ConfirmDialogOptions>();
