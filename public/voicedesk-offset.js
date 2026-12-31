/* Host-side positioning for the VoiceDesk AI floating widget.
 *
 * widget.js (external) renders its 60px "Talk to AI" FAB at a hard-coded
 * bottom-right corner (bottom:24px; right:24px) inside an OPEN Shadow DOM.
 * Several public pages show a fixed bottom dock or sticky action bar that
 * can occupy that bottom-right region on mobile and medium viewports.
 *
 * Since the widget's Shadow DOM is open, we maintain a single `<style>` node
 * after theirs and lift `.panel`'s bottom offset only when a visible bottom
 * bar extends into the FAB's corner slot. When there is no overlapping bar,
 * the override is cleared so the widget stays at its native position. On
 * `/admin` routes the host element is hidden (`display:none`, not removed —
 * afterInteractive scripts run once per session, so it simply toggles as the
 * user navigates between routes).
 *
 * Plain JS, zero dependencies: minimal DOM reads per tick and in-place style
 * updates with no accumulation.
 */
(() => {
  "use strict";

  const GAP = 12; // px between a bottom bar's top edge and the FAB's bottom
  const CORNER_GUARD_PX = 96; // FAB width (60px) + default right offset (24px) + buffer
  const BOTTOM_BAR_SELECTOR = [
    "nav[aria-label='Mobile section navigation'] .glass-2",
    "div[aria-label='Clinic contact actions'] .glass-2",
    "div[aria-label='Care guide quick actions'] .glass-2",
    "div[aria-label='Treatment quick actions'] .glass-2",
  ].join(", ");

  let lastBottom = null;
  let debounce = 0;

  /** Locate the widget's host <div> (fixed, open shadowRoot containing .fab). */
  function findHost() {
    const children = document.body ? document.body.children : [];
    for (const el of children) {
      if (el.tagName === "DIV" && el.shadowRoot && el.shadowRoot.querySelector(".fab")) {
        return el;
      }
    }
    return null;
  }

  /** Return the required bottom offset (px) to clear any overlapping bar, or null. */
  function computeOverlapBottom() {
    const bars = document.querySelectorAll(BOTTOM_BAR_SELECTOR);
    let maxBottom = null;

    for (const bar of bars) {
      const rect = bar.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      if (rect.right <= window.innerWidth - CORNER_GUARD_PX) continue;

      const needed = Math.max(24, Math.round(window.innerHeight - rect.top + GAP));
      if (maxBottom === null || needed > maxBottom) {
        maxBottom = needed;
      }
    }

    return maxBottom;
  }

  function position() {
    const host = findHost();
    if (!host) return; // widget.js hasn't appended its host yet — keep polling.

    // No public voice receptionist in the admin console.
    const isAdmin = location.pathname.startsWith("/admin");
    host.style.display = isAdmin ? "none" : "";
    if (isAdmin) return;

    const nextBottom = computeOverlapBottom();
    if (nextBottom === lastBottom) return;
    lastBottom = nextBottom;

    // Append after the widget's own <style> so ours wins the cascade at equal
    // specificity. Rewrite the single rule in place — no accumulation.
    let mine = host.shadowRoot.querySelector("style[data-vd-offset]");
    if (nextBottom === null) {
      if (mine) mine.textContent = "";
      return;
    }

    if (!mine) {
      mine = document.createElement("style");
      mine.setAttribute("data-vd-offset", "");
      host.shadowRoot.appendChild(mine);
    }
    mine.textContent = `.panel{bottom:${nextBottom}px;}`;
  }

  // Light tick: covers the initial "wait for widget.js" window, responsive
  // bar visibility across breakpoints, and admin<->public navigation.
  window.setInterval(position, 500);

  // Breakpoint / orientation changes move bottom bars; snap within 120ms.
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(position, 120);
    },
    { passive: true },
  );
})();
