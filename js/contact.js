document.addEventListener("DOMContentLoaded", function () {
  const form = document.querySelector("[data-contact-form]");
  if (!form) {
    return;
  }

  const fields = Array.from(form.querySelectorAll("[data-contact-field]"));
  const requiredFields = [
    form.querySelector("#contact-name"),
    form.querySelector("#contact-email"),
    form.querySelector("#contact-subject"),
    form.querySelector("#contact-message")
  ];
  const nameField = form.querySelector("#contact-name");
  const messageField = form.querySelector("#contact-message");
  const characterCount = form.querySelector("[data-character-count]");
  const status = form.closest(".contact-form-panel").querySelector("[data-contact-status]");
  const submitButton = form.querySelector("[data-contact-submit]");
  const submitLabel = form.querySelector("[data-submit-label]");
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let isSending = false;

  function getErrorMessage(field) {
    const value = field.value.trim();

    if (field.id === "contact-name" && !value) {
      return "Please enter your full name.";
    }

    if (field.id === "contact-email") {
      if (!value) {
        return "Please enter your email address.";
      }
      if (!emailPattern.test(value)) {
        return "Please enter a valid email address.";
      }
    }

    if (field.id === "contact-subject" && !value) {
      return "Please choose a subject.";
    }

    if (field.id === "contact-message") {
      if (!value) {
        return "Please enter a message.";
      }
      if (value.length < 10) {
        return "Your message must be at least 10 characters.";
      }
      if (field.value.length > 500) {
        return "Your message must be 500 characters or fewer.";
      }
    }

    return "";
  }

  function validateField(field) {
    const errorMessage = getErrorMessage(field);
    const errorElement = form.querySelector('[data-error-for="' + field.id + '"]');
    field.setAttribute("aria-invalid", String(Boolean(errorMessage)));
    errorElement.textContent = errorMessage;
    return !errorMessage;
  }

  function updateCharacterCount() {
    characterCount.textContent = messageField.value.length + " / 500";
  }

  function hidePreviousStatus() {
    if (status.dataset.state === "success") {
      status.hidden = true;
      status.removeAttribute("data-state");
      status.textContent = "";
    }
  }

  fields.forEach(function (field) {
    field.addEventListener("blur", function () {
      validateField(field);
    });

    field.addEventListener("input", function () {
      hidePreviousStatus();
      if (field.id === "contact-message") {
        updateCharacterCount();
      }
      if (field.getAttribute("aria-invalid") === "true") {
        validateField(field);
      }
    });

    field.addEventListener("change", function () {
      hidePreviousStatus();
      if (field.getAttribute("aria-invalid") === "true") {
        validateField(field);
      }
    });
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (isSending) {
      return;
    }

    const isValid = requiredFields.map(validateField).every(Boolean);
    if (!isValid) {
      const firstInvalidField = form.querySelector('[aria-invalid="true"]');
      if (firstInvalidField) {
        firstInvalidField.focus();
      }
      return;
    }

    isSending = true;
    const name = nameField.value.trim();
    form.setAttribute("aria-busy", "true");
    status.hidden = false;
    status.dataset.state = "loading";
    status.textContent = "Sending your message...";
    submitButton.disabled = true;
    submitButton.classList.add("is-loading");
    submitLabel.textContent = "Sending...";
    fields.forEach(function (field) {
      field.disabled = true;
    });

    window.setTimeout(function () {
      form.reset();
      fields.forEach(function (field) {
        field.disabled = false;
        field.setAttribute("aria-invalid", "false");
        const errorElement = form.querySelector('[data-error-for="' + field.id + '"]');
        errorElement.textContent = "";
      });
      updateCharacterCount();
      form.removeAttribute("aria-busy");
      submitButton.disabled = false;
      submitButton.classList.remove("is-loading");
      submitLabel.textContent = "Send Message";
      status.dataset.state = "success";
      status.textContent = "Thank you, " + name + "! Your message is ready for our team. We will be in touch soon.";
      isSending = false;
    }, 1000);
  });

  updateCharacterCount();
});
