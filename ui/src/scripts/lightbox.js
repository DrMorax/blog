function getOrCreateDialog() {
  let dialog = document.getElementById("post-lightbox");
  if (dialog) return dialog;

  dialog = document.createElement("dialog");
  dialog.id = "post-lightbox";
  dialog.className = "post-lightbox";
  dialog.setAttribute("aria-label", "Image preview");
  dialog.innerHTML = `
    <div class="lightbox-frame">
      <button type="button" class="lightbox-close" aria-label="Close image preview">&times;</button>
      <button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous image">&#8249;</button>
      <figure class="lightbox-figure">
        <img class="lightbox-img" alt="" />
        <figcaption class="lightbox-caption"></figcaption>
      </figure>
      <button type="button" class="lightbox-nav lightbox-next" aria-label="Next image">&#8250;</button>
    </div>
  `;
  document.body.append(dialog);
  return dialog;
}

export function initLightbox(container) {
  const images = Array.from(container.querySelectorAll(".post-prose img"));
  if (!images.length) return;

  const dialog = getOrCreateDialog();
  const imgEl = dialog.querySelector(".lightbox-img");
  const captionEl = dialog.querySelector(".lightbox-caption");
  const closeBtn = dialog.querySelector(".lightbox-close");
  const prevBtn = dialog.querySelector(".lightbox-prev");
  const nextBtn = dialog.querySelector(".lightbox-next");

  let activeIndex = 0;
  let loadToken = 0;

  function render(index) {
    activeIndex = (index + images.length) % images.length;
    const token = ++loadToken;
    const source = images[activeIndex];
    const previewSrc = source.currentSrc || source.src;
    const fullSrc = source.dataset.fullSrc || previewSrc;

    imgEl.alt = source.alt || "";
    if (fullSrc === previewSrc) {
      imgEl.src = fullSrc;
    } else {
      // Show the already-loaded inline image immediately, then swap in the full-resolution original.
      imgEl.src = previewSrc;
      const hiRes = new Image();
      hiRes.decoding = "async";
      hiRes.onload = () => {
        if (token === loadToken) {
          imgEl.src = fullSrc;
        }
      };
      hiRes.src = fullSrc;
      if (hiRes.complete && hiRes.naturalWidth > 0) {
        imgEl.src = fullSrc;
      }
    }

    const parts = [];
    if (source.alt) parts.push(source.alt);
    if (images.length > 1) parts.push(`${activeIndex + 1} / ${images.length}`);
    captionEl.textContent = parts.join(" - ");
    captionEl.hidden = parts.length === 0;

    const showNav = images.length > 1;
    prevBtn.hidden = !showNav;
    nextBtn.hidden = !showNav;
  }

  function openAt(index) {
    render(index);
    if (!dialog.open) dialog.showModal();
  }

  const cleanups = [];
  images.forEach((img, index) => {
    img.classList.add("zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    if (!img.hasAttribute("aria-label")) {
      img.setAttribute(
        "aria-label",
        img.alt ? `Enlarge image: ${img.alt}` : "Enlarge image",
      );
    }

    const onClick = () => openAt(index);
    const onKeyDown = (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openAt(index);
      }
    };

    img.addEventListener("click", onClick);
    img.addEventListener("keydown", onKeyDown);
    cleanups.push(() => {
      img.removeEventListener("click", onClick);
      img.removeEventListener("keydown", onKeyDown);
    });
  });

  const onClose = () => dialog.close();
  const onPrev = () => render(activeIndex - 1);
  const onNext = () => render(activeIndex + 1);
  const onBackdropClick = (event) => {
    if (event.target === dialog) dialog.close();
  };
  const onDialogKeyDown = (event) => {
    if (!dialog.open || images.length <= 1) return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      render(activeIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      render(activeIndex + 1);
    }
  };

  closeBtn.addEventListener("click", onClose);
  prevBtn.addEventListener("click", onPrev);
  nextBtn.addEventListener("click", onNext);
  dialog.addEventListener("click", onBackdropClick);
  dialog.addEventListener("keydown", onDialogKeyDown);

  return () => {
    cleanups.forEach((fn) => fn());
    closeBtn.removeEventListener("click", onClose);
    prevBtn.removeEventListener("click", onPrev);
    nextBtn.removeEventListener("click", onNext);
    dialog.removeEventListener("click", onBackdropClick);
    dialog.removeEventListener("keydown", onDialogKeyDown);
    if (dialog.open) dialog.close();
  };
}
