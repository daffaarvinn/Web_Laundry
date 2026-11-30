/* =========================================================
   Laundry xArvynn — Order Tracking & Status Monitoring
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  initTrackingPage();
});

function initTrackingPage() {
  const searchForm = document.getElementById("trackingSearchForm");
  const queryInput = document.getElementById("trackingQuery");
  const errorEl = document.getElementById("errorTrackingQuery");

  renderRecentOrdersTable();

  const params = new URLSearchParams(window.location.search);
  const codeParam = params.get("code");
  if (codeParam) {
    queryInput.value = codeParam;
    const found = LaundryStorage.findOrder(codeParam);
    if (found) {
      displayTrackedOrder(found);
    }
  }

  if (searchForm) {
    searchForm.addEventListener("submit", function (event) {
      event.preventDefault();
      const query = queryInput.value.trim();

      if (query.length < 4) {
        queryInput.classList.add("is-invalid");
        errorEl.textContent = "Masukkan kode resi atau nomor WhatsApp minimal 4 karakter.";
        return;
      }

      queryInput.classList.remove("is-invalid");
      errorEl.textContent = "";

      const order = LaundryStorage.findOrder(query);
      if (!order) {
        $("#trackingResultSection").slideUp(150);
        showToast("Pesanan dengan kode atau nomor tersebut tidak ditemukan.", "error");
        return;
      }

      displayTrackedOrder(order);
    });
  }
}

function displayTrackedOrder(order) {
  const calc = calculateOrderCost(
    order.serviceId,
    order.actualWeight,
    order.addonIds,
    order.pickupMethod
  );

  document.getElementById("trackReceiptBadge").textContent = order.code;
  document.getElementById("trackCustomerName").textContent = order.customerName + " (" + order.customerPhone + ")";
  document.getElementById("trackOrderDate").textContent = "Tanggal Masuk: " + order.pickupDate;

  const statusBadge = document.getElementById("trackCurrentStatusBadge");
  statusBadge.textContent = order.status;
  statusBadge.className = "badge " + getStatusBadgeClass(order.status);

  // Render 7-step progress bar
  const stepperEl = document.getElementById("trackingStepper");
  stepperEl.innerHTML = "";
  const currentIndex = ORDER_STATUSES.indexOf(order.status);

  for (let i = 0; i < ORDER_STATUSES.length; i++) {
    const stepDiv = document.createElement("div");
    let stepClass = "step-item";
    if (i < currentIndex) {
      stepClass += " completed";
    } else if (i === currentIndex) {
      stepClass += " current";
    }
    stepDiv.className = stepClass;
    stepDiv.innerHTML =
      '<span class="step-number">' + (i + 1) + "</span>" +
      '<span class="step-label">' + ORDER_STATUSES[i] + "</span>";
    stepperEl.appendChild(stepDiv);
  }

  document.getElementById("trackServiceName").textContent = calc.service.name;
  document.getElementById("trackPickupMethod").textContent = order.pickupMethod;
  document.getElementById("trackEstWeight").textContent = order.estimatedWeight + " " + calc.service.unit;
  document.getElementById("trackActualWeight").textContent = order.actualWeight + " " + calc.service.unit;
  document.getElementById("trackNotes").textContent = order.notes ? order.notes : "-";

  document.getElementById("trackSubtotal").textContent = formatRupiah(calc.subtotal);
  document.getElementById("trackAddonFee").textContent = formatRupiah(calc.addonFee);
  document.getElementById("trackDeliveryFee").textContent = formatRupiah(calc.deliveryFee);
  document.getElementById("trackDiscount").textContent = calc.discount > 0 ? "- " + formatRupiah(calc.discount) : "Rp 0";
  document.getElementById("trackTotalCost").textContent = formatRupiah(calc.total);

  $("#trackingResultSection").removeClass("hidden").hide().fadeIn(220);
}

function renderRecentOrdersTable() {
  const tbody = document.getElementById("recentOrdersBody");
  if (!tbody) {
    return;
  }

  const orders = LaundryStorage.getOrders();
  tbody.innerHTML = "";

  if (orders.length === 0) {
    tbody.innerHTML = '<tr><td colspan="7" class="text-muted">Belum ada data pesanan tersimpan.</td></tr>';
    return;
  }

  orders.forEach(function (order) {
    const calc = calculateOrderCost(
      order.serviceId,
      order.actualWeight,
      order.addonIds,
      order.pickupMethod
    );

    const tr = document.createElement("tr");
    tr.innerHTML =
      "<td><strong>" + order.code + "</strong></td>" +
      "<td>" + order.customerName + "<br><small class=\"text-muted\">" + order.customerPhone + "</small></td>" +
      "<td>" + calc.service.name + "</td>" +
      "<td>" + order.actualWeight + " " + calc.service.unit + "</td>" +
      "<td><strong>" + formatRupiah(calc.total) + "</strong></td>" +
      '<td><span class="badge ' + getStatusBadgeClass(order.status) + '">' + order.status + "</span></td>" +
      '<td><button type="button" class="btn btn-secondary btn-sm track-select-btn" data-code="' + order.code + '">Lihat Detail</button></td>';
    tbody.appendChild(tr);
  });

  $(".track-select-btn").on("click", function () {
    const code = $(this).data("code");
    const order = LaundryStorage.findOrder(code);
    if (order) {
      $("#trackingQuery").val(code);
      displayTrackedOrder(order);
      $("html, body").animate({ scrollTop: $("#trackingResultSection").offset().top - 90 }, 250);
    }
  });
}
