(() => {
  const STORAGE_DONE_TESTS = "aptis_reading_q5_done_tests_v1";
  const STORAGE_THEME = "aptis_theme_v2";

  // State
  let allTests = [];
  let currentTestId = null;

  // Working arrays store objects: { id: originalIndex, text: string, vi: string }
  let pickPool = [];
  let pickedOrder = []; // length = headings.length, entries are item or null

  let checkedState = null; // null or { results: boolean[], score: number, total: number }
  let showViInPractice = false;
  // dragPayload: { source: "slot", slotIndex } | { source: "pool", itemId }
  let dragPayload = null;

  let doneTests = loadDoneTests();

  // DOM Elements
  const testListEl = document.getElementById("testList");
  const currentTestTitleEl = document.getElementById("currentTestTitle");
  const itemCountBadgeEl = document.getElementById("itemCountBadge");
  const pickedSlotsEl = document.getElementById("pickedSlots");
  const poolListEl = document.getElementById("poolList");
  const poolCardEl = document.getElementById("poolCard");
  const pickProgressBadgeEl = document.getElementById("pickProgressBadge");
  const clearSlotsBtn = document.getElementById("clearSlotsBtn");

  const checkBtn = document.getElementById("checkBtn");
  const shuffleBtn = document.getElementById("shuffleBtn");
  const toggleViBtn = document.getElementById("toggleViBtn");
  const showMnemonicBtn = document.getElementById("showMnemonicBtn");
  const showAnswerBtn = document.getElementById("showAnswerBtn");
  const resultBanner = document.getElementById("resultBanner");
  const mnemonicPanel = document.getElementById("mnemonicPanel");
  const mnemonicContent = document.getElementById("mnemonicContent");
  const closeMnemonicBtn = document.getElementById("closeMnemonicBtn");
  const answerPanel = document.getElementById("answerPanel");
  const answerList = document.getElementById("answerList");
  const closeAnswerBtn = document.getElementById("closeAnswerBtn");

  const shuffleTestsBtn = document.getElementById("shuffleTestsBtn");
  const selectAllReadBtn = document.getElementById("selectAllReadBtn");
  const readTestChipsEl = document.getElementById("readTestChips");
  const readModeSelect = document.getElementById("readModeSelect");
  const readRateSelect = document.getElementById("readRateSelect");
  const handsFreeBtn = document.getElementById("handsFreeBtn");
  const repeatOneBtn = document.getElementById("repeatOneBtn");
  const nextReadTestBtn = document.getElementById("nextReadTestBtn");
  const handsFreeStatusEl = document.getElementById("handsFreeStatus");
  const resetDoneBtn = document.getElementById("resetDoneBtn");

  let selectedReadTestIds = new Set();

  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");

  // --- Utilities ---

  function loadDoneTests() {
    try {
      const raw = localStorage.getItem(STORAGE_DONE_TESTS);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const migrated = {};
        parsed.forEach((id) => {
          migrated[id] = "pass";
        });
        return migrated;
      }
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function saveDoneTests() {
    localStorage.setItem(STORAGE_DONE_TESTS, JSON.stringify(doneTests));
  }

  // Fisher-Yates shuffle guaranteed not to match 1..N when length > 1
  function shuffleItems(items) {
    const arr = items.map((item) => ({ ...item }));
    if (arr.length <= 1) return arr;

    let attempts = 0;
    do {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      attempts++;
    } while (
      attempts < 20 &&
      arr.every((item, idx) => item.id === idx)
    );

    return arr;
  }

  function getCurrentTest() {
    return allTests.find((t) => t.id === currentTestId) || allTests[0];
  }

  function refreshAllTests() {
    const source = (window.APTIS_DATA && window.APTIS_DATA.readingQ5) || [];
    allTests = [...source];
  }

  function shuffleTestList() {
    if (allTests.length <= 1) return;
    const prevOrder = allTests.map((t) => t.id).join(",");
    let attempts = 0;
    do {
      for (let i = allTests.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [allTests[i], allTests[j]] = [allTests[j], allTests[i]];
      }
      attempts++;
    } while (
      attempts < 15 &&
      allTests.map((t) => t.id).join(",") === prevOrder
    );

    selectTest(allTests[0].id);
  }

  // --- Theme ---
  function initTheme() {
    const saved = localStorage.getItem(STORAGE_THEME);
    const theme = saved || "dark";
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    themeIcon.textContent = theme === "dark" ? "☀️" : "🌙";
    localStorage.setItem(STORAGE_THEME, theme);
  }

  // --- Test Selection & Shuffling ---
  function selectTest(testId) {
    currentTestId = testId;
    startRound();
    renderTestList();
  }

  function normalizeHeading(h) {
    if (typeof h === "string") {
      return { en: h, vi: "" };
    }
    return {
      en: (h && h.en) ? String(h.en) : "",
      vi: (h && h.vi) ? String(h.vi) : ""
    };
  }

  function startRound() {
    const test = getCurrentTest();
    if (!test) return;

    currentTestTitleEl.textContent = test.title;
    itemCountBadgeEl.textContent = `${test.headings.length} tiêu đề`;

    const baseItems = test.headings.map((h, idx) => {
      const { en, vi } = normalizeHeading(h);
      return { id: idx, text: en, vi };
    });
    pickPool = shuffleItems(baseItems);
    pickedOrder = new Array(baseItems.length).fill(null);

    checkedState = null;
    dragPayload = null;
    hideResult();
    answerPanel.classList.add("hidden");
    mnemonicPanel.classList.add("hidden");
    showMnemonicBtn.classList.remove("active-toggle");
    showMnemonicBtn.setAttribute("aria-pressed", "false");

    renderMnemonicPanel(test);
    renderAnswerPanel(test);
    renderPractice();
  }

  function clearCurrentTestStatus() {
    if (currentTestId && doneTests[currentTestId]) {
      delete doneTests[currentTestId];
      saveDoneTests();
      renderTestList();
    }
  }

  function clearSlotsOnly() {
    pickedOrder = new Array(pickedOrder.length).fill(null);
    checkedState = null;
    hideResult();
    clearCurrentTestStatus();
    renderPractice();
  }

  function hideResult() {
    resultBanner.classList.add("hidden");
    resultBanner.className = "result-banner hidden";
    resultBanner.innerHTML = "";
  }

  function renderTestList() {
    testListEl.innerHTML = "";
    allTests.forEach((test) => {
      const btn = document.createElement("div");
      btn.className = `test-item ${test.id === currentTestId ? "active" : ""}`;
      btn.setAttribute("role", "button");
      btn.setAttribute("tabindex", "0");

      const info = document.createElement("div");
      info.className = "test-item-info";

      const title = document.createElement("div");
      title.className = "test-item-title";
      title.textContent = test.title;

      const meta = document.createElement("div");
      meta.className = "test-item-meta";
      meta.textContent = `${test.headings.length} tiêu đề`;

      info.appendChild(title);
      info.appendChild(meta);
      btn.appendChild(info);

      const status = doneTests[test.id];
      if (status === "pass" || status === "fail") {
        const badge = document.createElement("span");
        badge.className = `test-done-badge ${status === "pass" ? "is-pass" : "is-fail"}`;
        badge.title = status === "pass" ? "Đã làm đúng hết" : "Làm chưa đúng hết";
        badge.textContent = status === "pass" ? "✓" : "✕";
        btn.appendChild(badge);
      }

      btn.addEventListener("click", () => selectTest(test.id));
      btn.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectTest(test.id);
        }
      });

      testListEl.appendChild(btn);
    });

    syncReadTestChips();
  }

  function syncReadTestChips() {
    if (!readTestChipsEl || allTests.length === 0) return;

    // Default to selecting all tests on first render
    if (selectedReadTestIds.size === 0) {
      allTests.forEach((t) => selectedReadTestIds.add(t.id));
    }

    readTestChipsEl.innerHTML = "";
    allTests.forEach((test, idx) => {
      const chip = document.createElement("button");
      chip.type = "button";
      const isSelected = selectedReadTestIds.has(test.id);
      chip.className = `read-chip ${isSelected ? "active" : ""}`;
      chip.textContent = String(idx + 1);
      chip.title = test.title;
      chip.setAttribute("aria-pressed", String(isSelected));

      chip.addEventListener("click", () => {
        if (selectedReadTestIds.has(test.id)) {
          // Keep at least 1 test selected
          if (selectedReadTestIds.size <= 1) return;
          selectedReadTestIds.delete(test.id);
        } else {
          selectedReadTestIds.add(test.id);
        }
        syncReadTestChips();
        if (handsFreeActive) {
          stopHandsFree();
          toggleHandsFree();
        }
      });

      readTestChipsEl.appendChild(chip);
    });
  }

  // --- Slot Reordering Helpers ---
  function moveSlotAdjacent(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= pickedOrder.length) return;
    [pickedOrder[fromIdx], pickedOrder[toIdx]] = [pickedOrder[toIdx], pickedOrder[fromIdx]];
    checkedState = null;
    hideResult();
    clearCurrentTestStatus();
    renderPractice();
  }

  function dropSlotOntoSlot(fromIdx, toIdx) {
    if (fromIdx === toIdx) return;
    const sourceItem = pickedOrder[fromIdx];
    if (!sourceItem) return;

    // If target slot is empty: move item into target slot
    if (pickedOrder[toIdx] === null) {
      pickedOrder[toIdx] = sourceItem;
      pickedOrder[fromIdx] = null;
    } else {
      // Check if all slots between fromIdx and toIdx are filled
      const start = Math.min(fromIdx, toIdx);
      const end = Math.max(fromIdx, toIdx);
      let contiguous = true;
      for (let i = start; i <= end; i++) {
        if (pickedOrder[i] === null) {
          contiguous = false;
          break;
        }
      }

      if (contiguous) {
        // Insert & shift cleanly
        const [moved] = pickedOrder.splice(fromIdx, 1);
        pickedOrder.splice(toIdx, 0, moved);
      } else {
        // Swap so empty slots stay in place
        [pickedOrder[fromIdx], pickedOrder[toIdx]] = [pickedOrder[toIdx], pickedOrder[fromIdx]];
      }
    }

    checkedState = null;
    hideResult();
    clearCurrentTestStatus();
    renderPractice();
  }

  function dropPoolItemOntoSlot(itemId, targetSlotIdx) {
    const item = pickPool.find((it) => it.id === itemId);
    if (!item) return;

    // If already placed somewhere, move from old slot
    const existingIdx = pickedOrder.findIndex((s) => s && s.id === itemId);
    if (existingIdx !== -1) {
      dropSlotOntoSlot(existingIdx, targetSlotIdx);
      return;
    }

    // Place into target slot (if occupied, the previous item returns to pool)
    pickedOrder[targetSlotIdx] = item;
    checkedState = null;
    hideResult();
    clearCurrentTestStatus();
    renderPractice();
  }

  function removeSlot(slotIdx) {
    pickedOrder[slotIdx] = null;
    checkedState = null;
    hideResult();
    clearCurrentTestStatus();
    renderPractice();
  }

  // --- Render Unified Practice Area ---
  function renderPractice() {
    const filledCount = pickedOrder.filter(Boolean).length;
    pickProgressBadgeEl.textContent = `${filledCount} / ${pickedOrder.length}`;
    const nextEmptyIdx = pickedOrder.findIndex((slot) => slot === null);

    // 1) Render target slots 1..N (supports drag & drop + up/down + remove)
    pickedSlotsEl.innerHTML = "";
    pickedOrder.forEach((item, index) => {
      const li = document.createElement("li");
      li.className = "pick-slot";
      li.dataset.index = index;

      if (item) {
        li.classList.add("filled");
        li.draggable = true;
      } else if (index === nextEmptyIdx) {
        li.classList.add("is-next");
      }

      if (checkedState && item) {
        const isCorrect = item.id === index;
        li.classList.add(isCorrect ? "is-correct" : "is-wrong");
      }

      const posBadge = document.createElement("div");
      posBadge.className = "pos-badge";
      posBadge.textContent = index + 1;
      li.appendChild(posBadge);

      if (item) {
        const content = document.createElement("div");
        content.className = "heading-content";

        const textEl = document.createElement("div");
        textEl.className = "heading-text";
        textEl.textContent = item.text;
        content.appendChild(textEl);

        if (showViInPractice && item.vi) {
          const viEl = document.createElement("div");
          viEl.className = "heading-vi";
          viEl.textContent = item.vi;
          content.appendChild(viEl);
        }

        if (checkedState) {
          const fb = document.createElement("div");
          fb.className = "heading-feedback";
          fb.textContent =
            item.id === index
              ? "✓ Chính xác"
              : `✕ Sai vị trí — đáp án đúng của câu này là số ${item.id + 1}`;
          content.appendChild(fb);
        }
        li.appendChild(content);

        // Click filled slot to remove it back to the pool
        let suppressClick = false;
        li.addEventListener("click", () => {
          if (suppressClick) {
            suppressClick = false;
            return;
          }
          removeSlot(index);
        });

        // Touch drag-and-drop support for mobile (hold ~180ms then drag)
        let holdTimer = null;
        let touchDragging = false;
        let startX = 0;
        let startY = 0;

        li.addEventListener("touchstart", (e) => {
          if (e.touches.length !== 1) return;
          const t = e.touches[0];
          startX = t.clientX;
          startY = t.clientY;
          touchDragging = false;
          holdTimer = setTimeout(() => {
            touchDragging = true;
            li.classList.add("dragging");
          }, 180);
        }, { passive: true });

        li.addEventListener("touchmove", (e) => {
          if (e.touches.length !== 1) return;
          const t = e.touches[0];

          if (!touchDragging) {
            if (Math.hypot(t.clientX - startX, t.clientY - startY) > 10) {
              clearTimeout(holdTimer);
            }
            return;
          }

          e.preventDefault();
          pickedSlotsEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
          poolCardEl.classList.remove("pool-drop-active");

          const under = document.elementFromPoint(t.clientX, t.clientY);
          const targetSlot = under && under.closest(".pick-slot");
          if (targetSlot && Number(targetSlot.dataset.index) !== index) {
            targetSlot.classList.add("drag-over");
          } else if (under && under.closest("#poolCard")) {
            poolCardEl.classList.add("pool-drop-active");
          }
        }, { passive: false });

        function endTouchDrag(e) {
          clearTimeout(holdTimer);
          if (!touchDragging) return;
          touchDragging = false;
          suppressClick = true;

          li.classList.remove("dragging");
          pickedSlotsEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
          poolCardEl.classList.remove("pool-drop-active");

          const t = e.changedTouches && e.changedTouches[0];
          if (!t) return;
          const under = document.elementFromPoint(t.clientX, t.clientY);
          const targetSlot = under && under.closest(".pick-slot");
          if (targetSlot) {
            const targetIdx = Number(targetSlot.dataset.index);
            if (!Number.isNaN(targetIdx) && targetIdx !== index) {
              dropSlotOntoSlot(index, targetIdx);
            }
          } else if (under && under.closest("#poolCard")) {
            removeSlot(index);
          }
        }

        li.addEventListener("touchend", endTouchDrag);
        li.addEventListener("touchcancel", endTouchDrag);

        // Drag start/end for filled slot
        li.addEventListener("dragstart", (e) => {
          dragPayload = { source: "slot", slotIndex: index };
          li.classList.add("dragging");
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", JSON.stringify(dragPayload));
        });

        li.addEventListener("dragend", () => {
          dragPayload = null;
          li.classList.remove("dragging");
          pickedSlotsEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
          poolCardEl.classList.remove("pool-drop-active");
        });
      }

      // Every slot (empty or filled) is a drop target
      li.addEventListener("dragover", (e) => {
        if (!dragPayload) return;
        if (dragPayload.source === "slot" && dragPayload.slotIndex === index) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        li.classList.add("drag-over");
      });

      li.addEventListener("dragleave", () => {
        li.classList.remove("drag-over");
      });

      li.addEventListener("drop", (e) => {
        e.preventDefault();
        li.classList.remove("drag-over");
        if (!dragPayload) return;

        if (dragPayload.source === "slot") {
          dropSlotOntoSlot(dragPayload.slotIndex, index);
        } else if (dragPayload.source === "pool") {
          dropPoolItemOntoSlot(dragPayload.itemId, index);
        }
        dragPayload = null;
      });

      pickedSlotsEl.appendChild(li);
    });

    // 2) Render shuffled pool on the right
    const placedPosById = new Map();
    pickedOrder.forEach((slot, idx) => {
      if (slot) placedPosById.set(slot.id, idx + 1);
    });

    poolListEl.innerHTML = "";
    pickPool.forEach((item) => {
      const placedPos = placedPosById.get(item.id);
      const isUsed = placedPos !== undefined;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "pool-item";
      btn.disabled = isUsed;
      btn.draggable = !isUsed;

      const labelWrap = document.createElement("span");
      labelWrap.className = "pool-item-text";

      const label = document.createElement("span");
      label.textContent = item.text;
      labelWrap.appendChild(label);

      if (showViInPractice && item.vi) {
        const viSpan = document.createElement("span");
        viSpan.className = "heading-vi";
        viSpan.textContent = item.vi;
        labelWrap.appendChild(viSpan);
      }

      btn.appendChild(labelWrap);

      if (isUsed) {
        const tag = document.createElement("span");
        tag.className = "pool-item-tag";
        tag.textContent = `Số ${placedPos}`;
        btn.appendChild(tag);
      } else {
        btn.addEventListener("click", () => {
          const targetIdx = pickedOrder.findIndex((slot) => slot === null);
          if (targetIdx === -1) return;
          pickedOrder[targetIdx] = item;
          checkedState = null;
          hideResult();
          renderPractice();
        });

        btn.addEventListener("dragstart", (e) => {
          dragPayload = { source: "pool", itemId: item.id };
          btn.classList.add("dragging");
          e.dataTransfer.effectAllowed = "move";
          e.dataTransfer.setData("text/plain", JSON.stringify(dragPayload));
        });

        btn.addEventListener("dragend", () => {
          dragPayload = null;
          btn.classList.remove("dragging");
          pickedSlotsEl.querySelectorAll(".drag-over").forEach((el) => el.classList.remove("drag-over"));
        });
      }

      poolListEl.appendChild(btn);
    });
  }

  // Allow dragging a filled slot back onto the pool card to remove it
  poolCardEl.addEventListener("dragover", (e) => {
    if (dragPayload && dragPayload.source === "slot") {
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      poolCardEl.classList.add("pool-drop-active");
    }
  });

  poolCardEl.addEventListener("dragleave", (e) => {
    if (!poolCardEl.contains(e.relatedTarget)) {
      poolCardEl.classList.remove("pool-drop-active");
    }
  });

  poolCardEl.addEventListener("drop", (e) => {
    poolCardEl.classList.remove("pool-drop-active");
    if (dragPayload && dragPayload.source === "slot") {
      e.preventDefault();
      removeSlot(dragPayload.slotIndex);
      dragPayload = null;
    }
  });

  // --- Check Answer ---
  function checkAnswer() {
    if (pickedOrder.some((slot) => slot === null)) {
      clearCurrentTestStatus();
      resultBanner.className = "result-banner partial";
      resultBanner.textContent =
        "Bạn hãy bấm chọn đủ tất cả các tiêu đề vào ô từ 1 đến " +
        pickedOrder.length +
        " trước khi kiểm tra nhé!";
      resultBanner.classList.remove("hidden");
      return;
    }

    const total = pickedOrder.length;
    const results = pickedOrder.map((item, idx) => item && item.id === idx);
    const score = results.filter(Boolean).length;

    checkedState = { results, score, total };

    // Mark current test status: pass (all correct) or fail (any wrong)
    if (currentTestId) {
      doneTests[currentTestId] = score === total ? "pass" : "fail";
      saveDoneTests();
      renderTestList();
    }

    let bannerClass = "low";
    let message = "";
    if (score === total) {
      bannerClass = "perfect";
      message = `🎉 Xuất sắc! Bạn xếp đúng ${score}/${total} tiêu đề!`;
    } else if (score >= Math.ceil(total / 2)) {
      bannerClass = "partial";
      message = `👍 Bạn xếp đúng ${score}/${total} tiêu đề. Kéo thả lại các dòng màu đỏ để sửa nhé!`;
    } else {
      bannerClass = "low";
      message = `💪 Bạn xếp đúng ${score}/${total} tiêu đề. Thử kéo thả sắp xếp lại hoặc bấm "Xem đáp án đúng" nhé!`;
    }

    resultBanner.className = `result-banner ${bannerClass}`;
    resultBanner.textContent = message;
    resultBanner.classList.remove("hidden");

    renderPractice();
  }

  function renderMnemonicPanel(test) {
    mnemonicContent.innerHTML = "";
    const m = test.mnemonic;
    if (!m) {
      const empty = document.createElement("div");
      empty.className = "pick-slot-placeholder";
      empty.textContent = "Đề này chưa có mẹo nhớ sẵn.";
      mnemonicContent.appendChild(empty);
      return;
    }

    if (m.summary) {
      const summaryEl = document.createElement("div");
      summaryEl.className = "mnemonic-summary";
      summaryEl.textContent = m.summary;
      mnemonicContent.appendChild(summaryEl);
    }

    if (Array.isArray(m.steps) && m.steps.length > 0) {
      const list = document.createElement("ol");
      list.className = "mnemonic-steps";

      m.steps.forEach((step, idx) => {
        const li = document.createElement("li");
        li.className = "mnemonic-step-row";

        const num = document.createElement("span");
        num.className = "mnemonic-num";
        num.textContent = idx + 1;

        const kw = document.createElement("span");
        kw.className = "mnemonic-kw";
        kw.textContent = step.kw;

        const textWrap = document.createElement("div");
        textWrap.className = "mnemonic-text-wrap";

        const cue = document.createElement("div");
        cue.className = "mnemonic-cue";
        cue.textContent = step.cue;
        textWrap.appendChild(cue);

        if (step.tip) {
          const tip = document.createElement("div");
          tip.className = "mnemonic-tip";
          tip.textContent = "💡 " + step.tip;
          textWrap.appendChild(tip);
        }

        li.appendChild(num);
        li.appendChild(kw);
        li.appendChild(textWrap);
        list.appendChild(li);
      });

      mnemonicContent.appendChild(list);
    }
  }

  function renderAnswerPanel(test) {
    answerList.innerHTML = "";
    test.headings.forEach((h) => {
      const { en, vi } = normalizeHeading(h);
      const li = document.createElement("li");

      const enSpan = document.createElement("span");
      enSpan.textContent = en;
      li.appendChild(enSpan);

      if (vi) {
        const viSpan = document.createElement("span");
        viSpan.className = "answer-vi";
        viSpan.textContent = ` — ${vi}`;
        li.appendChild(viSpan);
      }

      answerList.appendChild(li);
    });
  }

  // --- Hands-Free Speech Reading (Single Audio for iOS Safari Lock-Screen + MediaSession) ---
  let handsFreeActive = false;
  let handsFreeRunId = 0;
  let handsFreeTimer = null;
  let handsFreeKeepAlive = null;
  let activeUtterance = null;
  let currentQueueIdx = 0;
  let repeatOneMode = false;
  let lastTTSCallTime = 0;

  // Single persistent Audio element unlocked in user gesture (required for iOS Safari lock-screen playback)
  const bgAudio = new Audio();
  bgAudio.playsInline = true;
  bgAudio.preload = "auto";
  const silentWavCache = new Map();

  function createSilentWavDataUri(durationMs) {
    const key = Math.max(80, Math.round(durationMs / 50) * 50);
    if (silentWavCache.has(key)) return silentWavCache.get(key);

    const sampleRate = 8000;
    const dataSize = Math.max(640, Math.floor((sampleRate * key) / 1000));
    const buffer = new ArrayBuffer(44 + dataSize);
    const view = new DataView(buffer);

    const writeStr = (offset, str) => {
      for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
      }
    };

    writeStr(0, "RIFF");
    view.setUint32(4, 36 + dataSize, true);
    writeStr(8, "WAVE");
    writeStr(12, "fmt ");
    view.setUint32(16, 16, true); // PCM chunk size
    view.setUint16(20, 1, true); // PCM format
    view.setUint16(22, 1, true); // Mono
    view.setUint32(24, sampleRate, true);
    view.setUint32(28, sampleRate, true); // Byte rate
    view.setUint16(32, 1, true); // Block align
    view.setUint16(34, 8, true); // 8-bit unsigned PCM
    writeStr(36, "data");
    view.setUint32(40, dataSize, true);

    const bytes = new Uint8Array(buffer);
    bytes.fill(0x80, 44); // 0x80 = silence in 8-bit unsigned PCM

    let binary = "";
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    const uri = "data:audio/wav;base64," + btoa(binary);
    silentWavCache.set(key, uri);
    return uri;
  }

  function updateMediaSession(title, subtitle) {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: title || "Aptis Reading Q5",
        artist: subtitle || "Đọc rảnh tay",
        album: "Aptis Practice"
      });
      navigator.mediaSession.playbackState = handsFreeActive ? "playing" : "paused";
    } catch {
      // ignore on unsupported browsers
    }
  }

  function setupMediaSessionHandlers() {
    if (!("mediaSession" in navigator)) return;
    try {
      navigator.mediaSession.setActionHandler("play", () => {
        if (!handsFreeActive) startHandsFree(currentQueueIdx);
      });
      navigator.mediaSession.setActionHandler("pause", () => {
        if (handsFreeActive) stopHandsFree();
      });
      navigator.mediaSession.setActionHandler("stop", () => {
        if (handsFreeActive) stopHandsFree();
      });
      navigator.mediaSession.setActionHandler("nexttrack", () => {
        nextHandsFreeTest();
      });
    } catch {
      // ignore unsupported action handlers
    }
  }

  function ensureVoicesLoaded() {
    return new Promise((resolve) => {
      if (!("speechSynthesis" in window)) {
        resolve([]);
        return;
      }
      const existing = window.speechSynthesis.getVoices();
      if (existing && existing.length > 0) {
        resolve(existing);
        return;
      }
      let resolved = false;
      const finish = () => {
        if (resolved) return;
        resolved = true;
        resolve(window.speechSynthesis.getVoices() || []);
      };
      window.speechSynthesis.addEventListener("voiceschanged", finish, { once: true });
      setTimeout(finish, 800);
    });
  }

  function pickFallbackVoice(langPrefix) {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const targetPrefix = (langPrefix || "en").toLowerCase();
    const matching = voices.filter(
      (v) => v.lang && v.lang.toLowerCase().startsWith(targetPrefix)
    );
    if (matching.length === 0) return null;

    const preferred = matching.find(
      (v) =>
        v.name &&
        (v.name.includes("Google") ||
          v.name.includes("Natural") ||
          v.name.includes("Microsoft Mark") ||
          v.name.includes("Samantha"))
    );
    return preferred || matching[0];
  }

  function stopActiveAudio() {
    try {
      bgAudio.onended = null;
      bgAudio.onerror = null;
      bgAudio.pause();
    } catch {
      // ignore
    }
  }

  function playSrcOnBgAudio(src, rate, safetyMs, runId) {
    return new Promise((resolve) => {
      if (!handsFreeActive || runId !== handsFreeRunId) {
        resolve("stopped");
        return;
      }

      bgAudio.onended = null;
      bgAudio.onerror = null;

      let finished = false;
      const safetyTimer = setTimeout(() => {
        if (finished) return;
        finished = true;
        bgAudio.onended = null;
        bgAudio.onerror = null;
        resolve("error");
      }, safetyMs);

      const done = (status) => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        bgAudio.onended = null;
        bgAudio.onerror = null;
        resolve(status);
      };

      bgAudio.onended = () => done("ok");
      bgAudio.onerror = () => done("error");
      bgAudio.onloadedmetadata = () => {
        try {
          bgAudio.playbackRate = rate;
        } catch {
          // ignore
        }
      };
      bgAudio.src = src;
      bgAudio.playbackRate = rate;

      bgAudio.play().then(() => {
        try {
          bgAudio.playbackRate = rate;
        } catch {
          // ignore
        }
      }).catch((err) => {
        if (err && err.name === "AbortError") {
          done("stopped");
          return;
        }
        done("error");
      });
    });
  }

  function splitTextForGoogleTTS(text, maxLen = 140) {
    const clean = String(text || "").trim();
    if (!clean) return [];
    if (clean.length <= maxLen) return [clean];

    const parts = clean.match(/[^.?!,\n]+[.?!,\n]*/g) || [clean];
    const chunks = [];
    parts.forEach((part) => {
      const trimmed = part.trim();
      if (!trimmed) return;
      if (trimmed.length <= maxLen) {
        chunks.push(trimmed);
        return;
      }
      const words = trimmed.split(/\s+/);
      let current = "";
      words.forEach((w) => {
        if ((current + " " + w).trim().length > maxLen) {
          if (current) chunks.push(current);
          current = w;
        } else {
          current = current ? `${current} ${w}` : w;
        }
      });
      if (current) chunks.push(current);
    });
    return chunks;
  }

  function speakWithWebSpeechFallback(text, lang, runId, rate) {
    return new Promise((resolve) => {
      if (!handsFreeActive || runId !== handsFreeRunId || !("speechSynthesis" in window)) {
        resolve(false);
        return;
      }

      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      activeUtterance = utter;
      utter.lang = lang || "en-US";
      utter.rate = 0.85 * rate;

      const voice = pickFallbackVoice((lang || "en-US").slice(0, 2));
      if (voice) {
        utter.voice = voice;
        utter.lang = voice.lang;
      }

      let finished = false;
      const safetyMs = Math.max(8000, text.length * 180);
      const safetyTimer = setTimeout(() => {
        if (finished) return;
        finished = true;
        activeUtterance = null;
        window.speechSynthesis.cancel();
        resolve(false);
      }, safetyMs);

      const done = (ok) => {
        if (finished) return;
        finished = true;
        clearTimeout(safetyTimer);
        activeUtterance = null;
        resolve(ok);
      };

      utter.onend = () => done(true);
      utter.onerror = () => done(false);

      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      window.speechSynthesis.speak(utter);
    });
  }

  async function playGoogleTTSAudio(text, langGoogle, runId, rate) {
    if (!handsFreeActive || runId !== handsFreeRunId) {
      return "stopped";
    }

    // Throttle requests >= 250ms apart using silent audio so iOS keeps background session alive
    const elapsed = Date.now() - lastTTSCallTime;
    if (elapsed < 250) {
      if (!(await waitMs(250 - elapsed, runId))) return "stopped";
    }
    lastTTSCallTime = Date.now();

    const url = `https://translate.googleapis.com/translate_tts?client=gtx&ie=UTF-8&tl=${langGoogle}&q=${encodeURIComponent(text)}`;
    const safetyMs = Math.max(10000, text.length * 220);
    return playSrcOnBgAudio(url, rate, safetyMs, runId);
  }

  async function speakUtterance(text, lang, runId) {
    const rate = Number(readRateSelect && readRateSelect.value) || 1;
    const langGoogle = lang && lang.startsWith("vi") ? "vi" : "en";
    const chunks = splitTextForGoogleTTS(text, 140);

    for (let i = 0; i < chunks.length; i++) {
      if (!handsFreeActive || runId !== handsFreeRunId) return false;
      const chunk = chunks[i];
      const status = await playGoogleTTSAudio(chunk, langGoogle, runId, rate);
      if (status === "stopped") return false;
      if (status !== "ok") {
        // Fallback to Web Speech API if Google Translate TTS fails
        await speakWithWebSpeechFallback(chunk, lang, runId, rate);
      }
    }
    return true;
  }

  // Play silent WAV on bgAudio instead of dead-air setTimeout so iOS Safari doesn't suspend when screen is locked
  async function waitMs(ms, runId) {
    if (!handsFreeActive || runId !== handsFreeRunId) return false;
    const silentSrc = createSilentWavDataUri(ms);
    const status = await playSrcOnBgAudio(silentSrc, 1, ms + 2500, runId);
    if (status === "ok") {
      return handsFreeActive && runId === handsFreeRunId;
    }
    if (status === "stopped") return false;

    // Fallback to timer if silent audio fails
    return new Promise((resolve) => {
      handsFreeTimer = setTimeout(() => {
        handsFreeTimer = null;
        resolve(handsFreeActive && runId === handsFreeRunId);
      }, ms);
    });
  }

  function updateHandsFreeUI(statusText) {
    handsFreeBtn.classList.toggle("is-playing", handsFreeActive);
    handsFreeBtn.setAttribute("aria-pressed", String(handsFreeActive));
    handsFreeBtn.textContent = handsFreeActive ? "⏹ Dừng đọc" : "🔊 Đọc rảnh tay";

    if (handsFreeActive && statusText) {
      handsFreeStatusEl.textContent = statusText;
      handsFreeStatusEl.classList.remove("hidden");
    } else {
      handsFreeStatusEl.textContent = "";
      handsFreeStatusEl.classList.add("hidden");
    }
  }

  function stopHandsFree() {
    handsFreeActive = false;
    handsFreeRunId += 1;
    activeUtterance = null;
    stopActiveAudio();
    if (handsFreeTimer) {
      clearTimeout(handsFreeTimer);
      handsFreeTimer = null;
    }
    if (handsFreeKeepAlive) {
      clearInterval(handsFreeKeepAlive);
      handsFreeKeepAlive = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    updateMediaSession("Aptis Reading Q5", "Đã dừng");
    updateHandsFreeUI("");
  }

  async function runHandsFreeLoop(runId, startQueueIdx = 0) {
    setupMediaSessionHandlers();

    let queueIdx = startQueueIdx;
    while (handsFreeActive && runId === handsFreeRunId && allTests.length > 0) {
      const queue = allTests.filter((t) => selectedReadTestIds.has(t.id));
      if (queue.length === 0) break;
      if (queueIdx >= queue.length) {
        queueIdx = 0;
      }
      currentQueueIdx = queueIdx;

      const test = queue[queueIdx];
      const mode = (readModeSelect && readModeSelect.value) || "en";
      updateHandsFreeUI(`🔊 Đang đọc: ${test.title}`);
      updateMediaSession(test.title, "Aptis Reading Q5");

      if (mode === "story") {
        const introText = (test.story && test.story.intro) || `Câu chuyện ${test.title}.`;
        await speakUtterance(introText, "vi-VN", runId);
      } else {
        const enTitle = test.title.replace(/^Đề\s*/i, "Test ").replace(":", ",");
        await speakUtterance(enTitle, "en-US", runId);
      }

      if (!(await waitMs(400, runId))) break;

      for (let i = 0; i < test.headings.length; i++) {
        if (!handsFreeActive || runId !== handsFreeRunId) break;
        const { en, vi } = normalizeHeading(test.headings[i]);
        const liveMode = (readModeSelect && readModeSelect.value) || "en";
        updateHandsFreeUI(`🔊 ${test.title} • Câu ${i + 1}/${test.headings.length}`);
        updateMediaSession(`Câu ${i + 1}/7: ${en}`, test.title);

        if (liveMode === "story") {
          const lead = (test.story && test.story.leads && test.story.leads[i]) || `Tiếp theo, số ${i + 1} là:`;
          await speakUtterance(lead, "vi-VN", runId);
          if (!handsFreeActive || runId !== handsFreeRunId) break;
          if (!(await waitMs(120, runId))) break;

          await speakUtterance(en, "en-US", runId);
          if (!handsFreeActive || runId !== handsFreeRunId) break;

          if (vi) {
            if (!(await waitMs(150, runId))) break;
            await speakUtterance(vi, "vi-VN", runId);
          }
          if (!(await waitMs(350, runId))) break;
        } else {
          await speakUtterance(`${i + 1}. ${en}`, "en-US", runId);
          if (!handsFreeActive || runId !== handsFreeRunId) break;

          if (liveMode === "en-vi" && vi) {
            if (!(await waitMs(150, runId))) break;
            await speakUtterance(vi, "vi-VN", runId);
          }

          if (!(await waitMs(250, runId))) break;
        }
      }

      if (!handsFreeActive || runId !== handsFreeRunId) break;
      if (!(await waitMs(700, runId))) break;

      if (!repeatOneMode) {
        queueIdx = (queueIdx + 1) % queue.length;
      }
    }
  }

  function startHandsFree(startIdx = 0) {
    if (allTests.length === 0) return;

    stopActiveAudio();
    if (handsFreeTimer) {
      clearTimeout(handsFreeTimer);
      handsFreeTimer = null;
    }
    if (handsFreeKeepAlive) {
      clearInterval(handsFreeKeepAlive);
      handsFreeKeepAlive = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    handsFreeActive = true;
    handsFreeRunId += 1;
    const runId = handsFreeRunId;
    updateHandsFreeUI("🔊 Đang chuẩn bị giọng đọc...");

    // Unlock Web Speech fallback on iOS inside user gesture
    if ("speechSynthesis" in window) {
      try {
        const unlockMsg = new SpeechSynthesisUtterance("");
        unlockMsg.volume = 0;
        window.speechSynthesis.speak(unlockMsg);
      } catch {
        // ignore
      }
    }

    // Unlock persistent Audio synchronously inside the user tap, then start loop after play resolves
    const launch = () => {
      if (handsFreeActive && runId === handsFreeRunId) {
        runHandsFreeLoop(runId, startIdx);
      }
    };

    try {
      bgAudio.onended = null;
      bgAudio.onerror = null;
      bgAudio.src = createSilentWavDataUri(80);
      bgAudio.playbackRate = 1;
      const p = bgAudio.play();
      if (p && typeof p.then === "function") {
        p.then(launch).catch(launch);
      } else {
        launch();
      }
    } catch {
      launch();
    }
  }

  function toggleHandsFree() {
    if (handsFreeActive) {
      stopHandsFree();
      return;
    }
    startHandsFree(0);
  }

  function nextHandsFreeTest() {
    const queue = allTests.filter((t) => selectedReadTestIds.has(t.id));
    if (queue.length === 0) return;
    const nextIdx = handsFreeActive ? (currentQueueIdx + 1) % queue.length : 0;
    startHandsFree(nextIdx);
  }

  // --- Event Listeners ---
  checkBtn.addEventListener("click", checkAnswer);
  shuffleBtn.addEventListener("click", () => {
    clearCurrentTestStatus();
    startRound();
  });
  clearSlotsBtn.addEventListener("click", clearSlotsOnly);

  toggleViBtn.addEventListener("click", () => {
    showViInPractice = !showViInPractice;
    toggleViBtn.classList.toggle("active-toggle", showViInPractice);
    toggleViBtn.setAttribute("aria-pressed", String(showViInPractice));
    toggleViBtn.textContent = showViInPractice ? "🌐 Ẩn dịch TV" : "🌐 Hiện dịch TV";
    renderPractice();
  });

  showMnemonicBtn.addEventListener("click", () => {
    const isHidden = mnemonicPanel.classList.toggle("hidden");
    showMnemonicBtn.classList.toggle("active-toggle", !isHidden);
    showMnemonicBtn.setAttribute("aria-pressed", String(!isHidden));
  });

  closeMnemonicBtn.addEventListener("click", () => {
    mnemonicPanel.classList.add("hidden");
    showMnemonicBtn.classList.remove("active-toggle");
    showMnemonicBtn.setAttribute("aria-pressed", "false");
  });

  showAnswerBtn.addEventListener("click", () => {
    answerPanel.classList.toggle("hidden");
  });

  closeAnswerBtn.addEventListener("click", () => {
    answerPanel.classList.add("hidden");
  });

  shuffleTestsBtn.addEventListener("click", shuffleTestList);
  handsFreeBtn.addEventListener("click", toggleHandsFree);
  repeatOneBtn.addEventListener("click", () => {
    repeatOneMode = !repeatOneMode;
    repeatOneBtn.classList.toggle("is-active", repeatOneMode);
    repeatOneBtn.setAttribute("aria-pressed", String(repeatOneMode));
    repeatOneBtn.title = repeatOneMode ? "Đang bật: Lặp lại 1 đề" : "Lặp lại đề đang nghe";
  });
  nextReadTestBtn.addEventListener("click", nextHandsFreeTest);

  selectAllReadBtn.addEventListener("click", () => {
    allTests.forEach((t) => selectedReadTestIds.add(t.id));
    syncReadTestChips();
    if (handsFreeActive) {
      stopHandsFree();
      toggleHandsFree();
    }
  });

  readModeSelect.addEventListener("change", () => {
    if (handsFreeActive) {
      startHandsFree(currentQueueIdx);
    }
  });

  readRateSelect.addEventListener("change", () => {
    if (handsFreeActive) {
      stopHandsFree();
      toggleHandsFree();
    }
  });

  window.addEventListener("beforeunload", stopHandsFree);

  resetDoneBtn.addEventListener("click", () => {
    doneTests = {};
    saveDoneTests();
    renderTestList();
  });

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  // --- Init ---
  initTheme();
  refreshAllTests();
  if (allTests.length > 0) {
    selectTest(allTests[0].id);
  }
})();
