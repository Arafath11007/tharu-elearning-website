// Add, remove and move the rows of a repeated list.
document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  const box = button && button.closest("[data-rows]");
  if (!box) return;
  const row = button.closest("[data-rows-item]");
  const note = box.querySelector("[data-rows-note]");
  if (button.matches("[data-rows-add]")) {
    button.before(box.querySelector("template").content.cloneNode(true));
    button.previousElementSibling.querySelector("input, select, textarea").focus();
  } else if (button.matches("[data-rows-remove]")) {
    row.remove();
    note.textContent = "Removed from this form. Save to keep the change, or select Cancel to get it back.";
    box.querySelector("[data-rows-add]").focus();
  } else if (button.matches("[data-rows-up]")) {
    const above = row.previousElementSibling;
    if (above) above.before(row);
    button.focus();
  }
});

// A chosen file is checked before anything is sent, so nothing typed gets lost.
document.addEventListener("change", (event) => {
  const input = event.target;
  if (!input.matches("input[type=file][data-max-bytes]")) return;
  const file = input.files[0];
  const tooLarge = file && file.size > Number(input.dataset.maxBytes);
  input.setCustomValidity(tooLarge ? "This file is larger than 5 MB. Choose a smaller one." : "");
  input.reportValidity();

  // A new photo is the teacher's own, so it needs no "placeholder" mark.
  const mark = input.dataset.unticks && input.form.elements[input.dataset.unticks];
  if (!mark) return;
  if (file && !tooLarge) {
    input.dataset.ticked ??= mark.checked;
    mark.checked = false;
  } else if (input.dataset.ticked) {
    mark.checked = input.dataset.ticked === "true";
    delete input.dataset.ticked;
  }
});

// SQLAdmin asks about "course 4". Name the entries instead. Its scripts call this by name.
const prepareDialog = window.prepareDeleteModal;
window.prepareDeleteModal = (element) => {
  prepareDialog(element);
  const trigger = element[0];
  const row = trigger.closest("tr");
  const rows = row ? [row] : [...document.querySelectorAll("tr:has(.select-box:checked)")];
  const titles = trigger.id === "action-delete" || row
    ? rows.map((item) => item.querySelector("[data-entry-title]")?.textContent)
    : [document.querySelector("[data-entry-title]")?.textContent];
  const text = document.getElementById("modal-delete-text");
  const list = document.getElementById("modal-delete-names");
  const remove = document.getElementById("modal-delete-button");
  list.hidden = titles.length < 2;
  list.replaceChildren(...titles.map((title) => Object.assign(document.createElement("li"), { textContent: title })));
  remove.disabled = titles.length === 0;
  if (titles.length === 0) text.textContent = "Tick one or more entries first.";
  else if (titles.length === 1) text.textContent = `Remove "${titles[0]}"?`;
  else text.textContent = `Remove these ${titles.length} entries?`;
};
