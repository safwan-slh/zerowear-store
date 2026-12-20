import { z } from "zod";

export const shippingAddressFormSchema = z.object({
  recipientName: z
    .string()
    .trim()
    .min(2, "กรุณากรอกชื่อผู้รับอย่างน้อย 2 ตัวอักษร")
    .max(100, "ชื่อผู้รับต้องไม่เกิน 100 ตัวอักษร"),
  phone: z
    .string()
    .trim()
    .regex(
      /^[0-9+\-\s]{9,20}$/,
      "กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง (9-20 หลัก)"
    ),
  addressLine: z
    .string()
    .trim()
    .min(5, "กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน")
    .max(300, "ที่อยู่ต้องไม่เกิน 300 ตัวอักษร"),
  province: z
    .string()
    .trim()
    .min(2, "กรุณากรอกจังหวัด")
    .max(80, "จังหวัดต้องไม่เกิน 80 ตัวอักษร"),
  postalCode: z
    .string()
    .trim()
    .regex(/^\d{5}$/, "รหัสไปรษณีย์ต้องเป็นตัวเลข 5 หลัก"),
  note: z
    .string()
    .trim()
    .max(200, "หมายเหตุต้องไม่เกิน 200 ตัวอักษร")
    .optional(),
});

export type ShippingAddressFormInput = z.infer<
  typeof shippingAddressFormSchema
>;

export function formatShippingAddress(data: ShippingAddressFormInput): string {
  const base = `${data.recipientName} (${data.phone})\n${data.addressLine}, ${data.province} ${data.postalCode}`;
  if (data.note && data.note.trim().length > 0) {
    return `${base}\nหมายเหตุ: ${data.note.trim()}`;
  }
  return base;
}

/**
 * Server-side Checkout API request schema.
 * Intentionally omits price — prices are ALWAYS fetched from the database.
 */
export const createCheckoutPayloadSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid("รหัสสินค้าไม่ถูกต้อง"),
        quantity: z
          .number()
          .int("จำนวนสินค้าต้องเป็นจำนวนเต็ม")
          .min(1, "จำนวนสินค้าต้องอย่างน้อย 1 ชิ้น")
          .max(99, "สั่งซื้อได้สูงสุด 99 ชิ้นต่อรายการ"),
      })
    )
    .min(1, "กรุณาเลือกสินค้าอย่างน้อย 1 รายการ")
    .max(50, "รองรับสูงสุด 50 รายการต่อคำสั่งซื้อ"),
  shippingAddress: z
    .string()
    .trim()
    .min(10, "กรุณากรอกที่อยู่จัดส่งให้ครบถ้วน")
    .max(600, "ที่อยู่จัดส่งยาวเกินกำหนด"),
});

export type CreateCheckoutPayload = z.infer<typeof createCheckoutPayloadSchema>;
