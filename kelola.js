/* =========================================================
   Laundry xArvynn — Admin & Weight Management Dashboard
   ========================================================= */

let activeStatusFilter = "Semua";
let activeSearchQuery = "";

document.addEventListener("DOMContentLoaded", function () {
  initAdminDashboard();
});

function initAdminDashboard() {
  renderDashboardStats();
  renderAdminTable();

  // Filter status menggunakan jQuery
  $("#statusFilterBar .filter-btn").on("click", function () {
    activeStatusFilter = $(this).data("status");
    $("#statusFilterBar .filter-btn").removeClass("active");
    $(this).addClass("active");
    renderAdminTable();
  });

  // Pencarian cepat
  const searchInput = document.getElementById("adminSearchInput");
  if (searchInput) {
    searchInput.addEventListener("input", function () {
      activeSearchQuery = searchInput.value.trim().toLowerCase();
      renderAdminTable();
    });
  }

  // Reset data demo
  const resetBtn = document.getElementById("resetDemoBtn");
  if (resetBtn) {
    resetBtn.addEventListener("click", function () {
      LaundryStorage.resetSeed();
      renderDashboardStats();
      renderAdminTable();
      showToast("Data demo berhasil dikembalikan ke kondisi awal.", "success");
    });
  }

  // Modal Edit Berat Aktual
  const weightForm = document.getElementById("weightUpdateForm");
  const actualWeightInput = document.getElementById("actualWeightInput");
  if (weightForm && actualWeightInput) {
    actualWeightInput.addEventListener("input", updateWeightModalPreview);

    weightForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const code = document.getElementById("editOrderCode").value;
      const newWeight = Number(actualWeightInput.value);
      const errorEl = document.getElementById("errorActualWeight");

      if (isNaN(newWeight) || newWeight < 0.5 || newWeight > 100) {
        actualWeightInput.classList.add("is-invalid");
        errorEl.textContent = "Berat aktual harus antara 0.5 hingga 100.";
        return;
      }

      actualWeightInput.classList.remove("is-invalid");
      errorEl.textContent = "";

      const order = LaundryStorage.findOrder(code);
      if (!order) {
        return;
      }

      const nextStatus = order.status === "Diterima" ? "Ditimbang" : order.status;
      LaundryStorage.updateOrder(code, {
        actualWeight: newWeight,
        status: nextStatus
      });

      $("#weightModal").fadeOut(180);
      renderDashboardStats();
      renderAdminTable();
      showToast("Berat aktual " + code + " diperbarui menjadi " + newWeight + ".", "success");
    });
  }

  $("#closeWeightModal, #cancelWeightModal").on("click", function () {
    $("#weightModal").fadeOut(180);
  });

  $("#closeReceiptModal, #closeReceiptBtn").on("click", function () {
    $("#receiptModal").fadeOut(180);
  });

  $("#printReceiptBtn").on("click", function () {
    window.print();
  });
}

function renderDashboardStats() {
  const orders = LaundryStorage.getOrders();
  let activeCount = 0;
  let completedCount = 0;
  let totalRevenue = 0;

  for (let i = 0; i < orders.length; i++) {
    const order = orders[i];
    const calc = calculateOrderCost(
      order.serviceId,
      order.actualWeight,
      order.addonIds,
      order.pickupMethod
    );
    totalRevenue += calc.total;

    if (order.status === "Siap Diambil" || order.status === "Selesai") {
      completedCount++;
    } else {
      activeCount++;
    }
  }

  document.getElementById("statTotalOrders").textContent = orders.length;
  document.getElementById("statActiveOrders").textContent = activeCount;
  document.getElementById("statCompletedOrders").textContent = completedCount;
  document.getElementById("statTotalRevenue").textContent = formatRupiah(totalRevenue);
}

function renderAdminTable() {
  const tbody = document.getElementById("adminOrdersBody");
  if (!tbody) {
    return;
  }

  const orders = LaundryStorage.getOrders().filter(function (order) {
    const matchesStatus = activeStatusFilter === "Semua" || order.status === activeStatusFilter;
    const matchesSearch =
      !activeSearchQuery ||
      order.code.toLowerCase().indexOf(activeSearchQuery) !== -1 ||
      order.customerName.toLowerCase().indexOf(activeSearchQuery) !== -1 ||
      order.customerPhone.toLowerCase().indexOf(activeSearchQuery) !== -1;
    return matchesStatus && matchesSearch;
  });

  tbody.innerHTML = "";

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-muted">Tidak ada pesanan yang sesuai dengan filter saat ini.</td></tr>';
    return;
  }

  orders.forEach(function (order) {
    const calc = calculateOrderCost(
      order.serviceId,
      order.actualWeight,
      order.addonIds,
      order.pickupMethod
    );

    let statusOptionsHtml = "";
    for (let i = 0; i < ORDER_STATUSES.length; i++) {
      const st = ORDER_STATUSES[i];
      const selected = st === order.status ? " selected" : "";
      statusOptionsHtml += '<option value="' + st + '"' + selected + ">" + st + "</option>";
    }

    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td><strong>" + order.code + "</strong><br><small class=\"text-muted\">" + order.pickupDate + "</small></td>" +
      "<td>" + order.customerName + "<br><small class=\"text-muted\">" + order.customerPhone + "</small></td>" +
      "<td>" + calc.service.name + "<br><small class=\"text-muted\">" + order.pickupMethod + "</small></td>" +
      "<td><strong>" + order.actualWeight + " " + calc.service.unit + "</strong><br><small class=\"text-muted\">Est: " + order.estimatedWeight + " " + calc.service.unit + "</small></td>" +
      "<td><strong>" + formatRupiah(calc.total) + "</strong></td>" +
      '<td><select class="form-control status-select" data-code="' + order.code + '" aria-label="Ubah status ' + order.code + '">' + statusOptionsHtml + "</select></td>" +
      '<td><div style="display:flex; gap:6px; flex-wrap:wrap;">' +
        '<button type="button" class="btn btn-secondary btn-sm edit-weight-btn" data-code="' + order.code + '">Timbang</button>' +
        '<button type="button" class="btn btn-secondary btn-sm view-receipt-btn" data-code="' + order.code + '">Struk</button>' +
        '<button type="button" class="btn btn-danger btn-sm delete-order-btn" data-code="' + order.code + '">Hapus</button>' +
      "</div></td>";
    tbody.appendChild(tr);
  });

  bindAdminRowEvents();
}

