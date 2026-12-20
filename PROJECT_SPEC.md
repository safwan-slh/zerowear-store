# Project Specification: Mini E-Commerce + Payment

## 1. Overview & Tech Stack
ระบบร้านค้าออนไลน์ขนาดย่อม (Mini E-Commerce) ที่รองรับหน้าร้าน, ตะกร้าสินค้า, การชำระเงินผ่าน Stripe (Test Mode + Webhook), การตัดสต็อกอย่างปลอดภัย และระบบหลังบ้านสำหรับผู้ดูแลร้าน

* **Framework:** Next.js 16 (App Router, Server Actions / Route Handlers), React 19, TypeScript
* **Styling & UI:** Tailwind CSS v4, shadcn/ui (`@base-ui/react`), `lucide-react`, `next-themes`
* **Form & Validation:** `react-hook-form`, `@hookform/resolvers`, `zod` (v4)
* **Authentication:** `better-auth` (พร้อม Prisma Adapter) + Role-Based Access Control (`CUSTOMER` | `ADMIN`)
* **Database & ORM:** PostgreSQL (Neon), **Prisma ORM** (`prisma` + `@prisma/client`)
* **Payment:** Stripe (`stripe` SDK — Checkout Session + Webhook Verification)
* **Image Upload:** Cloudinary หรือ UploadThing (สำหรับรูปภาพสินค้า)

---

## 2. ขอบเขตของระบบ (System Scope)

ระบบแบ่งออกเป็น **5 โมดูลหลัก**:

1. **หน้าร้านค้า (Storefront)**
   * แสดงรายการสินค้าทั้งหมด (เฉพาะสินค้าที่ `isActive = true`)
   * ค้นหาสินค้าด้วยชื่อ (Search), กรองตามหมวดหมู่ (Category) และช่วงราคา, เรียงลำดับราคา, และแบ่งหน้า (Pagination)
   * หน้ารายละเอียดสินค้า (Product Detail) แสดงรูปภาพ, ราคา, คำอธิบาย และจำนวนสต็อกคงเหลือ
2. **ระบบตะกร้าสินค้า (Shopping Cart)**
   * เพิ่ม/ลดจำนวนสินค้า และลบสินค้าออกจากตะกร้า (เก็บใน `localStorage` หรือ Zustand เพื่อให้ Guest ใช้งานได้ทันที)
   * แสดงยอดรวมทั้งหมดและป้องกันการสั่งซื้อเกินจำนวนสต็อกที่มี
3. **ระบบชำระเงินและตัดสต็อก (Checkout & Stripe Payment)**
   * ผู้ใช้ต้อง Login และกรอกที่อยู่จัดส่งก่อนกดชำระเงิน
   * สร้าง Order สถานะ `PENDING` และสร้าง **Stripe Checkout Session** (คำนวณราคาจริงจาก Database ฝั่ง Server เท่านั้น ห้ามเชื่อราคาจาก Client)
   * รับ **Stripe Webhook (`checkout.session.completed`)** พร้อมตรวจสอบ `stripe-signature`
   * เมื่อจ่ายเงินสำเร็จ: อัปเดต Order เป็น `PAID` และ **ตัดสต็อกสินค้าใน `prisma.$transaction`** (ป้องกันสต็อกติดลบและป้องกัน Webhook ยิงซ้ำด้วย Idempotency check)
4. **ประวัติการสั่งซื้อของลูกค้า (Customer Orders)**
   * ลูกค้าดูรายการคำสั่งซื้อของตัวเอง พร้อมรายละเอียดสินค้าและสถานะ (`PENDING`, `PAID`, `SHIPPED`, `CANCELLED`)
5. **ระบบหลังบ้านร้านค้า (Admin Dashboard `/admin`)**
   * การ์ดสรุปยอดขายรวม (เฉพาะออเดอร์ที่ `PAID` / `SHIPPED`), จำนวนออเดอร์ทั้งหมด และแจ้งเตือนสินค้าใกล้หมดสต็อก
   * จัดการหมวดหมู่สินค้า (CRUD Category)
   * จัดการสินค้า (CRUD Product) พร้อมอัปโหลดรูปภาพสินค้าขึ้น Cloud
   * ดูรายการออเดอร์ทั้งหมดของร้าน และอัปเดตสถานะออเดอร์ (เช่น `PAID` → `SHIPPED` หรือ `CANCELLED`)

---

## 3. กลุ่มผู้ใช้งานในระบบ (User Roles)

1. **`GUEST` (ผู้เยี่ยมชมทั่วไป / ยังไม่ Login):** ดูสินค้า, ค้นหา, กรองสินค้า และหยิบใส่ตะกร้าได้ แต่ต้อง Login ก่อนเข้าสู่ขั้นตอน Checkout
2. **`CUSTOMER` (ลูกค้าที่ Login แล้ว):** สั่งซื้อสินค้า, ชำระเงินผ่าน Stripe, ดูประวัติและสถานะคำสั่งซื้อของตัวเอง
3. **`ADMIN` (เจ้าของร้าน / ผู้ดูแลระบบ):** ทำได้ทุกอย่างเหมือน Customer + เข้าถึงหน้า `/admin` เพื่อจัดการสินค้า, หมวดหมู่, รูปภาพ, ดูยอดขาย และอัปเดตสถานะออเดอร์ทั้งหมด

