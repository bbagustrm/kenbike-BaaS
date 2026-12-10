import { Link } from "@/i18n/navigation";

/** English translation of returns-id.tsx (the Indonesian text is binding). */
export function ReturnsEn() {
  return (
    <>
      <h2>Order cancellation</h2>
      <ul>
        <li>
          You can cancel an <strong>unpaid</strong> order yourself from the order page; otherwise it
          expires automatically after 24 hours.
        </li>
        <li>
          You can cancel a <strong>paid</strong> order yourself from the order page until the
          courier picks up the package; the full amount is refunded by transfer to the bank account
          you enter when cancelling.
        </li>
      </ul>

      <h2>Returns</h2>
      <p>We accept returns if:</p>
      <ul>
        <li>
          The item arrived damaged, has a manufacturing defect, or doesn’t match the order (wrong
          variant/size).
        </li>
        <li>
          The request is made within <strong>7 days</strong> of receiving the package.
        </li>
        <li>
          It comes with a complete, uncut <strong>unboxing video</strong> starting while the package
          is still sealed, plus photos of the damage.
        </li>
        <li>The item is unused, with its packaging and all its accessories.</li>
      </ul>
      <p>Returns don’t apply if you change your mind or chose the wrong size yourself.</p>

      <h2>How to request a return</h2>
      <ol>
        <li>
          Contact us via the <Link href="/contact">Contact</Link> page with your order number,
          photos, and unboxing video.
        </li>
        <li>We review the request and send return shipping instructions if it is approved.</li>
        <li>KenBike pays the return shipping for damaged, defective, or wrongly sent items.</li>
      </ol>

      <h2>Refunds</h2>
      <ul>
        <li>
          A refund is given once the item has come back and been inspected, or the item is replaced
          with the right one.
        </li>
        <li>
          The money is returned via the original payment method (through Midtrans) or by bank
          transfer, within <strong>14 working days</strong> of approval.
        </li>
        <li>
          If your payment was recorded twice, or arrived after the order expired and the stock ran
          out, we will contact you and refund it in full.
        </li>
      </ul>
    </>
  );
}
