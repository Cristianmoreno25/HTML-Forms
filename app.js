document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("epsCensoForm");
  const submitButton = document.getElementById("btnEnviar");
  const successMessage = document.getElementById("formSuccessMessage");

  if (!form || !submitButton || !successMessage) {
    return;
  }

  const conditionalRules = [
    { controllerName: "beneficiariosCargo", showWhen: "Si", groupId: "grupo-numBeneficiarios", fieldIds: ["numBeneficiarios"] },
    { controllerName: "cambioEps", showWhen: "Si", groupId: "grupo-motivoCambio", fieldIds: ["motivoCambio"] },
    { controllerName: "diagnosticoCronico", showWhen: "Si", groupId: "grupo-diagnosticoPrincipal", fieldIds: ["diagnosticoPrincipal"] },
    { controllerName: "discapacidad", showWhen: "Si", groupId: "grupo-tipoDiscapacidad", fieldIds: ["tipoDiscapacidad"] },
    { controllerName: "gestante", showWhen: "Si", groupId: "grupo-semanasGestacion", fieldIds: ["semanasGestacion"] },
    { controllerName: "actividadFisica", showWhen: "Si", groupId: "grupo-frecuenciaActividad", fieldIds: ["frecuenciaActividad"] },
    { controllerName: "solicitoCita", showWhen: "Si", groupId: "grupo-tiempoCita", fieldIds: ["tiempoCita"] },
    { controllerName: "servicioNegado", showWhen: "Si", groupId: "grupo-servicioNegado", fieldIds: ["detalleServicioNegado"] },
    { controllerName: "presentoPqr", showWhen: "Si", groupId: "grupo-estadoPqr", fieldIds: ["estadoPqr"] }
  ];

  function getErrorElementByField(field) {
    return document.getElementById(`error-${field.id}`);
  }

  function getErrorElementByRadioName(name) {
    return document.getElementById(`error-${name}`);
  }

  function clearFieldFeedback(field) {
    field.classList.remove("is-valid", "is-invalid");
    field.removeAttribute("aria-invalid");
    const error = getErrorElementByField(field);
    if (error) {
      error.textContent = "";
    }
  }

  function clearRadioFeedback(name) {
    const radios = form.querySelectorAll(`input[type="radio"][name="${name}"]`);
    const group = radios.length > 0 ? radios[0].closest(".form-group") : null;
    const error = getErrorElementByRadioName(name);

    if (group) {
      group.classList.remove("group-valid", "group-invalid");
    }
    if (error) {
      error.textContent = "";
    }
    radios.forEach((radio) => radio.removeAttribute("aria-invalid"));
  }

  function isVisibleField(field) {
    return !field.closest("[hidden]");
  }

  function getSelectedRadioValue(name) {
    const checked = form.querySelector(`input[type="radio"][name="${name}"]:checked`);
    return checked ? checked.value : "";
  }

  function getCustomFieldError(field) {
    if (field.id !== "fechaNacimiento" || !field.value) {
      return "";
    }

    const birthDate = new Date(field.value + "T00:00:00");
    if (Number.isNaN(birthDate.getTime())) {
      return "Fecha invalida.";
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (birthDate > today) {
      return "La fecha no puede ser futura.";
    }

    let age = today.getFullYear() - birthDate.getFullYear();
    const hasNotHadBirthday =
      today.getMonth() < birthDate.getMonth() ||
      (today.getMonth() === birthDate.getMonth() && today.getDate() < birthDate.getDate());

    if (hasNotHadBirthday) {
      age -= 1;
    }

    if (age > 120) {
      return "La edad no puede ser mayor a 120 anos.";
    }

    return "";
  }

  function getNativeFieldError(field) {
    const validity = field.validity;
    if (validity.valueMissing) {
      return "Este campo es obligatorio.";
    }
    if (validity.typeMismatch && field.type === "email") {
      return "Ingrese un correo electronico valido.";
    }
    if (validity.patternMismatch) {
      return "El formato ingresado no es valido.";
    }
    if (validity.tooShort) {
      return `Debe tener al menos ${field.minLength} caracteres.`;
    }
    if (validity.tooLong) {
      return `No debe superar ${field.maxLength} caracteres.`;
    }
    if (validity.rangeUnderflow && field.min) {
      return `El valor minimo es ${field.min}.`;
    }
    if (validity.rangeOverflow && field.max) {
      return `El valor maximo es ${field.max}.`;
    }
    return "";
  }

  function validateField(field, showErrors) {
    if (!isVisibleField(field)) {
      clearFieldFeedback(field);
      return true;
    }

    const customError = getCustomFieldError(field);
    const nativeValid = field.checkValidity();
    const valid = nativeValid && !customError;

    if (showErrors) {
      const error = getErrorElementByField(field);
      const message = customError || getNativeFieldError(field);
      field.classList.toggle("is-valid", valid);
      field.classList.toggle("is-invalid", !valid);
      field.setAttribute("aria-invalid", String(!valid));
      if (error) {
        error.textContent = valid ? "" : message;
      }
    }

    return valid;
  }

  function validateRadioGroup(name, showErrors) {
    const radios = form.querySelectorAll(`input[type="radio"][name="${name}"]`);
    if (radios.length === 0) {
      return true;
    }

    const group = radios[0].closest(".form-group");
    if (group && group.closest("[hidden]")) {
      clearRadioFeedback(name);
      return true;
    }

    const required = Array.from(radios).some((radio) => radio.required);
    if (!required) {
      clearRadioFeedback(name);
      return true;
    }

    const checked = Array.from(radios).some((radio) => radio.checked);
    if (showErrors && group) {
      const error = getErrorElementByRadioName(name);
      group.classList.toggle("group-valid", checked);
      group.classList.toggle("group-invalid", !checked);
      if (error) {
        error.textContent = checked ? "" : "Seleccione una opcion.";
      }
      radios.forEach((radio) => radio.setAttribute("aria-invalid", String(!checked)));
    }

    return checked;
  }

  function updateConditionalRule(rule) {
    const group = document.getElementById(rule.groupId);
    if (!group) {
      return;
    }

    const shouldShow = getSelectedRadioValue(rule.controllerName) === rule.showWhen;
    group.hidden = !shouldShow;

    rule.fieldIds.forEach((fieldId) => {
      const field = document.getElementById(fieldId);
      if (!field) {
        return;
      }

      field.required = shouldShow;
      if (!shouldShow) {
        if (field.type === "checkbox" || field.type === "radio") {
          field.checked = false;
        } else {
          field.value = "";
        }
        clearFieldFeedback(field);
      }
    });
  }

  function applyConditionalRules() {
    conditionalRules.forEach((rule) => updateConditionalRule(rule));
  }

  function getUniqueRadioNames() {
    const names = new Set();
    form.querySelectorAll('input[type="radio"][name]').forEach((radio) => names.add(radio.name));
    return Array.from(names);
  }

  function validateForm(showErrors) {
    let isValid = true;

    const radioNames = getUniqueRadioNames();
    radioNames.forEach((name) => {
      if (!validateRadioGroup(name, showErrors)) {
        isValid = false;
      }
    });

    const fields = form.querySelectorAll("input, select, textarea");
    fields.forEach((field) => {
      if (field.type === "radio") {
        return;
      }
      if (!validateField(field, showErrors)) {
        isValid = false;
      }
    });

    submitButton.disabled = !isValid;
    return isValid;
  }

  form.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.matches('input[type="radio"]')) {
      applyConditionalRules();
      validateRadioGroup(target.name, true);
      validateForm(false);
      return;
    }

    if (target.matches("input, select, textarea")) {
      validateField(target, true);
      validateForm(false);
    }
  });

  form.addEventListener("change", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) {
      return;
    }

    if (target.matches('input[type="radio"]')) {
      applyConditionalRules();
      validateForm(false);
      return;
    }

    if (target.matches("input, select, textarea")) {
      validateField(target, true);
      validateForm(false);
    }
  });

  form.addEventListener(
    "blur",
    (event) => {
      const target = event.target;
      if (!(target instanceof HTMLElement)) {
        return;
      }

      if (target.matches('input[type="radio"]')) {
        validateRadioGroup(target.name, true);
        return;
      }

      if (target.matches("input, select, textarea")) {
        validateField(target, true);
      }
    },
    true
  );

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    successMessage.hidden = true;

    applyConditionalRules();
    const valid = validateForm(true);

    if (!valid) {
      return;
    }

    successMessage.hidden = false;
    successMessage.textContent = "Formulario enviado correctamente. Todos los campos requeridos son validos.";
  });

  applyConditionalRules();
  validateForm(false);
});