---

## 4. ตารางสิทธิ์การใช้งาน (Permission Matrix)

| ระบบ / ฟังก์ชัน | GUEST | CUSTOMER | ADMIN |
| :--- | :---: | :---: | :---: |
| **หน้าร้าน & ตะกร้า (Storefront & Cart)** | | | |
| ดูรายการสินค้า / ค้นหา / กรอง / ดูรายละเอียด | ✅ | ✅ | ✅ |
| เพิ่ม / แก้ไข / ลบสินค้าในตะกร้า | ✅ | ✅ | ✅ |
| **การสั่งซื้อ & ชำระเงิน (Checkout & Orders)** | | | |
| กด Checkout และชำระเงินผ่าน Stripe | ❌ | ✅ | ✅ |
| ดูประวัติการสั่งซื้อของตัวเอง | ❌ | ✅ | ✅ |
| ดูออเดอร์ของลูกค้าทุกคน | ❌ | ❌ | ✅ |
| อัปเดตสถานะออเดอร์ (`SHIPPED` / `CANCELLED`) | ❌ | ❌ | ✅ |
| **ระบบหลังบ้าน (Admin Management)** | | | |
| เข้าหน้า `/admin` และดู Dashboard ยอดขาย | ❌ | ❌ | ✅ |
| สร้าง / แก้ไข / ลบ หมวดหมู่และสินค้า | ❌ | ❌ | ✅ |
| อัปโหลดรูปภาพสินค้า | ❌ | ❌ | ✅ |

---

## 5. โครงสร้าง Database (`prisma/schema.prisma`)

### ตารางหลัก
1. **Auth Models (จัดการโดย `better-auth`):** `User` (เพิ่มฟิลด์ `role: UserRole @default(CUSTOMER)`), `Session`, `Account`, `Verification`
2. **`Category`**: `id (uuid)`, `name`, `slug (unique)`, `createdAt`
3. **`Product`**: `id (uuid)`, `name`, `slug (unique)`, `description`, `price (Decimal @db.Decimal(10, 2))`, `stock (Int)`, `imageUrl`, `isActive (Boolean @default(true))`, `categoryId (relation -> Category.id)`, `createdAt`, `updatedAt`
   * *Index:* `@@index([categoryId])`
4. **`Order`**: `id (uuid)`, `userId (relation -> User.id)`, `status (enum OrderStatus: PENDING | PAID | SHIPPED | CANCELLED)`, `totalAmount (Decimal @db.Decimal(10, 2))`, `stripeSessionId (String? @unique)`, `shippingAddress (String)`, `createdAt`, `updatedAt`
   * *Index:* `@@index([userId, createdAt])`
5. **`OrderItem`**: `id (uuid)`, `orderId (relation -> Order.id, onDelete: Cascade)`, `productId (relation -> Product.id)`, `quantity (Int)`, **`priceAtPurchase (Decimal @db.Decimal(10, 2))`**

### กฎข้อมูลสำคัญ
* ต้องบันทึก **`priceAtPurchase`** ใน `OrderItem` เสมอ เพื่อไม่ให้ประวัติบิลเก่าเปลี่ยนเมื่อร้านปรับราคาสินค้าในอนาคต
* ใช้ `Decimal(10, 2)` สำหรับเก็บจำนวนเงินทั้งหมด (ห้ามใช้ `Float`)

---

## 6. กฎความปลอดภัยที่ต้องบังคับใช้ (Security & Business Rules)
* **Server-side Price Calculation:** ตอนสร้าง Stripe Checkout Session ต้องดึงราคาสินค้าจาก Database ฝั่ง Server เท่านั้น ห้ามรับราคาจาก Client
* **Stripe Webhook Verification:** Route `/api/webhooks/stripe` ต้องอ่าน raw body (`req.text()`) และ verify ด้วย `stripe.webhooks.constructEvent` + `STRIPE_WEBHOOK_SECRET` เสมอ
* **Atomic Stock Deduction:** ตัดสต็อกภายใน `prisma.$transaction` พร้อมเงื่อนไข `stock: { gte: quantity }` เพื่อป้องกันสต็อกติดลบ และตรวจว่า Order ยังไม่เป็น `PAID` เพื่อป้องกันการตัดสต็อกซ้ำ (Idempotency)
* **Admin Guard:** ทุก Server Action และ Route ภายใต้ `/admin` ต้องตรวจ Session ผ่าน `better-auth` และยืนยันว่า `user.role === 'ADMIN'`
* **IDOR Protection:** ลูกค้าดูได้เฉพาะ Order ที่ `order.userId === session.user.id` เท่านั้น
* เก็บ Secret Keys (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`) ไว้ใน `.env` เท่านั้น และใช้ `server-only` ในไฟล์ Database/Stripe Helper