function bindAdminRowEvents() {
  $(".status-select").on("change", function () {
    const code = $(this).data("code");
    const newStatus = $(this).val();
    LaundryStorage.updateOrder(code, { status: newStatus });
    renderDashboardStats();
    showToast("Status " + code + " diubah menjadi " + newStatus + ".", "success");
  });

  $(".edit-weight-btn").on("click", function () {
    const code = $(this).data("code");
    openWeightModal(code);
  });

  $(".view-receipt-btn").on("click", function () {
    const code = $(this).data("code");
    openReceiptModal(code);
  });

  $(".delete-order-btn").on("click", function () {
    const code = $(this).data("code");
    if (confirm("Hapus pesanan " + code + " dari daftar?")) {
      LaundryStorage.deleteOrder(code);
      renderDashboardStats();
      renderAdminTable();
      showToast("Pesanan " + code + " telah dihapus.", "success");
    }
  });
}

function openWeightModal(code) {
  const order = LaundryStorage.findOrder(code);
  if (!order) {
    return;
  }
  const service = getServiceById(order.serviceId);

  document.getElementById("editOrderCode").value = order.code;
  document.getElementById("editOrderInfo").textContent =
    order.code + " — " + order.customerName + " (" + service.name + ")";
  document.getElementById("editUnitLabel").textContent = service.unit;

  const weightInput = document.getElementById("actualWeightInput");
  weightInput.value = order.actualWeight;
  weightInput.classList.remove("is-invalid");
  document.getElementById("errorActualWeight").textContent = "";

  updateWeightModalPreview();
  $("#weightModal").css("display", "flex").hide().fadeIn(180);
}

function updateWeightModalPreview() {
  const code = document.getElementById("editOrderCode").value;
  const order = LaundryStorage.findOrder(code);
  if (!order) {
    return;
  }
  const weightVal = Math.max(0, Number(document.getElementById("actualWeightInput").value) || 0);
  const calc = calculateOrderCost(order.serviceId, weightVal, order.addonIds, order.pickupMethod);
  document.getElementById("previewUpdatedCost").textContent = formatRupiah(calc.total);
}

function openReceiptModal(code) {
  const order = LaundryStorage.findOrder(code);
  if (!order) {
    return;
  }
  const calc = calculateOrderCost(
    order.serviceId,
    order.actualWeight,
    order.addonIds,
    order.pickupMethod
  );

  const html =
    '<div class="receipt-box">' +
      '<div style="text-align:center; margin-bottom:12px;">' +
        "<strong>LAUNDRY xARVYNN</strong><br>" +
        '<small class="text-muted">Struk Resmi Transaksi Laundry</small>' +
      "</div>" +
      '<div class="receipt-divider"></div>' +
      '<div class="receipt-line"><span>Kode Resi</span><strong>' + order.code + "</strong></div>" +
      '<div class="receipt-line"><span>Tanggal Masuk</span><span>' + order.pickupDate + "</span></div>" +
      '<div class="receipt-line"><span>Pelanggan</span><span>' + order.customerName + "</span></div>" +
      '<div class="receipt-line"><span>No. WhatsApp</span><span>' + order.customerPhone + "</span></div>" +
      '<div class="receipt-line"><span>Status</span><span>' + order.status + "</span></div>" +
      '<div class="receipt-divider"></div>' +
      '<div class="receipt-line"><span>' + calc.service.name + " (" + order.actualWeight + " " + calc.service.unit + ")</span><span>" + formatRupiah(calc.subtotal) + "</span></div>" +
      '<div class="receipt-line"><span>Layanan Tambahan</span><span>' + formatRupiah(calc.addonFee) + "</span></div>" +
      '<div class="receipt-line"><span>Antar-Jemput</span><span>' + formatRupiah(calc.deliveryFee) + "</span></div>" +
      '<div class="receipt-line"><span>Diskon Kuantitas</span><span>' + (calc.discount > 0 ? "- " + formatRupiah(calc.discount) : "Rp 0") + "</span></div>" +
      '<div class="receipt-divider"></div>' +
      '<div class="receipt-line" style="font-size:1.08rem;"><strong>TOTAL BAYAR</strong><strong>' + formatRupiah(calc.total) + "</strong></div>" +
    "</div>";

  $("#receiptModalBody").html(html);
  $("#receiptModal").css("display", "flex").hide().fadeIn(180);
}
