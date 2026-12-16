export function isAdminRole() {
  try {
    return localStorage.getItem("role") === "admin";
  } catch {
    return false;
  }
}

export function syncAdminOnly(container = document) {
  const elements = container.querySelectorAll("[data-admin-only]");
  if (!elements.length) return;

  const visible = isAdminRole();
  elements.forEach((el) => {
    el.hidden = !visible;
  });
}

export function initAdminOnly() {
  syncAdminOnly(document);
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === "role") {
      syncAdminOnly(document);
    }
  });
}
