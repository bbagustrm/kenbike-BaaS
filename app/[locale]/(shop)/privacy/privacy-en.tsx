import { Link } from "@/i18n/navigation";

/** English translation of privacy-id.tsx (the Indonesian text is binding). */
export function PrivacyEn() {
  return (
    <>
      <p>
        KenBike respects your privacy and processes personal data in accordance with Law Number 27
        of 2022 on Personal Data Protection.
      </p>

      <h2>Data we collect</h2>
      <ul>
        <li>
          Account data: name, email, profile photo (if you sign in with Google), and the language
          you choose on the site (so emails use that language).
        </li>
        <li>
          The shipping addresses you save in your address book, including the recipient’s name and
          phone number.
        </li>
        <li>Order history, cart contents, and payment/shipping status.</li>
        <li>
          The bank account (bank name, account number, and account holder’s name) you enter to
          receive a refund when an order is cancelled.
        </li>
        <li>
          A guest cart is stored on your device (localStorage) and moved to your account when you
          sign in.
        </li>
      </ul>

      <h2>What we use it for</h2>
      <ul>
        <li>Processing orders, payments, shipments, and refunds.</li>
        <li>Contacting you about your orders (e.g. confirmations or shipping issues).</li>
        <li>Account security and fraud prevention.</li>
      </ul>
      <p>We do not sell your personal data.</p>

      <h2>Third parties that process data</h2>
      <ul>
        <li>
          <strong>Supabase</strong> — data storage and account authentication.
        </li>
        <li>
          <strong>Midtrans</strong> — payment processing. The card/bank account details you pay with
          are entered directly on Midtrans’s pages and are not stored by KenBike.
        </li>
        <li>
          <strong>Biteship</strong> and couriers — the recipient’s name, phone number, and address,
          for delivery.
        </li>
        <li>
          <strong>Google</strong> — if you choose to sign in with Google.
        </li>
      </ul>

      <h2>Storage and security</h2>
      <p>
        Data is stored on cloud services with restricted access. Each user can only see their own
        data; admin access is limited to what is needed to process orders.
      </p>

      <h2>Your rights</h2>
      <ul>
        <li>View and update your account data and addresses on the Account page.</li>
        <li>Request a copy or the deletion of your account data.</li>
        <li>
          We may keep the history of paid orders to meet our transaction record-keeping obligations.
        </li>
      </ul>
      <p>
        For requests about your personal data, contact us via the{" "}
        <Link href="/contact">Contact</Link> page.
      </p>

      <h2>Cookies</h2>
      <p>
        We use the cookies needed to keep you signed in and to remember your language choice. We do
        not use advertising cookies.
      </p>
    </>
  );
}
