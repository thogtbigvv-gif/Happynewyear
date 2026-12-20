/*
 * A six-digit passcode in front of each letter.
 *  Each letter's code is set in content.js (`password`). The screen never
 *  shows or hints at the code; a wrong code shakes the boxes gently, says so
 *  and clears them. Once a letter has been opened it stays open for the rest
 *  of the visit.
 *  On phones the keyboard is not raised by itself: it appears when the
 *  boxes are tapped. After the right code the keyboard goes down first, the
 *  seal lifts, and only then does the letter fly in, so nothing jumps.
 */
(function () {
  "use strict";

  const LEN = 6;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = window.matchMedia("(pointer: coarse)");
  const WRONG = "Нууц үг буруу байна. Дахин оролдоно уу.";

  function codeOf(letter) {
    const c = letter && letter.password != null ? String(letter.password).trim() : "";
    if (c && !/^\d{6}$/.test(c)) {
      console.warn("content.js: a letter's password must be exactly 6 digits (got " + c.length + " characters).");
    }
    return c;
  }

  function Lock() {
    const $ = (id) => document.getElementById(id);
    const root = $("lock");
    const card = $("lockCard");
    const box = $("lockDigits");
    const err = $("lockError");
    const letters = window.GIFT_CONTENT.letters;
    const unlocked = new Set();
    const inputs = [];
    let current = -1, source = null, then = null, checking = false, hideTimer = 0, checkTimer = 0;
    // a tap anywhere on the row of boxes goes to the next box to fill
    box.addEventListener("click", function (e) {
      if (e.target === box && !checking) focusAt(firstEmpty());
    });

    for (let k = 0; k < LEN; k++) {
      const inp = document.createElement("input");
      inp.className = "lock__digit";
      inp.type = "text";
      inp.inputMode = "numeric";
      inp.setAttribute("pattern", "[0-9]*");
      inp.setAttribute("autocomplete", "off");
      inp.setAttribute("autocorrect", "off");
      inp.setAttribute("autocapitalize", "off");
      inp.setAttribute("spellcheck", "false");
      inp.setAttribute("enterkeyhint", k === LEN - 1 ? "done" : "next");
      inp.setAttribute("aria-label", (k + 1) + "-р орон");
      inp.placeholder = " ";
      bind(inp, k);
      box.appendChild(inp);
      inputs.push(inp);
    }

    const value = () => inputs.map((i) => i.value).join("");
    const firstEmpty = () => { const k = inputs.findIndex((i) => !i.value); return k < 0 ? LEN - 1 : k; };
    function focusAt(k) {
      const inp = inputs[Math.max(0, Math.min(LEN - 1, k))];
      inp.focus({ preventScroll: true });
      // a tap on a filled box selects its digit, so typing replaces it
      try { inp.setSelectionRange(0, inp.value.length); } catch (e) { /* not all inputs allow it */ }
    }
    function clearError() {
      if (!err.textContent) return;
      err.textContent = "";
      card.classList.remove("is-wrong");
    }
    // several digits at once (paste, or a keyboard that ignores single
    // boxes): spread them over the boxes from `k` on
    function spread(k, digits) {
      for (let j = 0; j < digits.length && k + j < LEN; j++) inputs[k + j].value = digits[j];
      return Math.min(LEN - 1, k + digits.length);
    }

    function bind(inp, k) {
      inp.addEventListener("focus", function () {
        // boxes fill from the left: a tap further along goes to the first gap
        const gap = firstEmpty();
        if (!inp.value && k > gap) { focusAt(gap); return; }
        try { inp.setSelectionRange(0, inp.value.length); } catch (e) { /* ignore */ }
      });
      inp.addEventListener("input", function () {
        if (checking) { inp.value = inp.dataset.v || ""; return; }
        let d = inp.value.replace(/\D+/g, "");
        const prev = inp.dataset.v || "";
        // typed over a digit without selecting it: keep the new one
        if (d.length === 2 && prev && (d[0] === prev || d[1] === prev)) d = d[0] === prev ? d[1] : d[0];
        clearError();
        if (!d) { inp.value = ""; sync(); return; }
        if (d.length === 1) {
          inp.value = d;
          sync();
          if (k < LEN - 1) focusAt(k + 1);
        } else {
          inp.value = "";
          const end = spread(k, d);
          sync();
          focusAt(value().length === LEN ? LEN - 1 : end);
        }
        if (value().length === LEN) submit();
      });
      inp.addEventListener("keydown", function (e) {
        if (e.key === "Backspace") {
          e.preventDefault();
          if (checking) return;
          clearError();
          if (inp.value) inp.value = "";
          else if (k > 0) { inputs[k - 1].value = ""; focusAt(k - 1); }
          sync();
        } else if (e.key === "Delete") {
          e.preventDefault();
          if (!checking) { inp.value = ""; sync(); }
        } else if (e.key === "ArrowLeft" && k > 0) { e.preventDefault(); focusAt(k - 1); }
        else if (e.key === "ArrowRight" && k < LEN - 1 && inp.value) { e.preventDefault(); focusAt(k + 1); }
        else if (e.key === "Home") { e.preventDefault(); focusAt(0); }
        else if (e.key === "End") { e.preventDefault(); focusAt(firstEmpty()); }
        else if (e.key === "Enter") { e.preventDefault(); if (value().length === LEN) submit(); }
      });
      // some phone keyboards send no key name for backspace in an empty box
      inp.addEventListener("beforeinput", function (e) {
        if (e.inputType === "deleteContentBackward" && !inp.value && k > 0 && !checking) {
          e.preventDefault();
          inputs[k - 1].value = "";
          sync();
          focusAt(k - 1);
        }
      });
      inp.addEventListener("paste", function (e) {
        e.preventDefault();
        if (checking) return;
        const d = ((e.clipboardData || window.clipboardData).getData("text") || "").replace(/\D+/g, "");
        if (!d) return;
        clearError();
        const end = spread(k, d);
        sync();
        focusAt(value().length === LEN ? LEN - 1 : end);
        if (value().length === LEN) submit();
      });
    }
    // remember each box's digit, to tell a new keystroke from the old one
    function sync() { inputs.forEach((i) => { i.dataset.v = i.value; }); }
    function reset() {
      inputs.forEach((i) => { i.value = ""; i.dataset.v = ""; });
    }

    function submit() {
      if (checking || current < 0) return;
      checking = true;
      const ok = value() === codeOf(letters[current]);
      // let the last digit be seen before anything happens
      clearTimeout(checkTimer);
      checkTimer = setTimeout(function () {
        if (ok) {
          card.classList.add("is-right");
          unlocked.add(current);
          // the phone keyboard goes down now, before anything moves
          const a = document.activeElement;
          if (a && root.contains(a)) a.blur();
          card.focus({ preventScroll: true });
          const i = current, btn = source, cb = then;
          checkTimer = setTimeout(function () {
            close(false, true);
            cb && cb(i, btn);
          }, reduceMotion ? 0 : 480);
          return;
        }
        err.textContent = WRONG;
        card.classList.remove("is-wrong");
        void card.offsetWidth;            // restart the shake
        card.classList.add("is-wrong");
        reset();
        checking = false;
        focusAt(0);
      }, reduceMotion ? 0 : 170);
    }

    function open(i, btn, onUnlock) {
      clearTimeout(hideTimer);
      clearTimeout(checkTimer);
      current = i;
      source = btn;
      then = onUnlock;
      checking = false;
      reset();
      err.textContent = "";
      card.classList.remove("is-wrong", "is-right");
      root.classList.remove("is-handoff");
      root.hidden = false;
      document.body.classList.add("is-reading");
      // with a mouse and keyboard, type straight away; on a phone the card
      // opens calmly and the keyboard comes up only when the boxes are tapped
      if (touch.matches) card.focus({ preventScroll: true });
      else focusAt(0);
      void root.offsetWidth;
      root.classList.add("is-visible");
    }

    // handoff: the letter is about to open, so leave the page as it is
    function close(returnFocus, handoff) {
      if (root.hidden || !root.classList.contains("is-visible")) return;
      clearTimeout(checkTimer);
      checking = false;
      // handing over to the letter: its own backdrop takes over this one
      root.classList.toggle("is-handoff", !!handoff);
      root.classList.remove("is-visible");
      const a = document.activeElement;
      if (a && root.contains(a)) a.blur();
      if (returnFocus && source) source.focus({ preventScroll: true });
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        root.hidden = true;
        reset();
        if (!handoff && document.getElementById("reader").hidden) document.body.classList.remove("is-reading");
      }, reduceMotion ? 0 : 560);
      current = -1;
    }

    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-close]")) close(true);
    });
    card.addEventListener("submit", function (e) { e.preventDefault(); });
    document.addEventListener("keydown", function (e) {
      if (root.hidden || !root.classList.contains("is-visible")) return;
      if (e.key === "Escape") { e.preventDefault(); close(true); return; }
      if (e.key === "Tab") {
        const f = [card.querySelector(".lock__close")].concat(inputs.slice(0, firstEmpty() + 1));
        const at = f.indexOf(document.activeElement);
        if (e.shiftKey && at <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (at === f.length - 1 || at < 0)) { e.preventDefault(); f[0].focus(); }
      }
    });

    return {
      // true when this letter still needs its code
      needs: function (i) { return !!codeOf(letters[i]) && !unlocked.has(i); },
      open: open,
      get isOpen() { return !root.hidden; }
    };
  }

  window.Lock = Lock;
})();
