document.addEventListener("DOMContentLoaded", () => {
  const buttons = document.querySelectorAll("[data-tab-target]");
  const panels = document.querySelectorAll("[data-tab-panel]");

  buttons.forEach((button) => {
    button.addEventListener("click", () => {
      const target = button.dataset.tabTarget;

      buttons.forEach((item) => item.classList.remove("active"));
      panels.forEach((panel) => {
        panel.classList.toggle("is-visible", panel.dataset.tabPanel === target);
      });

      button.classList.add("active");
    });
  });
});
