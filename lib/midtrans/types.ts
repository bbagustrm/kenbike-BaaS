/** Snap item (`item_details`). The sum of price × quantity must equal gross_amount. */
export type SnapItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
};

export type SnapCustomer = {
  firstName: string;
  email?: string;
  phone?: string;
};

/** Midtrans notification/transaction status (only the fields we use). */
export type MidtransTransaction = {
  order_id: string;
  status_code: string;
  gross_amount: string;
  transaction_status: string;
  fraud_status?: string;
  transaction_id?: string;
  payment_type?: string;
  signature_key?: string;
  settlement_time?: string;
  va_numbers?: { bank?: string }[];
  permata_va_number?: string;
  store?: string;
  issuer?: string;
  acquirer?: string;
  bank?: string;
};
