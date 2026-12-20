import "dotenv/config";

import { PrismaNeon } from "@prisma/adapter-neon";
import { hashPassword } from "better-auth/crypto";
import { PrismaClient, UserRole } from "../lib/generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const adapter = new PrismaNeon({ connectionString });
const prisma = new PrismaClient({ adapter });

const SEED_USERS = [
  {
    id: "user-admin-zerowear",
    accountId: "acc-admin-zerowear",
    name: "ZeroWear Admin",
    email: "admin@zerowear.store",
    password: "Admin1234!",
    role: UserRole.ADMIN,
  },
  {
    id: "user-customer-zerowear",
    accountId: "acc-customer-zerowear",
    name: "ZeroWear Customer",
    email: "customer@zerowear.store",
    password: "Customer1234!",
    role: UserRole.CUSTOMER,
  },
] as const;

const SEED_CATEGORIES = [
  { name: "T-Shirts", slug: "t-shirts" },
  { name: "Outerwear", slug: "outerwear" },
  { name: "Bottoms", slug: "bottoms" },
  { name: "Accessories", slug: "accessories" },
] as const;

const SEED_PRODUCTS = [
  {
    name: "Essential Heavyweight Tee — Obsidian",
    slug: "essential-heavyweight-tee-obsidian",
    description:
      "เสื้อยืดทรง Relaxed Fit ผลิตจากผ้าคอตตอนออร์แกนิก 100% หนา 280 GSM ระบายอากาศดี ไม่ย้วยง่าย เหมาะสำหรับใส่ทุกวัน",
    price: "890.00",
    stock: 42,
    imageUrl:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "t-shirts",
  },
  {
    name: "Boxy Organic Cotton Tee — Chalk",
    slug: "boxy-organic-cotton-tee-chalk",
    description:
      "เสื้อยืดทรง Boxy สีขาวนวล เนื้อผ้านุ่มพิเศษผ่านการฟอก Enzyme Wash ลดการหดตัวหลังซัก",
    price: "790.00",
    stock: 28,
    imageUrl:
      "https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "t-shirts",
  },
  {
    name: "Mock Neck Long Sleeve — Slate",
    slug: "mock-neck-long-sleeve-slate",
    description:
      "เสื้อแขนยาวคอปีนมินิมอล สีเทาสเลต ตัดเย็บตะเข็บคู่แข็งแรง ใส่เดี่ยวหรือใส่เลเยอร์ก็ลงตัว",
    price: "1190.00",
    stock: 15,
    imageUrl:
      "https://images.unsplash.com/photo-1618354691373-d851c5c3a990?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "t-shirts",
  },
  {
    name: "Technical Shell Jacket — Charcoal",
    slug: "technical-shell-jacket-charcoal",
    description:
      "แจ็กเก็ตกันละอองน้ำและกันลม น้ำหนักเบา ซิปกันน้ำแบบซีลตะเข็บ พร้อมกระเป๋าซ่อนด้านหน้า",
    price: "3290.00",
    stock: 3, // Low stock for Admin dashboard testing
    imageUrl:
      "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "outerwear",
  },
  {
    name: "Minimal Zip Hoodie — Ash Grey",
    slug: "minimal-zip-hoodie-ash-grey",
    description:
      "เสื้อฮู้ดซิปหน้าผ้า French Terry 400 GSM ซิปเหล็ก YKK สองทาง ทรงสวยอยู่ทรง",
    price: "2190.00",
    stock: 19,
    imageUrl:
      "https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "outerwear",
  },
  {
    name: "Oversized Workwear Overshirt — Olive",
    slug: "oversized-workwear-overshirt-olive",
    description:
      "เสื้อเชิ้ตคลุมผ้า Cotton Twill เนื้อแน่น กระเป๋าหน้าอกคู่ ทรงหลวมใส่สบาย",
    price: "1890.00",
    stock: 0, // Out of stock for stock-validation testing
    imageUrl:
      "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "outerwear",
  },
  {
    name: "Pleated Wide-Leg Trousers — Black",
    slug: "pleated-wide-leg-trousers-black",
    description:
      "กางเกงขายาวทรงกว้างจับจีบหน้า ผ้าทิ้งตัวสวยไม่ยับง่าย เอวยางยืดด้านหลังพร้อมเชือกปรับด้านใน",
    price: "1990.00",
    stock: 24,
    imageUrl:
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "bottoms",
  },
  {
    name: "Everyday Nylon Shorts — Stone",
    slug: "everyday-nylon-shorts-stone",
    description:
      "กางเกงขาสั้นผ้าไนลอนแห้งไว น้ำหนักเบา พร้อมกระเป๋าซิปด้านหลังสำหรับพกของจำเป็น",
    price: "1090.00",
    stock: 31,
    imageUrl:
      "https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "bottoms",
  },
  {
    name: "Structured Twill Cap — Matte Black",
    slug: "structured-twill-cap-matte-black",
    description:
      "หมวกแก๊ป 6-Panel ผ้าคอตตอนทวิลสีดำด้าน สายปรับขนาดหัวเข็มขัดโลหะด้านหลัง",
    price: "690.00",
    stock: 4, // Low stock for Admin dashboard testing
    imageUrl:
      "https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "accessories",
  },
  {
    name: "Canvas Everyday Tote — Natural",
    slug: "canvas-everyday-tote-natural",
    description:
      "กระเป๋าผ้าแคนวาสหนา 16 oz ใส่โน้ตบุ๊ก 16 นิ้วได้ พร้อมช่องแบ่งของด้านใน",
    price: "950.00",
    stock: 20,
    imageUrl:
      "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
    isActive: true,
    categorySlug: "accessories",
  },
  {
    name: "Archive Sample Jacket — Unreleased",
    slug: "archive-sample-jacket-unreleased",
    description:
      "สินค้าตัวอย่างสำหรับทดสอบสถานะปิดการขาย (isActive = false) จะต้องไม่แสดงบนหน้าร้าน",
    price: "4500.00",
    stock: 2,
    imageUrl:
      "https://images.unsplash.com/photo-1548883354-94bcfe321cbb?auto=format&fit=crop&w=800&q=80",
    isActive: false,
    categorySlug: "outerwear",
  },
] as const;

