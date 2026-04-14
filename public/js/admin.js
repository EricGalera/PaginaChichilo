document.addEventListener("DOMContentLoaded", () => {
  const fileInputs = document.querySelectorAll("[data-file-label-target]");

  fileInputs.forEach((input) => {
    input.addEventListener("change", () => {
      const targetId = input.dataset.fileLabelTarget;
      const label = document.getElementById(targetId);

      if (!label) {
        return;
      }

      label.textContent = input.files.length > 0 ? input.files[0].name : "Sin archivo nuevo";
    });
  });
});
