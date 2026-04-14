document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("reservation-form");
  const statusBox = document.getElementById("reservation-status");
  const dateSelect = document.getElementById("reservationDate");
  const serviceSelect = document.getElementById("serviceType");
  const dateHelp = document.getElementById("reservation-date-help");
  const notesInput = document.getElementById("notes");
  const notesCount = document.getElementById("notes-count");
  const submitButton = document.getElementById("reservation-submit");
  const previewName = document.getElementById("preview-name");
  const previewDate = document.getElementById("preview-date");
  const previewService = document.getElementById("preview-service");
  const previewSize = document.getElementById("preview-size");

  if (!form || !dateSelect || !serviceSelect) {
    return;
  }

  const serviceRules = {
    almuerzo: {
      days: [6, 0],
      help: "Solo se muestran sábados y domingos para almuerzo."
    },
    cena: {
      days: [4, 5, 6],
      help: "Solo se muestran jueves, viernes y sábados para cena."
    }
  };

  function getTomorrow() {
    const tomorrow = new Date();
    tomorrow.setHours(0, 0, 0, 0);
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow;
  }

  function formatDateValue(date) {
    return date.toISOString().slice(0, 10);
  }

  function formatDateLabel(date) {
    const formatted = new Intl.DateTimeFormat("es-AR", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric"
    }).format(date);

    return formatted.charAt(0).toUpperCase() + formatted.slice(1);
  }

  function getAvailableDates(serviceType, limit = 16) {
    const rule = serviceRules[serviceType];
    const availableDates = [];
    const cursor = getTomorrow();

    if (!rule) {
      return availableDates;
    }

    while (availableDates.length < limit) {
      if (rule.days.includes(cursor.getDay())) {
        availableDates.push(new Date(cursor));
      }

      cursor.setDate(cursor.getDate() + 1);
    }

    return availableDates;
  }

  function populateDateOptions() {
    const currentValue = dateSelect.value;
    const serviceType = serviceSelect.value;
    const options = getAvailableDates(serviceType);

    dateSelect.innerHTML = "";

    options.forEach((date) => {
      const option = document.createElement("option");
      option.value = formatDateValue(date);
      option.textContent = formatDateLabel(date);
      dateSelect.appendChild(option);
    });

    const hasPreviousValue = options.some((date) => formatDateValue(date) === currentValue);
    dateSelect.value = hasPreviousValue ? currentValue : options[0]?.value || "";

    if (dateHelp) {
      dateHelp.textContent =
        serviceRules[serviceType]?.help ||
        "Las fechas disponibles cambian según el servicio elegido.";
    }
  }

  function isAllowedDateForService(serviceType, value) {
    return getAvailableDates(serviceType).some((date) => formatDateValue(date) === value);
  }

  function updatePreview() {
    const formData = new FormData(form);
    const fullName = String(formData.get("fullName") || "").trim();
    const serviceLabel =
      serviceSelect.options[serviceSelect.selectedIndex]?.textContent || "Almuerzo";
    const dateLabel =
      dateSelect.options[dateSelect.selectedIndex]?.textContent || "Elegí una fecha";
    const partySize = Number(formData.get("partySize") || 1);

    previewName.textContent = fullName || "Todavía sin completar";
    previewDate.textContent = dateLabel;
    previewService.textContent = serviceLabel;
    previewSize.textContent = `${partySize} persona${partySize > 1 ? "s" : ""}`;
  }

  function setStatus(message, type) {
    statusBox.textContent = message;
    statusBox.className = `reservation-status is-visible ${type}`;
  }

  function validate() {
    const formData = new FormData(form);
    const fullName = String(formData.get("fullName") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const reservationDate = String(formData.get("reservationDate") || "").trim();
    const serviceType = String(formData.get("serviceType") || "").trim();

    if (fullName.length < 3) {
      return "Ingresá un nombre válido.";
    }

    if (phone.length < 6) {
      return "Ingresá un teléfono válido.";
    }

    if (!reservationDate) {
      return "Elegí una fecha disponible.";
    }

    if (!isAllowedDateForService(serviceType, reservationDate)) {
      if (serviceType === "almuerzo") {
        return "Para almuerzo solo se puede reservar sábados o domingos.";
      }

      if (serviceType === "cena") {
        return "Para cena solo se puede reservar jueves, viernes o sábados.";
      }
    }

    return "";
  }

  form.addEventListener("input", () => {
    notesCount.textContent = notesInput.value.length;
    updatePreview();
  });

  serviceSelect.addEventListener("change", () => {
    populateDateOptions();
    updatePreview();
  });

  dateSelect.addEventListener("change", updatePreview);
  form.addEventListener("change", updatePreview);

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const errorMessage = validate();
    if (errorMessage) {
      setStatus(errorMessage, "error");
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Enviando...";

    const payload = Object.fromEntries(new FormData(form).entries());

    try {
      const response = await fetch("/api/reservas", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
      });

      const data = await response.json();

      if (!response.ok || !data.ok) {
        throw new Error(data.message || "No se pudo guardar la reserva.");
      }

      form.reset();
      notesCount.textContent = "0";
      populateDateOptions();
      updatePreview();
      setStatus(data.message, "success");
    } catch (error) {
      setStatus(error.message, "error");
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Enviar solicitud";
    }
  });

  populateDateOptions();
  updatePreview();
});
