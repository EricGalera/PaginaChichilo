document.addEventListener("DOMContentLoaded", () => {
  const flash = document.querySelector("[data-flash]");
  const closeButton = document.querySelector("[data-flash-close]");

  if (flash && closeButton) {
    closeButton.addEventListener("click", () => {
      flash.remove();
    });
  }
});
