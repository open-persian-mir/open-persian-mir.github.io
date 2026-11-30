document.addEventListener("DOMContentLoaded", () => {
  document.querySelectorAll(".mir-browser-figure").forEach((fig) => {
    const searchInput = fig.querySelector("[data-mir-search]");
    const filterBtns = Array.from(fig.querySelectorAll("[data-mir-filter]"));
    const cards = Array.from(fig.querySelectorAll(".mir-card"));
    const countEl = fig.querySelector("[data-mir-count]");
    let activeFilter = "all";

    function update() {
      const query = (searchInput?.value || "").trim().toLowerCase();
      let visible = 0;

      cards.forEach((card) => {
        const tags = (card.getAttribute("data-mir-tags") || "").split(",");
        const text = card.getAttribute("data-mir-text") || "";
        const matchesFilter = activeFilter === "all" || tags.includes(activeFilter);
        const matchesQuery = !query || text.includes(query);
        const show = matchesFilter && matchesQuery;

        card.classList.toggle("is-hidden", !show);
        if (show) visible += 1;
      });

      if (countEl) {
        countEl.textContent = `Showing ${visible} of ${cards.length} entries.`;
      }
    }

    searchInput?.addEventListener("input", update);

    filterBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        filterBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        activeFilter = btn.getAttribute("data-mir-filter") || "all";
        update();
      });
    });
  });
});