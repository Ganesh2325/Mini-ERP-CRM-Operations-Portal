import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  // ── Clean slate ────────────────────────────────────────────────────────────
  await prisma.challanItem.deleteMany();
  await prisma.challan.deleteMany();
  await prisma.stockMovement.deleteMany();
  await prisma.followUp.deleteMany();
  await prisma.product.deleteMany();
  await prisma.warehouse.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.auditLog.deleteMany();
  await prisma.user.deleteMany();
  await prisma.challanSequence.deleteMany();

  const hash = (pw: string) => bcrypt.hash(pw, 10);

  // ── Users ──────────────────────────────────────────────────────────────────
  const [admin, sales, warehouseUser, accounts] = await Promise.all([
    prisma.user.create({
      data: { name: 'Admin User', email: 'admin@example.com', password: await hash('Admin@123'), role: Role.ADMIN },
    }),
    prisma.user.create({
      data: { name: 'Sales User', email: 'sales@example.com', password: await hash('Sales@123'), role: Role.SALES },
    }),
    prisma.user.create({
      data: { name: 'Warehouse User', email: 'warehouse@example.com', password: await hash('Warehouse@123'), role: Role.WAREHOUSE },
    }),
    prisma.user.create({
      data: { name: 'Accounts User', email: 'accounts@example.com', password: await hash('Accounts@123'), role: Role.ACCOUNTS },
    }),
  ]);

  console.log('✔ Users created:', [admin.email, sales.email, warehouseUser.email, accounts.email]);

  // ── Challan Sequence ───────────────────────────────────────────────────────
  await prisma.challanSequence.create({ data: { id: 1, counter: 0 } });

  // ── Warehouses ─────────────────────────────────────────────────────────────
  const [whMain, whElec, whFMCG, whOffice] = await Promise.all([
    prisma.warehouse.create({ data: { name: 'Main Distribution Centre', location: 'Mumbai, Maharashtra' } }),
    prisma.warehouse.create({ data: { name: 'Electronics Hub', location: 'Pune, Maharashtra' } }),
    prisma.warehouse.create({ data: { name: 'FMCG & Grocery Store', location: 'Delhi, NCR' } }),
    prisma.warehouse.create({ data: { name: 'Office Supplies Depot', location: 'Bengaluru, Karnataka' } }),
  ]);

  console.log('✔ Warehouses created:', [whMain.name, whElec.name, whFMCG.name, whOffice.name]);

  // ── Products ───────────────────────────────────────────────────────────────
  // name, sku, category, unitPrice, currentStock, minimumStock, warehouseId
  type ProductData = {
    name: string;
    sku: string;
    category: string;
    unitPrice: number;
    currentStock: number;
    minimumStock: number;
    warehouseId: string;
    createdById: string;
  };

  const products: ProductData[] = [
    // ── Electronics ─────────────────────────────────────────────────────────
    { name: 'Samsung 43" 4K Smart LED TV', sku: 'ELEC-SAM-TV-43', category: 'Electronics', unitPrice: 32500, currentStock: 40, minimumStock: 8, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'LG 1.5 Ton 5-Star Inverter AC', sku: 'ELEC-LG-AC-15T', category: 'Electronics', unitPrice: 42000, currentStock: 25, minimumStock: 5, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Whirlpool 265L Double Door Refrigerator', sku: 'ELEC-WHP-REF-265', category: 'Electronics', unitPrice: 28000, currentStock: 20, minimumStock: 4, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'IFB 7kg Front Load Washing Machine', sku: 'ELEC-IFB-WM-7KG', category: 'Electronics', unitPrice: 35000, currentStock: 18, minimumStock: 3, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Philips 23L Solo Microwave Oven', sku: 'ELEC-PHL-MW-23L', category: 'Electronics', unitPrice: 7500, currentStock: 55, minimumStock: 10, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Havells 1200mm Ceiling Fan', sku: 'ELEC-HAV-CF-1200', category: 'Electronics', unitPrice: 2200, currentStock: 120, minimumStock: 20, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Crompton 36W LED Batten Light', sku: 'ELEC-CRM-LED-36W', category: 'Electronics', unitPrice: 480, currentStock: 500, minimumStock: 100, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Anchor Roma 6A 3-Pin Switch', sku: 'ELEC-ANC-SW-6A', category: 'Electronics', unitPrice: 95, currentStock: 1200, minimumStock: 200, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Syska 9W LED Bulb (Pack of 10)', sku: 'ELEC-SYS-BULB-9W', category: 'Electronics', unitPrice: 550, currentStock: 600, minimumStock: 100, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Bosch 650W Hand Mixer', sku: 'ELEC-BSC-HMX-650', category: 'Electronics', unitPrice: 3200, currentStock: 45, minimumStock: 8, warehouseId: whElec.id, createdById: warehouseUser.id },

    // ── IT & Mobile ──────────────────────────────────────────────────────────
    { name: 'Dell Vostro 3520 Core i5 Laptop', sku: 'IT-DELL-LAP-V3520', category: 'IT & Mobile', unitPrice: 55000, currentStock: 30, minimumStock: 5, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'HP LaserJet Pro M404dn Printer', sku: 'IT-HP-PRN-M404', category: 'IT & Mobile', unitPrice: 22000, currentStock: 22, minimumStock: 4, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Epson L3250 Ink Tank Printer', sku: 'IT-EPS-PRN-L3250', category: 'IT & Mobile', unitPrice: 15500, currentStock: 35, minimumStock: 6, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Samsung Galaxy M34 5G Smartphone', sku: 'IT-SAM-MOB-M34', category: 'IT & Mobile', unitPrice: 18500, currentStock: 60, minimumStock: 10, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Logitech MK215 Wireless Keyboard Mouse Combo', sku: 'IT-LOG-KMCOMBO', category: 'IT & Mobile', unitPrice: 1350, currentStock: 180, minimumStock: 30, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'TP-Link TL-WR840N 300Mbps WiFi Router', sku: 'IT-TPL-RTR-840N', category: 'IT & Mobile', unitPrice: 1150, currentStock: 150, minimumStock: 25, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Western Digital 1TB External Hard Drive', sku: 'IT-WD-HDD-1TB', category: 'IT & Mobile', unitPrice: 4800, currentStock: 75, minimumStock: 15, warehouseId: whElec.id, createdById: warehouseUser.id },
    { name: 'Kingston 8GB DDR4 RAM', sku: 'IT-KIN-RAM-8GB', category: 'IT & Mobile', unitPrice: 1900, currentStock: 200, minimumStock: 40, warehouseId: whElec.id, createdById: warehouseUser.id },

    // ── FMCG & Grocery ───────────────────────────────────────────────────────
    { name: 'Aashirvaad Atta Whole Wheat (10 kg)', sku: 'FMCG-ASH-ATTA-10', category: 'FMCG & Grocery', unitPrice: 380, currentStock: 800, minimumStock: 150, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Fortune Sunflower Refined Oil (5 L)', sku: 'FMCG-FRT-OIL-5L', category: 'FMCG & Grocery', unitPrice: 750, currentStock: 600, minimumStock: 120, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Tata Salt Extra Iodized (1 kg)', sku: 'FMCG-TTA-SLT-1KG', category: 'FMCG & Grocery', unitPrice: 28, currentStock: 2000, minimumStock: 400, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Brooke Bond Red Label Tea (500 g)', sku: 'FMCG-BBL-TEA-500', category: 'FMCG & Grocery', unitPrice: 245, currentStock: 900, minimumStock: 180, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Nescafé Classic Instant Coffee (200 g)', sku: 'FMCG-NES-COF-200', category: 'FMCG & Grocery', unitPrice: 380, currentStock: 500, minimumStock: 100, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Amul Butter Pasteurised (500 g)', sku: 'FMCG-AML-BUT-500', category: 'FMCG & Grocery', unitPrice: 285, currentStock: 400, minimumStock: 80, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Maggi 2-Minute Noodles Masala (Pack of 12)', sku: 'FMCG-MAG-NDL-12P', category: 'FMCG & Grocery', unitPrice: 192, currentStock: 1200, minimumStock: 200, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Colgate Strong Teeth Toothpaste (300 g)', sku: 'FMCG-COL-TP-300', category: 'FMCG & Grocery', unitPrice: 120, currentStock: 1500, minimumStock: 300, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Surf Excel Easy Wash Detergent (3 kg)', sku: 'FMCG-SRF-DET-3KG', category: 'FMCG & Grocery', unitPrice: 310, currentStock: 700, minimumStock: 150, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Dettol Original Antiseptic Liquid (500 ml)', sku: 'FMCG-DTL-ANT-500', category: 'FMCG & Grocery', unitPrice: 185, currentStock: 800, minimumStock: 150, warehouseId: whFMCG.id, createdById: warehouseUser.id },
    { name: 'Lifebuoy Total 10 Soap Bar (Pack of 4)', sku: 'FMCG-LFB-SOAP-4P', category: 'FMCG & Grocery', unitPrice: 88, currentStock: 2000, minimumStock: 400, warehouseId: whFMCG.id, createdById: warehouseUser.id },

    // ── Packaging & Logistics ────────────────────────────────────────────────
    { name: 'Brown Kraft Paper Box 12x10x8 inch (Bundle 50)', sku: 'PKG-BOX-12108-50', category: 'Packaging', unitPrice: 650, currentStock: 300, minimumStock: 60, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'HDPE Woven Sack Bag 50 kg Capacity (Pack 100)', sku: 'PKG-HDPE-50KG-100', category: 'Packaging', unitPrice: 1200, currentStock: 200, minimumStock: 40, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Transparent Bubble Wrap Roll 100m x 50cm', sku: 'PKG-BBL-WRAP-100M', category: 'Packaging', unitPrice: 950, currentStock: 180, minimumStock: 30, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Bopp Self Adhesive Tape 3" x 65m (Box 36)', sku: 'PKG-TAPE-3X65-36', category: 'Packaging', unitPrice: 860, currentStock: 250, minimumStock: 50, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Stretch Wrap Cling Film 500mm x 300m', sku: 'PKG-STRW-500-300', category: 'Packaging', unitPrice: 720, currentStock: 160, minimumStock: 30, warehouseId: whMain.id, createdById: warehouseUser.id },

    // ── Office Supplies ──────────────────────────────────────────────────────
    { name: 'JK Copier A4 Paper 75 GSM (Ream of 500)', sku: 'OFF-JK-A4-75GSM', category: 'Office Supplies', unitPrice: 220, currentStock: 1000, minimumStock: 200, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Classmate Premium Ballpen (Box of 50)', sku: 'OFF-CLM-PEN-50', category: 'Office Supplies', unitPrice: 300, currentStock: 600, minimumStock: 100, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Leitz Classic Lever Arch File A4', sku: 'OFF-LTZ-LAF-A4', category: 'Office Supplies', unitPrice: 185, currentStock: 400, minimumStock: 60, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Pritt Glue Stick 43g (Pack of 12)', sku: 'OFF-PRT-GLUE-12P', category: 'Office Supplies', unitPrice: 480, currentStock: 300, minimumStock: 50, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Stapler Heavy Duty 24/6 with 1000 Staples', sku: 'OFF-STP-HD-2406', category: 'Office Supplies', unitPrice: 350, currentStock: 200, minimumStock: 30, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Faber-Castell Whiteboard Marker Assorted (Box 12)', sku: 'OFF-FBC-WBM-12', category: 'Office Supplies', unitPrice: 420, currentStock: 350, minimumStock: 60, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Luxor Chart Paper 100 Sheets', sku: 'OFF-LXR-CHP-100', category: 'Office Supplies', unitPrice: 250, currentStock: 200, minimumStock: 40, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: '3M Post-it Sticky Note 76x76mm (Pack 12)', sku: 'OFF-3M-POST-76', category: 'Office Supplies', unitPrice: 380, currentStock: 500, minimumStock: 80, warehouseId: whOffice.id, createdById: warehouseUser.id },

    // ── Industrial & Safety ──────────────────────────────────────────────────
    { name: '3M N95 Particulate Respirator Mask (Box 20)', sku: 'IND-3M-N95-20', category: 'Industrial & Safety', unitPrice: 1800, currentStock: 200, minimumStock: 40, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Karam Safety Helmet ISI Marked', sku: 'IND-KRM-HELM-ISI', category: 'Industrial & Safety', unitPrice: 420, currentStock: 300, minimumStock: 50, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Allen Cooper Safety Shoes Steel Toe', sku: 'IND-ALC-SHOE-ST', category: 'Industrial & Safety', unitPrice: 1350, currentStock: 150, minimumStock: 25, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Honeywell Chemical Resistant Gloves L (Pair)', sku: 'IND-HON-GLVL-CHM', category: 'Industrial & Safety', unitPrice: 280, currentStock: 500, minimumStock: 100, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Bosch GSB 550W Power Drill Machine', sku: 'IND-BSC-DRILL-550', category: 'Industrial & Safety', unitPrice: 3800, currentStock: 40, minimumStock: 8, warehouseId: whMain.id, createdById: warehouseUser.id },

    // ── Furniture & Storage ──────────────────────────────────────────────────
    { name: 'Godrej Interio Steel Almirah 3 Shelf', sku: 'FRN-GOD-ALM-3SH', category: 'Furniture & Storage', unitPrice: 8500, currentStock: 25, minimumStock: 5, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Nilkamal 24L Storage Crate Heavy Duty', sku: 'FRN-NLK-CRT-24L', category: 'Furniture & Storage', unitPrice: 480, currentStock: 300, minimumStock: 60, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Supreme Jumbo Storage Bin 75L', sku: 'FRN-SUP-BIN-75L', category: 'Furniture & Storage', unitPrice: 950, currentStock: 120, minimumStock: 20, warehouseId: whMain.id, createdById: warehouseUser.id },
    { name: 'Durian Ergo Office Chair with Armrest', sku: 'FRN-DUR-CHR-ERG', category: 'Furniture & Storage', unitPrice: 7200, currentStock: 30, minimumStock: 5, warehouseId: whOffice.id, createdById: warehouseUser.id },
    { name: 'Featherlite 4-Drawer Steel Pedestal', sku: 'FRN-FTL-PDS-4DR', category: 'Furniture & Storage', unitPrice: 5800, currentStock: 20, minimumStock: 4, warehouseId: whOffice.id, createdById: warehouseUser.id },
  ];

  // Insert products sequentially to stay within Supabase session pool limits
  const created: { id: string; name: string }[] = [];
  for (const p of products) {
    const product = await prisma.product.create({
      data: {
        name: p.name,
        sku: p.sku,
        category: p.category,
        unitPrice: p.unitPrice,
        currentStock: p.currentStock,
        minimumStock: p.minimumStock,
        warehouseId: p.warehouseId,
        createdById: p.createdById,
      },
      select: { id: true, name: true },
    });
    created.push(product);
  }

  console.log(`✔ ${created.length} products created across 4 warehouses`);

  // ── Summary ────────────────────────────────────────────────────────────────
  const categories = [...new Set(products.map((p) => p.category))];
  const lowStock = products.filter((p) => p.currentStock <= p.minimumStock);

  console.log('\nSeed complete.');
  console.log({
    users: [admin.email, sales.email, warehouseUser.email, accounts.email],
    warehouses: [whMain.name, whElec.name, whFMCG.name, whOffice.name],
    products: created.length,
    categories: categories,
    lowStockOnSeed: lowStock.length,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
