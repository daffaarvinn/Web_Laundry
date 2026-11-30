/* =========================================================
   Laundry xArvynn — Business Data, Cost Calculator & LocalStorage
   ========================================================= */

const STORAGE_KEY = "laundry_xarvynn_orders_v1";
const DELIVERY_FEE = 8000;

const ORDER_STATUSES = [
  "Diterima",
  "Ditimbang",
  "Dicuci",
  "Dikeringkan",
  "Disetrika",
  "Siap Diambil",
  "Selesai"
];

const SERVICES = [
  {
    id: "cuci-komplit-reguler",
    name: "Cuci Komplit Reguler",
    category: "Kiloan",
    unit: "kg",
    price: 7000,
    durationHours: 48,
    description: "Pencucian higienis, pengeringan mesin, setrika uap rapi, dan pengemasan standar."
  },
  {
    id: "cuci-komplit-express",
    name: "Cuci Komplit Express 6 Jam",
    category: "Express",
    unit: "kg",
    price: 14000,
    durationHours: 6,
    description: "Prioritas antrean mesin dan pengeringan cepat, selesai rapi dalam 6 jam kerja."
  },
  {
    id: "cuci-kering-lipat",
    name: "Cuci Kering Lipat",
    category: "Kiloan",
    unit: "kg",
    price: 5500,
    durationHours: 24,
    description: "Cocok untuk pakaian harian santai, dicuci bersih, dikeringkan, dan dilipat rapi."
  },
  {
    id: "setrika-saja",
    name: "Setrika Uap Saja",
    category: "Kiloan",
    unit: "kg",
    price: 5000,
    durationHours: 24,
    description: "Penyetrikaan uap bertekanan untuk pakaian yang sudah dicuci di rumah."
  },
  {
    id: "bedcover-selimut",
    name: "Bedcover & Selimut Tebal",
    category: "Satuan",
    unit: "pcs",
    price: 25000,
    durationHours: 48,
    description: "Pencucian khusus kapasitas besar dengan pembilasan ganda dan pengeringan menyeluruh."
  },
  {
    id: "dry-clean-jas",
    name: "Perawatan Jas & Gaun",
    category: "Satuan",
    unit: "pcs",
    price: 35000,
    durationHours: 72,
    description: "Pembersihan lembut tanpa merusak struktur kain formal serta pengemasan gantung."
  }
];

const ADDONS = [
  {
    id: "pewangi-premium",
    name: "Pewangi Premium Tahan Lama",
    price: 4000
  },
  {
    id: "anti-noda",
    name: "Treatment Penghilang Noda Khusus",
    price: 6000
  },
  {
    id: "plastik-vakum",
    name: "Kemasan Vakum / Anti Lembap",
    price: 5000
  }
];

const SEED_ORDERS = [
  {
    code: "ARV-2026-1001",
    customerName: "Nadia Kusuma",
    customerPhone: "081298765432",
    customerAddress: "Jl. Melati No. 14, Kemang",
    serviceId: "cuci-komplit-reguler",
    estimatedWeight: 5,
    actualWeight: 5.5,
    addonIds: ["pewangi-premium"],
    pickupMethod: "Antar-Jemput",
    pickupDate: "2026-11-29",
    notes: "Pisahkan kemeja kerja warna putih",
    status: "Disetrika",
    createdAt: "2026-11-29T09:15:00"
  },
  {
    code: "ARV-2026-1002",
    customerName: "Dimas Pratama",
    customerPhone: "085711223344",
    customerAddress: "",
    serviceId: "cuci-komplit-express",
    estimatedWeight: 3.5,
    actualWeight: 3.5,
    addonIds: ["anti-noda"],
    pickupMethod: "Drop-off Outlet",
    pickupDate: "2026-11-30",
    notes: "Noda kopi di kerah baju",
    status: "Siap Diambil",
    createdAt: "2026-11-30T08:30:00"
  },
  {
    code: "ARV-2026-1003",
    customerName: "Siti Rahmawati",
    customerPhone: "081344556677",
    customerAddress: "Komplek Griya Asri Blok B4",
    serviceId: "bedcover-selimut",
    estimatedWeight: 2,
    actualWeight: 2,
    addonIds: ["pewangi-premium", "plastik-vakum"],
    pickupMethod: "Antar-Jemput",
    pickupDate: "2026-11-30",
    notes: "Tolong dikemas terpisah",
    status: "Dicuci",
    createdAt: "2026-11-30T11:20:00"
  }
];

