import { createTranslator } from "next-intl";

import messages from "@/messages/id.json";

/** Indonesian Validation translator, for schema tests. */
export const validationT = createTranslator({ locale: "id", messages, namespace: "Validation" });
