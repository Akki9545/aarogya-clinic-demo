/* Host-side positioning for the VoiceDesk AI floating widget.
 *
 * widget.js (external) renders its 60px "Talk to AI" FAB at a hard-coded
 * bottom-right corner (bottom:24px; right:24px) inside an OPEN Shadow DOM.
 * This clinic site already owns that corner: a mobile glass dock plus the
 * trilingual "AI Receptionist" pill (VoiceAgentWidget) float bottom-right on
 * every public page, and the pill's offset is responsive per page. Left
 * alone, the VoiceDesk FAB would sit on top of both.
 *
 * Since the widget's Shadow DOM is open, we append our own <style> node AFTER
 * theirs and override `.panel`'s bottom/right, stacking the FAB just above
 * the existing pill. No overlap by construction; re-computed on a light tick
 * and on resize. The admin console gets no public voice receptionist, so the
 * host element is simply hidden there (display:none, not removed —
 * afterInteractive scripts only ever run once per session, so the element
 * persists and just toggles as the user navigates between routes).
 *
 * Plain JS, zero dependencies: one getBoundingClientRect per tick, and the
 * shadow-DOM style rule is rewritten in place (no accumulation).
 */
(() => {
  "use strict";

  const GAP = 12; // px between the existing pill's top edge and the FAB's bottom
  const PILL_SELECTOR = "button.cta-primary[aria-haspopup='dialog']";

  let lastBottom = null;
  let lastRight = null;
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

  function position() {
    const host = findHost();
    if (!host) return; // widget.js hasn't appended its host yet — keep polling.

    // No public voice receptionist in the admin console.
    const isAdmin = location.pathname.startsWith("/admin");
    host.style.display = isAdmin ? "none" : "";
    if (isAdmin) return;

    // The existing trilingual pill. It is always present on public pages
    // (briefly null only mid route-transition); a real rect means "position
    // against it", a null means "leave the last known (or default) spot".
    const pill = document.querySelector(PILL_SELECTOR);
    if (!pill) return;

    const rect = pill.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return; // not laid out yet

    // Stack the 60px FAB directly above the pill: its bottom edge sits GAP px
    // above the pill's top edge, and its right edge aligns with the pill's.
    const bottom = Math.max(24, Math.round(window.innerHeight - rect.top + GAP));
    const right = Math.max(8, Math.round(window.innerWidth - rect.right));

    if (bottom === lastBottom && right === lastRight) return;
    lastBottom = bottom;
    lastRight = right;

    // Append after the widget's own <style> so ours wins the cascade at equal
    // specificity. Rewrite the single rule in place — no accumulation.
    let mine = host.shadowRoot.querySelector('style[data-vd-offset]');
    if (!mine) {
      mine = document.createElement("style");
      mine.setAttribute("data-vd-offset", "");
      host.shadowRoot.appendChild(mine);
    }
    mine.textContent = `.panel{bottom:${bottom}px;right:${right}px;}`;
  }

  // Light tick: covers the initial "wait for widget.js" window, responsive
  // pill offsets across breakpoints, and admin<->public navigation. 500ms is
  // imperceptible for a floating button and costs one rect read.
  window.setInterval(position, 500);

  // Breakpoint / orientation changes move the pill; snap within 120ms.
  window.addEventListener(
    "resize",
    () => {
      window.clearTimeout(debounce);
      debounce = window.setTimeout(position, 120);
    },
    { passive: true },
  );
})();
