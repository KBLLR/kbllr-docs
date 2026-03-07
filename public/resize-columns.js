/**
 * Draggable resizable columns for Starlight docs.
 * Adds drag handles between sidebar ↔ content and content ↔ right sidebar.
 * Persists widths to localStorage.
 */
(function () {
  "use strict";

  const STORAGE_KEY = "cx-sidebar-width";
  const STORAGE_KEY_RIGHT = "cx-right-sidebar-width";
  const MIN_SIDEBAR = 140;
  const MAX_SIDEBAR = 480;
  const MIN_RIGHT = 140;
  const MAX_RIGHT = 400;

  function init() {
    // Only on desktop
    if (window.innerWidth < 1152) return;

    const mainPane = document.querySelector(".main-pane");
    if (!mainPane) return;

    // ── Left sidebar resize ──────────────────────────────────
    const savedWidth = localStorage.getItem(STORAGE_KEY);
    if (savedWidth) {
      document.documentElement.style.setProperty(
        "--sl-sidebar-width",
        savedWidth + "px"
      );
    }

    const handleLeft = document.createElement("div");
    handleLeft.className = "cx-resize-handle";
    handleLeft.setAttribute("role", "separator");
    handleLeft.setAttribute("aria-orientation", "vertical");
    handleLeft.setAttribute("aria-label", "Resize sidebar");
    handleLeft.setAttribute("tabindex", "0");
    mainPane.style.position = "relative";
    mainPane.appendChild(handleLeft);

    let dragging = false;
    let startX = 0;
    let startWidth = 0;

    function getComputedSidebarWidth() {
      return parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue(
          "--sl-sidebar-width"
        )
      );
    }

    handleLeft.addEventListener("mousedown", function (e) {
      e.preventDefault();
      dragging = true;
      startX = e.clientX;
      startWidth = getComputedSidebarWidth();
      handleLeft.classList.add("cx-dragging");
      document.body.classList.add("cx-resizing");
    });

    document.addEventListener("mousemove", function (e) {
      if (!dragging) return;
      const delta = e.clientX - startX;
      const newWidth = Math.min(
        MAX_SIDEBAR,
        Math.max(MIN_SIDEBAR, startWidth + delta)
      );
      document.documentElement.style.setProperty(
        "--sl-sidebar-width",
        newWidth + "px"
      );
      handleLeft.style.left = newWidth + "px";
    });

    document.addEventListener("mouseup", function () {
      if (!dragging) return;
      dragging = false;
      handleLeft.classList.remove("cx-dragging");
      document.body.classList.remove("cx-resizing");
      const finalWidth = getComputedSidebarWidth();
      localStorage.setItem(STORAGE_KEY, Math.round(finalWidth));
    });

    // Keyboard resize support
    handleLeft.addEventListener("keydown", function (e) {
      const step = e.shiftKey ? 40 : 10;
      let current = getComputedSidebarWidth();
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        current = Math.max(MIN_SIDEBAR, current - step);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        current = Math.min(MAX_SIDEBAR, current + step);
      } else return;
      document.documentElement.style.setProperty(
        "--sl-sidebar-width",
        current + "px"
      );
      handleLeft.style.left = current + "px";
      localStorage.setItem(STORAGE_KEY, Math.round(current));
    });

    // Position handle initially
    handleLeft.style.left = getComputedSidebarWidth() + "px";

    // ── Right sidebar (TOC) resize ───────────────────────────
    const rightSidebar = document.querySelector(
      ".right-sidebar-container, .right-sidebar"
    );
    if (rightSidebar) {
      const savedRight = localStorage.getItem(STORAGE_KEY_RIGHT);
      if (savedRight) {
        rightSidebar.style.width = savedRight + "px";
      }

      const handleRight = document.createElement("div");
      handleRight.className = "cx-resize-handle-right";
      handleRight.setAttribute("role", "separator");
      handleRight.setAttribute("aria-orientation", "vertical");
      handleRight.setAttribute("aria-label", "Resize table of contents");
      handleRight.setAttribute("tabindex", "0");
      rightSidebar.style.position = "relative";
      rightSidebar.prepend(handleRight);

      let draggingRight = false;
      let startXR = 0;
      let startWidthR = 0;

      handleRight.addEventListener("mousedown", function (e) {
        e.preventDefault();
        draggingRight = true;
        startXR = e.clientX;
        startWidthR = rightSidebar.offsetWidth;
        handleRight.classList.add("cx-dragging");
        document.body.classList.add("cx-resizing");
      });

      document.addEventListener("mousemove", function (e) {
        if (!draggingRight) return;
        // Right sidebar grows to the left, so delta is inverted
        const delta = startXR - e.clientX;
        const newWidth = Math.min(
          MAX_RIGHT,
          Math.max(MIN_RIGHT, startWidthR + delta)
        );
        rightSidebar.style.width = newWidth + "px";
      });

      document.addEventListener("mouseup", function () {
        if (!draggingRight) return;
        draggingRight = false;
        handleRight.classList.remove("cx-dragging");
        document.body.classList.remove("cx-resizing");
        localStorage.setItem(
          STORAGE_KEY_RIGHT,
          Math.round(rightSidebar.offsetWidth)
        );
      });

      handleRight.addEventListener("keydown", function (e) {
        const step = e.shiftKey ? 40 : 10;
        let current = rightSidebar.offsetWidth;
        if (e.key === "ArrowLeft") {
          e.preventDefault();
          current = Math.min(MAX_RIGHT, current + step);
        } else if (e.key === "ArrowRight") {
          e.preventDefault();
          current = Math.max(MIN_RIGHT, current - step);
        } else return;
        rightSidebar.style.width = current + "px";
        localStorage.setItem(STORAGE_KEY_RIGHT, Math.round(current));
      });
    }

    // ── Double-click to reset ────────────────────────────────
    handleLeft.addEventListener("dblclick", function () {
      document.documentElement.style.removeProperty("--sl-sidebar-width");
      handleLeft.style.left = getComputedSidebarWidth() + "px";
      localStorage.removeItem(STORAGE_KEY);
    });
  }

  // Run after DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  // Re-init on Starlight page transitions (view transitions)
  document.addEventListener("astro:page-load", init);
})();
