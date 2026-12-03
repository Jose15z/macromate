/* Applies the saved theme before first paint (external file: the CSP does
   not allow inline scripts). Mirrors the logic in src/theme.jsx. */
(function () {
  var pref = "system";
  try {
    pref = localStorage.getItem("mm_theme") || "system";
  } catch (e) {
    /* storage blocked */
  }
  var dark =
    pref === "dark" ||
    (pref === "system" &&
      window.matchMedia &&
      window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.setAttribute("data-theme", dark ? "dark" : "light");
})();
