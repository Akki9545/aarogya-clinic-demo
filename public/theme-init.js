(function () {
  try {
    var stored = localStorage.getItem("aarogya-theme");
    var theme = stored === "light" || stored === "dark" ? stored : "dark";
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.classList.toggle("light", theme === "light");
  } catch {
    document.documentElement.setAttribute("data-theme", "dark");
    document.documentElement.classList.remove("light");
  }
})();
