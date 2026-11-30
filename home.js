/* =========================================================
   Laundry xArvynn — Home Page Logic (Catalog & Quick Estimator)
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  renderServiceCards("Semua");
  initQuickCalculator();
  initCategoryFilter();
});

function renderServiceCards(selectedCategory) {
  const grid = document.getElementById("servicesGrid");
  if (!grid) {
    return;
  }

  grid.innerHTML = "";
  const filteredServices = SERVICES.filter(function (service) {
    return selectedCategory === "Semua" || service.category === selectedCategory;
  });

  filteredServices.forEach(function (service) {
    const card = document.createElement("article");
    card.className = "card service-card";
    card.innerHTML =
      '<div>' +
        '<span class="service-category">' + service.category + "</span>" +
        "<h3>" + service.name + "</h3>" +
        '<p class="service-desc">' + service.description + "</p>" +
      "</div>" +
      "<div>" +
        '<div class="service-meta">' +
          '<span class="service-price">' + formatRupiah(service.price) + " <small>/ " + service.unit + "</small></span>" +
          '<span class="service-duration">Estimasi ' + formatDurationLabel(service.durationHours) + "</span>" +
        "</div>" +
        '<a href="booking.html?service=' + encodeURIComponent(service.id) + '" class="btn btn-secondary" style="width: 100%;">Pilih Layanan Ini</a>' +
      "</div>";
    grid.appendChild(card);
  });
}

function initCategoryFilter() {
  $(".filter-btn").on("click", function () {
    const category = $(this).data("category");
    $(".filter-btn").removeClass("active");
    $(this).addClass("active");

    $("#servicesGrid").fadeOut(140, function () {
      renderServiceCards(category);
      $(this).fadeIn(180);
    });
  });
}

function initQuickCalculator() {
  const serviceSelect = document.getElementById("calcService");
  const weightInput = document.getElementById("calcWeight");
  const addonsWrap = document.getElementById("calcAddons");

  if (!serviceSelect || !weightInput || !addonsWrap) {
    return;
  }

  SERVICES.forEach(function (service) {
    const option = document.createElement("option");
    option.value = service.id;
    option.textContent = service.name + " (" + formatRupiah(service.price) + "/" + service.unit + ")";
    serviceSelect.appendChild(option);
  });

  ADDONS.forEach(function (addon) {
    const label = document.createElement("label");
    label.className = "checkbox-item";
    label.innerHTML =
      '<span class="checkbox-left">' +
        '<input type="checkbox" name="calcAddon" value="' + addon.id + '">' +
        "<span>" + addon.name + "</span>" +
      "</span>" +
      '<span class="checkbox-price">+' + formatRupiah(addon.price) + "</span>";
    addonsWrap.appendChild(label);
  });

  function updateQuickEstimate() {
    const serviceId = serviceSelect.value;
    const weight = Math.max(0.5, Number(weightInput.value) || 0);
    const selectedAddons = [];
    const checkedBoxes = addonsWrap.querySelectorAll('input[name="calcAddon"]:checked');
    for (let i = 0; i < checkedBoxes.length; i++) {
      selectedAddons.push(checkedBoxes[i].value);
    }

    const result = calculateOrderCost(serviceId, weight, selectedAddons, "Drop-off Outlet");

    document.getElementById("calcUnitLabel").textContent = result.service.unit;
    document.getElementById("calcSummaryService").textContent = result.service.name;
    document.getElementById("calcSummaryBase").textContent = formatRupiah(result.subtotal);
    document.getElementById("calcSummaryAddon").textContent = formatRupiah(result.addonFee);
    document.getElementById("calcSummaryDuration").textContent = formatDurationLabel(result.service.durationHours);
    document.getElementById("calcSummaryTotal").textContent = formatRupiah(result.total);

    const discountRow = document.getElementById("calcDiscountRow");
    if (result.discount > 0) {
      discountRow.classList.remove("hidden");
      document.getElementById("calcSummaryDiscount").textContent = "- " + formatRupiah(result.discount);
    } else {
      discountRow.classList.add("hidden");
    }

    const proceedBtn = document.getElementById("calcProceedBtn");
    proceedBtn.href =
      "booking.html?service=" +
      encodeURIComponent(serviceId) +
      "&weight=" +
      encodeURIComponent(weight);
  }

  serviceSelect.addEventListener("change", updateQuickEstimate);
  weightInput.addEventListener("input", updateQuickEstimate);
  addonsWrap.addEventListener("change", updateQuickEstimate);

  updateQuickEstimate();
}
