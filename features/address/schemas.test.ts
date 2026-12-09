import { describe, expect, it } from "vitest";

import { validationT } from "@/i18n/testing";

import { storeSettingsSchema } from "@/features/admin/settings/schemas";

import { addressFormSchema } from "./schemas";

const area = {
  id: "IDNP6",
  label: "Coblong, Bandung, Jawa Barat. 40132",
  district: "Coblong",
  city: "Bandung",
  province: "Jawa Barat",
  postalCode: "40132",
};

describe("addressFormSchema", () => {
  const input = {
    label: "",
    recipientName: "Budi",
    phone: "0812 3456 7890",
    addressLine: "Jl. Dago No. 1",
    area,
    note: "  ",
    isDefault: false,
  };

  it("label & catatan opsional: kosong → null", () => {
    expect(addressFormSchema(validationT).parse(input)).toMatchObject({ label: null, note: null });
  });

  // The client form sends parsed output to the Server Action, which parses it again.
  it("idempoten: hasil parse lolos parse ulang di server", () => {
    const once = addressFormSchema(validationT).parse(input);
    expect(addressFormSchema(validationT).parse(once)).toEqual(once);
  });

  it("area wajib dipilih", () => {
    expect(addressFormSchema(validationT).safeParse({ ...input, area: null }).success).toBe(false);
  });
});

describe("storeSettingsSchema", () => {
  it("idempoten dengan catatan kosong", () => {
    const once = storeSettingsSchema(validationT).parse({
      storeName: "KenBike",
      contactName: "Admin",
      phone: "081200000000",
      addressLine: "Jl. Contoh No. 1",
      area,
      note: "",
    });
    expect(once.note).toBeNull();
    expect(storeSettingsSchema(validationT).parse(once)).toEqual(once);
  });
});
