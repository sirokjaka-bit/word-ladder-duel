(function () {
  const WORDS = Array.from(new Set(WORD_LIST_RAW.map((w) => w.toLowerCase())));
  const WORD_SET = new Set(WORDS);

  const els = {
    dailyBtn: document.getElementById("dailyBtn"),
    practiceBtn: document.getElementById("practiceBtn"),
    practicePicker: document.getElementById("practicePicker"),
    puzzleButtons: document.getElementById("puzzleButtons"),
    streakBadge: document.getElementById("streakBadge"),
    targetTiles: document.getElementById("targetTiles"),
    ladder: document.getElementById("ladder"),
    guessForm: document.getElementById("guessForm"),
    guessInput: document.getElementById("guessInput"),
    message: document.getElementById("message"),
    moveCount: document.getElementById("moveCount"),
    hintBtn: document.getElementById("hintBtn"),
    restartBtn: document.getElementById("restartBtn"),
    puzzleMeta: document.getElementById("puzzleMeta"),
    winModal: document.getElementById("winModal"),
    winStats: document.getElementById("winStats"),
    confetti: document.getElementById("confetti"),
    playAgainBtn: document.getElementById("playAgainBtn"),
    closeModalBtn: document.getElementById("closeModalBtn"),
  };

  let state = {
    mode: "daily", // 'daily' | 'practice'
    puzzle: null,
    chain: [],
    hintedIndices: new Set(),
    moves: 0,
    hints: 0,
    won: false,
  };

  function diffOne(a, b) {
    if (a.length !== b.length) return -1;
    let idx = -1;
    let count = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        count++;
        idx = i;
      }
    }
    return count === 1 ? idx : count === 0 ? -2 : -1;
  }

  function bfsPath(start, end) {
    if (!WORD_SET.has(start) || !WORD_SET.has(end)) return null;
    if (start === end) return [start];
    const queue = [start];
    const prev = new Map([[start, null]]);
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      if (cur === end) break;
      for (const w of WORDS) {
        if (!prev.has(w) && diffOne(cur, w) >= 0) {
          prev.set(w, cur);
          queue.push(w);
        }
      }
    }
    if (!prev.has(end)) return null;
    const path = [];
    let p = end;
    while (p !== null) {
      path.unshift(p);
      p = prev.get(p);
    }
    return path;
  }

  function dateStr(d) {
    return d.toISOString().slice(0, 10);
  }

  function hashStr(s) {
    let h = 0;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function getDailyPuzzle() {
    const today = dateStr(new Date());
    const idx = hashStr(today) % PUZZLES.length;
    return { ...PUZZLES[idx], id: today };
  }

  function buildPuzzleButtons() {
    els.puzzleButtons.innerHTML = "";
    PUZZLES.forEach((p, i) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "puzzle-chip";
      btn.textContent = `${p.start.toUpperCase()} → ${p.end.toUpperCase()} (${p.difficulty})`;
      btn.addEventListener("click", () => {
        startPuzzle({ ...p, id: `practice-${i}` });
        [...els.puzzleButtons.children].forEach((c) => c.classList.remove("selected"));
        btn.classList.add("selected");
      });
      els.puzzleButtons.appendChild(btn);
    });
  }

  function startPuzzle(puzzle) {
    const optimalPath = bfsPath(puzzle.start, puzzle.end);
    state.puzzle = { ...puzzle, optimal: optimalPath ? optimalPath.length - 1 : null };
    state.chain = [puzzle.start];
    state.hintedIndices = new Set();
    state.moves = 0;
    state.hints = 0;
    state.won = false;
    els.winModal.classList.add("hidden");
    setMessage("");
    els.guessInput.value = "";
    els.guessInput.maxLength = puzzle.end.length;
    render();
    els.guessInput.focus();
  }

  function setMessage(text, type) {
    els.message.textContent = text || "";
    els.message.className = "message" + (type ? " " + type : "");
  }

  function makeTileRow(word, opts = {}) {
    const row = document.createElement("div");
    row.className = "tile-row";
    const prev = opts.prev;
    const target = opts.target;
    for (let i = 0; i < word.length; i++) {
      const tile = document.createElement("div");
      tile.className = "tile";
      tile.textContent = word[i];
      if (prev && prev[i] !== word[i]) tile.classList.add("changed");
      if (target && target[i] === word[i]) tile.classList.add("matched");
      if (opts.hinted) tile.classList.add("hinted");
      row.appendChild(tile);
    }
    return row;
  }

  function render() {
    const { puzzle, chain } = state;
    els.targetTiles.innerHTML = "";
    els.targetTiles.appendChild(makeTileRow(puzzle.end));

    els.ladder.innerHTML = "";
    chain.forEach((word, i) => {
      const row = document.createElement("div");
      row.className = "ladder-row";
      const stepIndex = document.createElement("div");
      stepIndex.className = "step-index";
      stepIndex.textContent = i === 0 ? "•" : String(i);
      row.appendChild(stepIndex);
      row.appendChild(
        makeTileRow(word, {
          prev: i > 0 ? chain[i - 1] : null,
          target: puzzle.end,
          hinted: state.hintedIndices.has(i),
        })
      );
      els.ladder.appendChild(row);
    });
    els.ladder.scrollTop = els.ladder.scrollHeight;

    els.moveCount.textContent = state.moves;

    const modeLabel = state.mode === "daily" ? "Daily Puzzle" : `Practice · ${puzzle.difficulty}`;
    els.puzzleMeta.textContent = `${modeLabel} — optimal solution: ${puzzle.optimal ?? "?"} moves`;
  }

  function submitGuess(raw) {
    if (state.won) return;
    const word = raw.trim().toLowerCase();
    const last = state.chain[state.chain.length - 1];
    const target = state.puzzle.end;

    if (word.length !== target.length) {
      setMessage(`Word must be ${target.length} letters.`);
      return;
    }
    if (!WORD_SET.has(word)) {
      setMessage(`"${raw.toUpperCase()}" isn't in the word list.`);
      return;
    }
    if (state.chain.includes(word)) {
      setMessage("You already used that word.");
      return;
    }
    const d = diffOne(last, word);
    if (d < 0) {
      setMessage("Change exactly one letter from the previous word.");
      return;
    }

    state.chain.push(word);
    state.moves++;
    setMessage("");
    render();

    if (word === target) {
      finishWin();
    }
  }

  function finishWin() {
    state.won = true;
    saveResultIfDaily();
    showWinModal();
  }

  function showWinModal() {
    const { puzzle, moves, hints } = state;
    const extra = puzzle.optimal ? moves - puzzle.optimal : 0;
    let verdict = "Nailed it!";
    if (puzzle.optimal) {
      if (extra <= 0) verdict = "Perfect — optimal path! 🌟";
      else if (extra <= 2) verdict = "Great job!";
      else verdict = "Solved it!";
    }
    els.winStats.textContent = `${verdict} ${moves} moves used${
      puzzle.optimal ? ` (optimal is ${puzzle.optimal})` : ""
    }${hints ? `, ${hints} hint${hints > 1 ? "s" : ""} used` : ""}.`;
    els.winModal.classList.remove("hidden");
    launchConfetti();
    if (state.mode === "daily") updateStreakBadge();
  }

  function launchConfetti() {
    els.confetti.innerHTML = "";
    const colors = ["#7c8cff", "#ff8cc8", "#4ade80", "#facc15", "#60a5fa"];
    for (let i = 0; i < 40; i++) {
      const piece = document.createElement("div");
      piece.className = "confetti-piece";
      piece.style.left = Math.random() * 100 + "%";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = 1 + Math.random() * 1.2 + "s";
      piece.style.animationDelay = Math.random() * 0.3 + "s";
      els.confetti.appendChild(piece);
    }
  }

  function hint() {
    if (state.won) return;
    const last = state.chain[state.chain.length - 1];
    const path = bfsPath(last, state.puzzle.end);
    if (!path || path.length < 2) {
      setMessage("No hint available from here.");
      return;
    }
    const next = path[1];
    state.chain.push(next);
    state.hintedIndices.add(state.chain.length - 1);
    state.moves++;
    state.hints++;
    setMessage(`Hint: added "${next.toUpperCase()}".`, "info");
    render();
    if (next === state.puzzle.end) finishWin();
  }

  // --- Daily streak / completion persistence ---
  function storageKey(id) {
    return `wld_result_${id}`;
  }

  function saveResultIfDaily() {
    if (state.mode !== "daily") return;
    const id = state.puzzle.id;
    localStorage.setItem(
      storageKey(id),
      JSON.stringify({ moves: state.moves, hints: state.hints, optimal: state.puzzle.optimal })
    );
    const streak = JSON.parse(localStorage.getItem("wld_streak") || '{"count":0,"lastDate":""}');
    const today = id;
    const yesterday = dateStr(new Date(Date.now() - 86400000));
    if (streak.lastDate === today) {
      // already counted today
    } else if (streak.lastDate === yesterday) {
      streak.count += 1;
      streak.lastDate = today;
    } else {
      streak.count = 1;
      streak.lastDate = today;
    }
    localStorage.setItem("wld_streak", JSON.stringify(streak));
  }

  function updateStreakBadge() {
    const streak = JSON.parse(localStorage.getItem("wld_streak") || '{"count":0,"lastDate":""}');
    els.streakBadge.textContent = `🔥 ${streak.count}`;
  }

  function checkAlreadyCompletedToday() {
    const daily = getDailyPuzzle();
    const saved = localStorage.getItem(storageKey(daily.id));
    if (saved) {
      const result = JSON.parse(saved);
      startPuzzle(daily);
      // Replay the finished state for display purposes.
      const path = bfsPath(daily.start, daily.end);
      if (path) {
        state.chain = path;
        state.moves = result.moves;
        state.hints = result.hints;
        state.won = true;
        render();
        setMessage("You already solved today's puzzle. Here's your solved ladder!", "info");
      }
      return true;
    }
    return false;
  }

  // --- Mode switching ---
  function goDaily() {
    state.mode = "daily";
    els.dailyBtn.classList.add("active");
    els.practiceBtn.classList.remove("active");
    els.practicePicker.classList.add("hidden");
    if (!checkAlreadyCompletedToday()) {
      startPuzzle(getDailyPuzzle());
    }
  }

  function goPractice() {
    state.mode = "practice";
    els.practiceBtn.classList.add("active");
    els.dailyBtn.classList.remove("active");
    els.practicePicker.classList.remove("hidden");
    startPuzzle({ ...PUZZLES[0], id: "practice-0" });
    const first = els.puzzleButtons.children[0];
    if (first) first.classList.add("selected");
  }

  // --- Wire up events ---
  els.guessForm.addEventListener("submit", (e) => {
    e.preventDefault();
    submitGuess(els.guessInput.value);
    els.guessInput.value = "";
  });
  els.hintBtn.addEventListener("click", hint);
  els.restartBtn.addEventListener("click", () => startPuzzle(state.puzzle));
  els.dailyBtn.addEventListener("click", goDaily);
  els.practiceBtn.addEventListener("click", goPractice);
  els.playAgainBtn.addEventListener("click", () => {
    els.winModal.classList.add("hidden");
    startPuzzle(state.puzzle);
  });
  els.closeModalBtn.addEventListener("click", () => els.winModal.classList.add("hidden"));

  buildPuzzleButtons();
  updateStreakBadge();
  goDaily();
})();
