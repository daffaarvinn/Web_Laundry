/* =========================================================
   Laundry xArvynn — Global UI Interactions
   ========================================================= */

document.addEventListener("DOMContentLoaded", function () {
  const yearEl = document.getElementById("currentYear");
  if (yearEl) {
    yearEl.textContent = new Date().getFullYear();
  }

  const navToggle = document.getElementById("navToggle");
  const mainNav = document.getElementById("mainNav");
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      const isOpen = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", String(isOpen));
    });
  }
});

function showToast(message, type) {
  const variantClass = type === "error" ? "toast-error" : "toast-success";
  const $toast = $("<div></div>")
    .addClass("toast-item " + variantClass)
    .text(message)
    .hide();

  $("#toastContainer").append($toast);
  $toast.fadeIn(200);

  setTimeout(function () {
    $toast.fadeOut(300, function () {
      $(this).remove();
    });
  }, 3200);
}
