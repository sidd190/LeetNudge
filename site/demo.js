const hints = [
  "Pause after reading 6. Which number would turn it into 8?",
  "On the next step you see 2. What from the previous step would tell you that you’ve found a pair?",
  "As you scan, remember each earlier value. For every new value, look up the difference between 8 and that value before adding it."
];
const buttons = [...document.querySelectorAll("[data-step]")];
const cells = [...document.querySelectorAll(".trace span")];

buttons.forEach((button, index) => {
  button.addEventListener("click", () => {
    buttons.forEach((item) => item.setAttribute("aria-pressed", String(item === button)));
    cells.forEach((cell, cellIndex) => {
      cell.classList.toggle("traced", cellIndex <= Math.min(index, 1));
      cell.classList.toggle("paired", index === 2 && cellIndex <= 1);
    });
    document.getElementById("demo-hint").textContent = hints[index];
  });
});
