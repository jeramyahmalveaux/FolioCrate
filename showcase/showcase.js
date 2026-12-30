// Enhance the list of full-size screenshot links into a manual tour.
const tour = document.querySelector(".tour");
const slides = [...tour.querySelectorAll(".screens figure")];
const viewer = tour.querySelector("dialog");
const original = viewer.querySelector(".original");
const image = original.querySelector("img");
const controls = tour.querySelector(".tour-head .controls");
let current = 0;

function show(index) {
  current = (index + slides.length) % slides.length;
  slides.forEach((slide, i) => { slide.hidden = i !== current; });

  const slide = slides[current];
  const status = viewer.open ? viewer : controls;
  const number = String(current + 1).padStart(2, "0");
  status.querySelector("strong").textContent = slide.querySelector("figcaption").textContent;
  status.querySelector(".count").textContent = number + " / " + String(slides.length).padStart(2, "0");

  if (viewer.open) {
    original.href = slide.querySelector("a").href;
    image.src = original.href;
    image.alt = slide.querySelector("img").alt;
  }
}

tour.querySelectorAll("[data-step]").forEach(button => {
  button.addEventListener("click", () => show(current + Number(button.dataset.step)));
});

tour.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
    event.preventDefault();
    const onSlide = event.target.closest(".screen");
    show(current + (event.key === "ArrowRight" ? 1 : -1));
    if (onSlide) slides[current].querySelector("a").focus({ preventScroll: true });
  }
});

slides.forEach(slide => {
  slide.querySelector("figcaption").hidden = true;
  if (!viewer.showModal) return;
  const link = slide.querySelector("a");
  link.setAttribute("aria-haspopup", "dialog");
  link.addEventListener("click", event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    viewer.showModal();
    show(current);
  });
});

viewer.querySelector(".close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", event => {
  if (event.target === viewer) viewer.close();
});
viewer.addEventListener("close", () => {
  show(current);
  slides[current].querySelector("a").focus({ preventScroll: true });
});

show(0);
controls.hidden = false;
