import { Link } from "@/i18n/navigation";

/** English translation of terms-id.tsx (the Indonesian text is binding). */
export function TermsEn() {
  return (
    <>
      <p>
        By creating an account or placing an order at KenBike, you agree to the following terms and
        conditions.
      </p>

      <h2>1. Account</h2>
      <ul>
        <li>You are responsible for keeping your account and password confidential.</li>
        <li>
          The details you provide (name, phone number, address) must be correct so your order can be
          delivered.
        </li>
        <li>We may deactivate accounts used for fraud or abuse.</li>
      </ul>

      <h2>2. Products, prices, and stock</h2>
      <ul>
        <li>
          Prices are in Indonesian Rupiah (IDR) and may change at any time before an order is
          placed.
        </li>
        <li>
          The prices and shipping costs that apply are those shown when the order is placed; if they
          change between checkout and payment, you will be asked to review the summary again.
        </li>
        <li>Product colors on screen may differ slightly from the actual product.</li>
        <li>
          <strong>Pre-order</strong> products are paid in advance and shipped according to the
          estimate shown on the product page.
        </li>
      </ul>

      <h2>3. Orders and payment</h2>
      <ul>
        <li>An order is placed when you press the Pay button on the checkout page.</li>
        <li>
          Stock is held for <strong>24 hours</strong> after the order is placed. If the order isn’t
          paid in time, it expires and the stock is released.
        </li>
        <li>
          Payments are processed by Midtrans. KenBike does not store the card or bank account
          details you pay with.
        </li>
        <li>You can cancel an unpaid order yourself from the order page.</li>
      </ul>

      <h2>4. Shipping</h2>
      <ul>
        <li>Orders are shipped by the third-party courier you choose at checkout.</li>
        <li>
          Courier delivery estimates are not a guarantee; delays caused by the courier are beyond
          our control.
        </li>
        <li>
          Make sure the recipient’s address and phone number are correct; the cost of re-shipping
          because of a wrong address is paid by the buyer.
        </li>
      </ul>

      <h2>5. Returns and refunds</h2>
      <p>
        Covered by our <Link href="/returns">Returns &amp; Refunds Policy</Link>.
      </p>

      <h2>6. Governing law</h2>
      <p>
        These terms are governed by the laws of the Republic of Indonesia. Disputes are first
        settled amicably through mutual consultation.
      </p>

      <h2>7. Changes</h2>
      <p>
        We may update these terms. The latest version is always available on this page, with the
        date of the last update shown above.
      </p>
    </>
  );
}
