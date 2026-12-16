import { authedImplementer } from "@/lib/router-definition";
import { userService } from "./service";

const authed = authedImplementer;

const findTarget = authed.userSettings.findTarget.handler(async ({ context }) => {
	return userService.getTarget(context.session.user.id);
});

const update = authed.userSettings.update.handler(async ({ input, context }) => {
	return userService.updateTarget(context.session.user.id, input);
});

export const userSettingsRouter = {
	findTarget,
	update,
};
