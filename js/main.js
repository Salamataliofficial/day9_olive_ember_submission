/* Day 9 — Interactive menu filter */
(() => {
    const ALL_CATEGORY = "all";
    const filterControls = document.getElementById("menu-filter");
    const filterButtons = document.querySelectorAll(".filter-button");
    const menuCards = document.querySelectorAll(".menu-card[data-category]");
    const filterStatus = document.getElementById("menu-filter-status");

    function updateMenu(category) {
        let visibleCount = 0;

        // "All" bypasses the category check; otherwise match the card's data attribute.
        menuCards.forEach(card => {
            const matchesCategory = category === ALL_CATEGORY || card.dataset.category === category;
            card.hidden = !matchesCategory;
            if (matchesCategory) visibleCount++;
        });

        // aria-pressed drives both the CSS highlight and accessible selection state.
        filterButtons.forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.filter === category));
        });
        filterStatus.textContent = "Showing " + visibleCount + " of " + menuCards.length + " dishes";
    }

    function handleFilterClick(event) {
        updateMenu(event.currentTarget.dataset.filter);
    }

    filterButtons.forEach(button => button.addEventListener("click", handleFilterClick));

    // Reveal controls only after setup; without JS, all dishes remain available.
    updateMenu(ALL_CATEGORY);
    filterControls.hidden = false;
})();
