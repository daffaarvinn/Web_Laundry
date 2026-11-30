/* =========================================================
   Laundry xArvynn — Booking Form, Validation & Order Creation
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  initBookingPage();
});

function initBookingPage() {
  const form = document.getElementById("bookingForm");
  const serviceSelect = document.getElementById("bookingService");
  const weightInput = document.getElementById("bookingWeight");
  const pickupMethodSelect = document.getElementById("pickupMethod");
  const pickupDateInput = document.getElementById("pickupDate");
  const addressGroup = document.getElementById("addressGroup");
  const addonsWrap = document.getElementById("bookingAddons");

  if (!form || !serviceSelect) {
    return;
  }

  // Isi daftar layanan
  SERVICES.forEach(function (service) {
    const option = document.createElement("option");
    option.value = service.id;
    option.textContent = service.name + " (" + formatRupiah(service.price) + "/" + service.unit + ")";
    serviceSelect.appendChild(option);
  });

  // Isi layanan tambahan
  ADDONS.forEach(function (addon) {
    const label = document.createElement("label");
    label.className = "checkbox-item";
    label.innerHTML =
      '<span class="checkbox-left">' +
        '<input type="checkbox" name="bookingAddon" value="' + addon.id + '">' +
        "<span>" + addon.name + "</span>" +
      "</span>" +
      '<span class="checkbox-price">+' + formatRupiah(addon.price) + "</span>";
    addonsWrap.appendChild(label);
  });

  // Set default tanggal hari ini
  const todayStr = new Date().toISOString().split("T")[0];
  pickupDateInput.value = todayStr;
  pickupDateInput.min = todayStr;

  // Baca query parameter jika berasal dari halaman Beranda
  const params = new URLSearchParams(window.location.search);
  const paramService = params.get("service");
  const paramWeight = params.get("weight");
  if (paramService) {
    serviceSelect.value = paramService;
  }
  if (paramWeight && Number(paramWeight) > 0) {
    weightInput.value = paramWeight;
  }

  function getSelectedAddons() {
    const selected = [];
    const checkboxes = addonsWrap.querySelectorAll('input[name="bookingAddon"]:checked');
    for (let i = 0; i < checkboxes.length; i++) {
      selected.push(checkboxes[i].value);
    }
    return selected;
  }

  function toggleAddressField() {
    if (pickupMethodSelect.value === "Antar-Jemput") {
      addressGroup.classList.remove("hidden");
    } else {
      addressGroup.classList.add("hidden");
      clearFieldError("customerAddress", "errorCustomerAddress");
    }
  }

  function updateSummary() {
    const serviceId = serviceSelect.value;
    const weight = Number(weightInput.value) || 0;
    const pickupMethod = pickupMethodSelect.value;
    const addonIds = getSelectedAddons();

    const calc = calculateOrderCost(serviceId, weight, addonIds, pickupMethod);

    document.getElementById("bookingUnitLabel").textContent = calc.service.unit;
    document.getElementById("summaryServiceName").textContent = calc.service.name;
    document.getElementById("summaryUnitPrice").textContent = formatRupiah(calc.service.price) + " / " + calc.service.unit;
    document.getElementById("summaryWeight").textContent = calc.weight + " " + calc.service.unit;
    document.getElementById("summarySubtotal").textContent = formatRupiah(calc.subtotal);
    document.getElementById("summaryAddonFee").textContent = formatRupiah(calc.addonFee);
    document.getElementById("summaryEstimate").textContent = formatDurationLabel(calc.service.durationHours);
    document.getElementById("summaryTotal").textContent = formatRupiah(calc.total);

    const deliveryRow = document.getElementById("summaryDeliveryRow");
    if (calc.deliveryFee > 0) {
      deliveryRow.classList.remove("hidden");
      document.getElementById("summaryDeliveryFee").textContent = formatRupiah(calc.deliveryFee);
    } else {
      deliveryRow.classList.add("hidden");
    }

    const discountRow = document.getElementById("summaryDiscountRow");
    if (calc.discount > 0) {
      discountRow.classList.remove("hidden");
      document.getElementById("summaryDiscount").textContent = "- " + formatRupiah(calc.discount);
    } else {
      discountRow.classList.add("hidden");
    }
  }

  serviceSelect.addEventListener("change", updateSummary);
  weightInput.addEventListener("input", updateSummary);
  addonsWrap.addEventListener("change", updateSummary);
  pickupMethodSelect.addEventListener("change", function () {
    toggleAddressField();
    updateSummary();
  });

  toggleAddressField();
  updateSummary();

  // Validasi dan Submit Form
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!validateBookingForm()) {
      showToast("Mohon periksa kembali isian formulir yang belum valid.", "error");
      return;
    }

    const customerName = document.getElementById("customerName").value.trim();
    const customerPhone = document.getElementById("customerPhone").value.trim();
    const customerAddress = document.getElementById("customerAddress").value.trim();
    const serviceId = serviceSelect.value;
    const weight = Number(weightInput.value);
    const pickupMethod = pickupMethodSelect.value;
    const pickupDate = pickupDateInput.value;
    const notes = document.getElementById("orderNotes").value.trim();
    const addonIds = getSelectedAddons();

    const calc = calculateOrderCost(serviceId, weight, addonIds, pickupMethod);
    const receiptCode = LaundryStorage.generateReceiptCode();

    const newOrder = {
      code: receiptCode,
      customerName: customerName,
      customerPhone: customerPhone,
      customerAddress: customerAddress,
      serviceId: serviceId,
      estimatedWeight: weight,
      actualWeight: weight,
      addonIds: addonIds,
      pickupMethod: pickupMethod,
      pickupDate: pickupDate,
      notes: notes,
      status: "Diterima",
      createdAt: new Date().toISOString()
    };

    LaundryStorage.addOrder(newOrder);
    showBookingSuccessModal(newOrder, calc);
    showToast("Pesanan " + receiptCode + " berhasil disimpan.", "success");
  });

  // Modal controls dengan jQuery
  $("#closeSuccessModal, #newBookingBtn").on("click", function () {
    $("#bookingSuccessModal").fadeOut(180);
    form.reset();
    pickupDateInput.value = todayStr;
    toggleAddressField();
    updateSummary();
  });
}

function setFieldError(inputId, errorId, message) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) {
    input.classList.add("is-invalid");
  }
  if (errorEl) {
    errorEl.textContent = message;
  }
}

function clearFieldError(inputId, errorId) {
  const input = document.getElementById(inputId);
  const errorEl = document.getElementById(errorId);
  if (input) {
    input.classList.remove("is-invalid");
  }
  if (errorEl) {
    errorEl.textContent = "";
  }
}

function validateBookingForm() {
  let isValid = true;

  const nameVal = document.getElementById("customerName").value.trim();
  if (nameVal.length < 3) {
    setFieldError("customerName", "errorCustomerName", "Nama pelanggan minimal 3 karakter.");
    isValid = false;
  } else {
    clearFieldError("customerName", "errorCustomerName");
  }

  const phoneVal = document.getElementById("customerPhone").value.trim();
  const phonePattern = /^(08|\+62)[0-9]{8,13}$/;
  if (!phonePattern.test(phoneVal)) {
    setFieldError("customerPhone", "errorCustomerPhone", "Masukkan nomor HP valid (contoh: 081234567890).");
    isValid = false;
  } else {
    clearFieldError("customerPhone", "errorCustomerPhone");
  }

  const weightVal = Number(document.getElementById("bookingWeight").value);
  if (isNaN(weightVal) || weightVal < 0.5 || weightVal > 100) {
    setFieldError("bookingWeight", "errorBookingWeight", "Berat atau jumlah harus antara 0.5 hingga 100.");
    isValid = false;
  } else {
    clearFieldError("bookingWeight", "errorBookingWeight");
  }

  const pickupDateVal = document.getElementById("pickupDate").value;
  const todayStr = new Date().toISOString().split("T")[0];
  if (!pickupDateVal || pickupDateVal < todayStr) {
    setFieldError("pickupDate", "errorPickupDate", "Tanggal masuk/penjemputan tidak boleh di masa lalu.");
    isValid = false;
  } else {
    clearFieldError("pickupDate", "errorPickupDate");
  }

  const pickupMethodVal = document.getElementById("pickupMethod").value;
  const addressVal = document.getElementById("customerAddress").value.trim();
  if (pickupMethodVal === "Antar-Jemput" && addressVal.length < 10) {
    setFieldError("customerAddress", "errorCustomerAddress", "Alamat lengkap minimal 10 karakter wajib diisi untuk layanan antar-jemput.");
    isValid = false;
  } else {
    clearFieldError("customerAddress", "errorCustomerAddress");
  }

  return isValid;
}

function showBookingSuccessModal(order, calc) {
  const html =
    '<div class="receipt-box">' +
      '<div class="receipt-line"><span>Kode Resi</span><strong>' + order.code + "</strong></div>" +
      '<div class="receipt-line"><span>Pelanggan</span><span>' + order.customerName + " (" + order.customerPhone + ")</span></div>" +
      '<div class="receipt-line"><span>Layanan</span><span>' + calc.service.name + "</span></div>" +
      '<div class="receipt-line"><span>Perkiraan Berat</span><span>' + order.estimatedWeight + " " + calc.service.unit + "</span></div>" +
      '<div class="receipt-line"><span>Status Awal</span><span class="badge badge-info">' + order.status + "</span></div>" +
      '<div class="receipt-divider"></div>' +
      '<div class="receipt-line"><strong>Estimasi Total Biaya</strong><strong>' + formatRupiah(calc.total) + "</strong></div>" +
    "</div>";

  $("#modalSuccessContent").html(html);
  $("#goToTrackingBtn").attr("href", "tracking.html?code=" + encodeURIComponent(order.code));
  $("#bookingSuccessModal").css("display", "flex").hide().fadeIn(200);
}
