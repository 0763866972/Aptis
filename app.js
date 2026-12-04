(() => {
  const STORAGE_CUSTOM_TESTS = "aptis_reading_q5_custom_tests_v1";
  const STORAGE_STATS = "aptis_reading_q5_stats_v1";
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

  let stats = loadStats();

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

  const statAttemptsEl = document.getElementById("statAttempts");
  const statPerfectEl = document.getElementById("statPerfect");
  const statStreakEl = document.getElementById("statStreak");
  const resetStatsBtn = document.getElementById("resetStatsBtn");

  const openAddModalBtn = document.getElementById("openAddModalBtn");
  const addModalBackdrop = document.getElementById("addModalBackdrop");
  const closeAddModalBtn = document.getElementById("closeAddModalBtn");
  const cancelAddModalBtn = document.getElementById("cancelAddModalBtn");
  const addTestForm = document.getElementById("addTestForm");
  const newTestTitleInput = document.getElementById("newTestTitle");
  const newTestHeadingsInput = document.getElementById("newTestHeadings");
  const addFormError = document.getElementById("addFormError");

  const themeToggle = document.getElementById("themeToggle");
  const themeIcon = document.getElementById("themeIcon");

  // --- Utilities ---
  function loadCustomTests() {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_TESTS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveCustomTests(customTests) {
    localStorage.setItem(STORAGE_CUSTOM_TESTS, JSON.stringify(customTests));
  }

  function loadStats() {
    try {
      const raw = localStorage.getItem(STORAGE_STATS);
      if (!raw) return { attempts: 0, perfect: 0, streak: 0 };
      const parsed = JSON.parse(raw);
      return {
        attempts: Number(parsed.attempts) || 0,
        perfect: Number(parsed.perfect) || 0,
        streak: Number(parsed.streak) || 0
      };
    } catch {
      return { attempts: 0, perfect: 0, streak: 0 };
    }
  }

  function saveStats() {
    localStorage.setItem(STORAGE_STATS, JSON.stringify(stats));
    renderStats();
  }

  function renderStats() {
    statAttemptsEl.textContent = stats.attempts;
    statPerfectEl.textContent = stats.perfect;
    statStreakEl.textContent = stats.streak;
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
    const builtIn = (window.APTIS_DATA && window.APTIS_DATA.readingQ5) || [];
    const custom = loadCustomTests();
    allTests = [...builtIn, ...custom];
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

  function clearSlotsOnly() {
    pickedOrder = new Array(pickedOrder.length).fill(null);
    checkedState = null;
    hideResult();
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
      meta.textContent = `${test.headings.length} tiêu đề${test.builtIn ? "" : " • Tự thêm"}`;

      info.appendChild(title);
      info.appendChild(meta);
      btn.appendChild(info);

      if (!test.builtIn) {
        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "delete-test-btn";
        delBtn.title = "Xóa đề này";
        delBtn.textContent = "✕";
        delBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          deleteCustomTest(test.id);
        });
        btn.appendChild(delBtn);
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
  }

  function deleteCustomTest(testId) {
    const custom = loadCustomTests().filter((t) => t.id !== testId);
    saveCustomTests(custom);
    refreshAllTests();
    if (currentTestId === testId && allTests.length > 0) {
      selectTest(allTests[0].id);
    } else {
      renderTestList();
    }
  }

  // --- Slot Reordering Helpers ---
  function moveSlotAdjacent(fromIdx, toIdx) {
    if (toIdx < 0 || toIdx >= pickedOrder.length) return;
    [pickedOrder[fromIdx], pickedOrder[toIdx]] = [pickedOrder[toIdx], pickedOrder[fromIdx]];
    checkedState = null;
    hideResult();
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
    renderPractice();
  }

  function removeSlot(slotIdx) {
    pickedOrder[slotIdx] = null;
    checkedState = null;
    hideResult();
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
        const handle = document.createElement("div");
        handle.className = "drag-handle";
        handle.title = "Kéo thả để đổi vị trí";
        handle.textContent = "⋮⋮";
        li.appendChild(handle);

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

        const controls = document.createElement("div");
        controls.className = "row-controls";

        const upBtn = document.createElement("button");
        upBtn.type = "button";
        upBtn.className = "move-btn";
        upBtn.title = "Đưa lên trên";
        upBtn.textContent = "↑";
        upBtn.disabled = index === 0;
        upBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          moveSlotAdjacent(index, index - 1);
        });

        const downBtn = document.createElement("button");
        downBtn.type = "button";
        downBtn.className = "move-btn";
        downBtn.title = "Đưa xuống dưới";
        downBtn.textContent = "↓";
        downBtn.disabled = index === pickedOrder.length - 1;
        downBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          moveSlotAdjacent(index, index + 1);
        });

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "move-btn remove-btn";
        removeBtn.title = "Bỏ ra khỏi ô số " + (index + 1);
        removeBtn.textContent = "✕";
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          removeSlot(index);
        });

        controls.appendChild(upBtn);
        controls.appendChild(downBtn);
        controls.appendChild(removeBtn);
        li.appendChild(controls);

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
      } else {
        const content = document.createElement("div");
        content.className = "heading-content";

        const placeholder = document.createElement("div");
        placeholder.className = "pick-slot-placeholder";
        placeholder.textContent =
          index === nextEmptyIdx
            ? `← Bấm tiêu đề bên phải để cho vào số ${index + 1}`
            : `Ô trống số ${index + 1} (hoặc kéo thả vào đây)`;
        content.appendChild(placeholder);
        li.appendChild(content);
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

    // Update stats
    stats.attempts += 1;
    if (score === total) {
      stats.perfect += 1;
      stats.streak += 1;
    } else {
      stats.streak = 0;
    }
    saveStats();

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

  // --- Modal: Add Custom Test ---
  function openAddModal() {
    addFormError.classList.add("hidden");
    addTestForm.reset();
    addModalBackdrop.classList.remove("hidden");
    newTestTitleInput.focus();
  }

  function closeAddModal() {
    addModalBackdrop.classList.add("hidden");
  }

  function handleAddTestSubmit(e) {
    e.preventDefault();
    const title = newTestTitleInput.value.trim();
    const rawLines = newTestHeadingsInput.value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => line.replace(/^\d+[\.\)\-:]\s*/, "").trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split("|");
        if (parts.length >= 2) {
          return {
            en: parts[0].trim(),
            vi: parts.slice(1).join("|").trim()
          };
        }
        return { en: line, vi: "" };
      })
      .filter((item) => item.en);

    if (!title) {
      showFormError("Vui lòng nhập tên đề.");
      return;
    }
    if (rawLines.length < 2) {
      showFormError("Vui lòng nhập ít nhất 2 dòng tiêu đề (chuẩn Reading Q5 là 7 dòng).");
      return;
    }
    if (rawLines.length > 15) {
      showFormError("Tối đa 15 tiêu đề cho mỗi đề.");
      return;
    }

    const newTest = {
      id: "custom-" + Date.now(),
      title,
      tag: "Reading Q5",
      builtIn: false,
      headings: rawLines
    };

    const custom = loadCustomTests();
    custom.push(newTest);
    saveCustomTests(custom);
    refreshAllTests();
    closeAddModal();
    selectTest(newTest.id);
  }

  function showFormError(msg) {
    addFormError.textContent = msg;
    addFormError.classList.remove("hidden");
  }

  // --- Event Listeners ---
  checkBtn.addEventListener("click", checkAnswer);
  shuffleBtn.addEventListener("click", startRound);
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

  resetStatsBtn.addEventListener("click", () => {
    stats = { attempts: 0, perfect: 0, streak: 0 };
    saveStats();
  });

  openAddModalBtn.addEventListener("click", openAddModal);
  closeAddModalBtn.addEventListener("click", closeAddModal);
  cancelAddModalBtn.addEventListener("click", closeAddModal);
  addModalBackdrop.addEventListener("click", (e) => {
    if (e.target === addModalBackdrop) closeAddModal();
  });
  addTestForm.addEventListener("submit", handleAddTestSubmit);

  themeToggle.addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme") || "dark";
    applyTheme(current === "dark" ? "light" : "dark");
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !addModalBackdrop.classList.contains("hidden")) {
      closeAddModal();
    }
  });

  // --- Init ---
  initTheme();
  refreshAllTests();
  renderStats();
  if (allTests.length > 0) {
    selectTest(allTests[0].id);
  }
})();
