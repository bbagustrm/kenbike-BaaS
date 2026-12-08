// Public order documents API (A4 invoice, thermal label). Server-only PDF rendering lives in ./render.
export { InvoiceButton } from "./components/invoice-button";
export { LabelButton } from "./components/label-button";
export { canDownloadInvoice, canDownloadLabel } from "./data";