async function main() {
  console.log("Seeding ZeroWear Store database...");

  // 1. Seed Users & Credential Accounts (Better Auth compatible)
  for (const u of SEED_USERS) {
    const hashedPassword = await hashPassword(u.password);

    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        role: u.role,
        emailVerified: true,
      },
      create: {
        id: u.id,
        name: u.name,
        email: u.email,
        emailVerified: true,
        role: u.role,
      },
    });

    const existingAccount = await prisma.account.findFirst({
      where: {
        userId: user.id,
        providerId: "credential",
      },
    });

    if (existingAccount) {
      await prisma.account.update({
        where: { id: existingAccount.id },
        data: { password: hashedPassword },
      });
    } else {
      await prisma.account.create({
        data: {
          id: u.accountId,
          accountId: user.id,
          providerId: "credential",
          userId: user.id,
          password: hashedPassword,
        },
      });
    }
  }
  console.log(`Seeded ${SEED_USERS.length} users (ADMIN & CUSTOMER).`);

  // 2. Seed Categories
  const categoryMap = new Map<string, string>();
  for (const c of SEED_CATEGORIES) {
    const category = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name },
      create: { name: c.name, slug: c.slug },
    });
    categoryMap.set(c.slug, category.id);
  }
  console.log(`Seeded ${SEED_CATEGORIES.length} categories.`);

  // 3. Seed Products
  for (const p of SEED_PRODUCTS) {
    const categoryId = categoryMap.get(p.categorySlug);
    if (!categoryId) {
      throw new Error(`Missing category for slug: ${p.categorySlug}`);
    }

    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {
        name: p.name,
        description: p.description,
        price: p.price,
        stock: p.stock,
        imageUrl: p.imageUrl,
        isActive: p.isActive,
        categoryId,
      },
      create: {
        name: p.name,
        slug: p.slug,
        description: p.description,
        price: p.price,
        stock: p.stock,
        imageUrl: p.imageUrl,
        isActive: p.isActive,
        categoryId,
      },
    });
  }
  console.log(`Seeded ${SEED_PRODUCTS.length} products.`);

  console.log("Database seed completed successfully.");
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
