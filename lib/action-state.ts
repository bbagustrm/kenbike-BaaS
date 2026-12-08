/** Standard Server Action result, used with useActionState. */
export type ActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  /** Submitted values (without passwords) so the form isn't emptied on failure. */
  values?: Record<string, string>;
};

export const initialActionState: ActionState = { status: "idle" };
