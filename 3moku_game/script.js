
const boardElement = document.getElementById("board");
const playerElement = document.getElementById("playerPieces");
const cpuElement = document.getElementById("cpuPieces");
const statusElement = document.getElementById("status");
const messageElement = document.getElementById("message");

const sizes = [
  { name: "大", size: "big", power: 3 },
  { name: "中", size: "medium", power: 2 },
  { name: "小", size: "small", power: 1 }
];

let board;
let reserves;
let turn;
let selected;
let gameOver;
let cpuTimer = null;

function resetGame() {
  clearTimeout(cpuTimer);

  board = Array(9).fill(null);

  reserves = {
    player: sizes.map(s => ({
      ...s,
      owner: "player"
    })),
    cpu: sizes.map(s => ({
      ...s,
      owner: "cpu"
    }))
  };

  turn = "player";
  selected = null;
  gameOver = false;

  messageElement.textContent =
    "駒を選んで盤面をタップしてください。";

  render();
}

function createPiece(piece) {
  const element = document.createElement("div");

  element.className =
    `piece ${piece.size} ${piece.owner}-piece`;

  element.textContent = piece.name;

  return element;
}

function render() {
  boardElement.innerHTML = "";
  playerElement.innerHTML = "";
  cpuElement.innerHTML = "";

  // 待機場所
  ["player", "cpu"].forEach(owner => {
    const container =
      owner === "player" ? playerElement : cpuElement;

    reserves[owner].forEach(piece => {
      const element = createPiece(piece);

      if (owner === "player") {
        element.classList.toggle(
          "selected",
          selected === piece
        );

        element.addEventListener("click", () => {
          if (turn !== "player" || gameOver) return;

          selected = piece;
          messageElement.textContent =
            piece.name + "を選択しました。置く場所を選んでください。";

          render();
        });
      } else {
        element.classList.add("used");
      }

      container.appendChild(element);
    });
  });

  // 盤面
  board.forEach((piece, index) => {
    const cell = document.createElement("div");
    cell.className = "cell";

    if (piece) {
      cell.appendChild(createPiece(piece));
    }

    cell.addEventListener("click", () => {
      if (turn !== "player" || gameOver) return;
      if (!selected) return;

      playMove("player", selected, index);
    });

    boardElement.appendChild(cell);
  });

  statusElement.textContent = gameOver
    ? "ゲーム終了"
    : turn === "player"
      ? "あなたのターン"
      : "CPUのターン";
}

// その場所に駒を置けるか
function canPlace(owner, piece, index) {
  const target = board[index];

  if (!target) return true;

  return (
    target.owner !== owner &&
    piece.power > target.power
  );
}

// 大が挟まれたか調べる
function isBigSandwiched(index, owner) {
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ];

  const row = Math.floor(index / 3);
  const col = index % 3;

  for (const [dr, dc] of directions) {
    const r1 = row + dr;
    const c1 = col + dc;

    const r2 = row - dr;
    const c2 = col - dc;

    if (
      r1 < 0 || r1 > 2 ||
      c1 < 0 || c1 > 2 ||
      r2 < 0 || r2 > 2 ||
      c2 < 0 || c2 > 2
    ) continue;

    const first = board[r1 * 3 + c1];
    const second = board[r2 * 3 + c2];

    if (
      first &&
      second &&
      first.owner !== owner &&
      second.owner !== owner
    ) {
      return true;
    }
  }

  return false;
}

// 3つ並んだか調べる
function checkWin(owner) {
  const lines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  return lines.some(line =>
    line.every(index =>
      board[index] &&
      board[index].owner === owner
    )
  );
}

// 駒を動かす処理
function playMove(owner, piece, index) {
  if (gameOver) return;
  if (!canPlace(owner, piece, index)) return;

  const target = board[index];

  // 相手の小さい駒を待機場所に戻す
  if (target) {
    reserves[target.owner].push(target);

    messageElement.textContent =
      target.name + "の駒が待機場所に戻りました！";
  }

  // 選んだ駒を待機場所から取り出す
  const reserveIndex = reserves[owner].indexOf(piece);

  if (reserveIndex === -1) return;

  reserves[owner].splice(reserveIndex, 1);

  board[index] = piece;

  // 大が挟まれた場合
  if (
    piece.name === "大" &&
    isBigSandwiched(index, owner)
  ) {
    board[index] = null;
    reserves[owner].push(piece);

    messageElement.textContent =
      "大の駒が挟まれた！待機場所に戻りました。";
  }

  selected = null;

  // 勝敗判定
  if (checkWin(owner)) {
    gameOver = true;

    messageElement.textContent =
      owner === "player"
        ? "あなたの勝利！おめでとう！"
        : "CPUの勝利！";

    render();
    return;
  }

  turn = owner === "player" ? "cpu" : "player";

  render();

  if (turn === "cpu") {
    cpuTimer = setTimeout(cpuMove, 700);
  }
}

// CPUの行動
function cpuMove() {
  if (gameOver) return;

  const moves = [];

  reserves.cpu.forEach(piece => {
    for (let i = 0; i < 9; i++) {
      if (canPlace("cpu", piece, i)) {
        moves.push({ piece, index: i });
      }
    }
  });

  if (moves.length === 0) {
    gameOver = true;
    messageElement.textContent =
      "CPUは置ける場所がありません。あなたの勝ち！";
    render();
    return;
  }

  // まず勝てる手を探す
  let chosen = null;

  for (const move of moves) {
    const old = board[move.index];

    if (old) {
      reserves.cpu.push(old);
    }

    reserves.cpu.splice(
      reserves.cpu.indexOf(move.piece), 1
    );

    board[move.index] = move.piece;

    const wins = checkWin("cpu");

    // 仮の配置を元に戻す
    board[move.index] = old;
    reserves.cpu.push(move.piece);

    if (old) {
      reserves.cpu.pop();
    }

    if (wins) {
      chosen = move;
      break;
    }
  }

  // 勝てる手がなければランダム
  if (!chosen) {
    chosen = moves[
      Math.floor(Math.random() * moves.length)
    ];
  }

  playMove("cpu", chosen.piece, chosen.index);
}

document.getElementById("resetButton")
  .addEventListener("click", resetGame);

resetGame();