function formatRupiah(amount) {
  const num = Math.round(Number(amount) || 0);
  return "Rp " + num.toLocaleString("id-ID");
}

function getServiceById(serviceId) {
  for (let i = 0; i < SERVICES.length; i++) {
    if (SERVICES[i].id === serviceId) {
      return SERVICES[i];
    }
  }
  return SERVICES[0];
}

function calculateOrderCost(serviceId, weight, addonIds, pickupMethod) {
  const service = getServiceById(serviceId);
  const validWeight = Math.max(0, Number(weight) || 0);
  const subtotal = service.price * validWeight;

  let addonFee = 0;
  if (Array.isArray(addonIds)) {
    for (let i = 0; i < addonIds.length; i++) {
      const addon = ADDONS.find(function (item) {
        return item.id === addonIds[i];
      });
      if (addon) {
        addonFee += addon.price;
      }
    }
  }

  let deliveryFee = 0;
  if (pickupMethod === "Antar-Jemput") {
    deliveryFee = DELIVERY_FEE;
  }

  let discount = 0;
  if (validWeight >= 10) {
    discount = Math.round(subtotal * 0.05);
  }

  const total = Math.max(0, subtotal + addonFee + deliveryFee - discount);

  return {
    service: service,
    weight: validWeight,
    subtotal: subtotal,
    addonFee: addonFee,
    deliveryFee: deliveryFee,
    discount: discount,
    total: total
  };
}

function formatDurationLabel(hours) {
  if (hours < 24) {
    return hours + " Jam";
  }
  const days = Math.round(hours / 24);
  return days + " Hari (" + hours + " Jam)";
}

function getStatusBadgeClass(status) {
  switch (status) {
    case "Siap Diambil":
    case "Selesai":
      return "badge-success";
    case "Dicuci":
    case "Dikeringkan":
    case "Disetrika":
      return "badge-warning";
    default:
      return "badge-info";
  }
}

const LaundryStorage = {
  getOrders: function () {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_ORDERS));
      return SEED_ORDERS.slice();
    }
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  },

  saveOrders: function (orders) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  },

  generateReceiptCode: function () {
    const orders = this.getOrders();
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    const candidate = "ARV-2026-" + randomNum;
    const exists = orders.some(function (order) {
      return order.code === candidate;
    });
    return exists ? this.generateReceiptCode() : candidate;
  },

  addOrder: function (orderData) {
    const orders = this.getOrders();
    orders.unshift(orderData);
    this.saveOrders(orders);
    return orderData;
  },

  updateOrder: function (code, updates) {
    const orders = this.getOrders();
    let updatedOrder = null;
    for (let i = 0; i < orders.length; i++) {
      if (orders[i].code === code) {
        orders[i] = Object.assign({}, orders[i], updates);
        updatedOrder = orders[i];
        break;
      }
    }
    this.saveOrders(orders);
    return updatedOrder;
  },

  deleteOrder: function (code) {
    const orders = this.getOrders().filter(function (order) {
      return order.code !== code;
    });
    this.saveOrders(orders);
  },

  findOrder: function (query) {
    const clean = String(query || "").trim().toLowerCase();
    if (!clean) {
      return null;
    }
    const orders = this.getOrders();
    for (let i = 0; i < orders.length; i++) {
      if (
        orders[i].code.toLowerCase() === clean ||
        orders[i].customerPhone.toLowerCase() === clean
      ) {
        return orders[i];
      }
    }
    return null;
  },

  resetSeed: function () {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_ORDERS));
    return SEED_ORDERS.slice();
  }
};
