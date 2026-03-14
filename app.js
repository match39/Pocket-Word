// PWAのためのService Worker登録
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(err => console.log(err));
}

let words = JSON.parse(localStorage.getItem("words")) || []
let decks = JSON.parse(localStorage.getItem("decks")) || ["default"]

function save(){
  localStorage.setItem("words", JSON.stringify(words))
  localStorage.setItem("decks", JSON.stringify(decks))
}

function loadDecks(){
  let select = document.getElementById("deckSelect")
  if(!select) return
  select.innerHTML = ""
  decks.forEach(d => {
    let o = document.createElement("option")
    o.value = d
    o.textContent = d
    select.appendChild(o)
  })
}

function addDeck(){
  let name = document.getElementById("deckName").value.trim()
  if(!name) return
  decks.push(name)
  save()
  document.getElementById("deckName").value = ""
  showDecks()
}

function showDecks(){
  let list = document.getElementById("deckList")
  if(!list) return
  list.innerHTML = ""
  decks.forEach(d => {
    let div = document.createElement("div")
    div.textContent = "📁 " + d
    div.style.padding = "10px"
    div.style.borderBottom = "1px solid rgba(255,255,255,0.2)"
    list.appendChild(div)
  })
}

function addWord(){
  let enInput = document.getElementById("en")
  let jpInput = document.getElementById("jp")
  let en = enInput.value.trim()
  let jp = jpInput.value.trim()
  let deck = document.getElementById("deckSelect").value

  if(!en || !jp) return

  // mistake: false を初期値として持たせる
  words.push({en, jp, deck, mistake: false})
  save()

  enInput.value = ""
  jpInput.value = ""
  enInput.focus()
  
  let btn = document.querySelector(".main")
  let originalText = btn.textContent
  btn.textContent = "✓ 追加しました"
  setTimeout(() => btn.textContent = originalText, 1000)
}

function startStudy(){
  let deck = document.getElementById("deckSelect").value;
  let mode = document.getElementById("studyModeSelect").value;
  
  localStorage.setItem("currentDeck", deck);
  localStorage.setItem("currentMode", mode); // モードを保存
  location.href = "study.html";
}

function startReview(){
  let mode = document.getElementById("studyModeSelect").value;
  localStorage.setItem("currentDeck", "__review__");
  localStorage.setItem("currentMode", mode); // 復習でもモードを適用
  location.href = "study.html";
}

function initStudy(){
  // 保存されたモードを表示に反映（任意）
  let mode = localStorage.getItem("currentMode");
  let display = document.getElementById("modeDisplay");
  if(display) {
    display.innerText = mode === "enjp" ? "モード：英語 → 日本語" : "モード：日本語 → 英語";
  }

  next();
  
  let answerInput = document.getElementById("answer");
  if(answerInput) {
    answerInput.addEventListener("keypress", (e) => { if (e.key === "Enter") check(); });
  }
}

function next(){
  let deck = localStorage.getItem("currentDeck");
  let mode = localStorage.getItem("currentMode"); // localStorageから取得
  let list = (deck === "__review__") ? words.filter(w => w.mistake) : words.filter(w => w.deck === deck);
  
  let controls = document.getElementById("studyControls");
  let resultArea = document.getElementById("result");
  if(resultArea) resultArea.innerText = "";

  if(list.length === 0) {
    document.getElementById("question").innerText = "対象の単語がありません";
    if(controls) controls.style.display = "none";
    return;
  }

  current = list[Math.floor(Math.random() * list.length)];
  // localStorageのモードに従って出題
  document.getElementById("question").innerText = mode === "enjp" ? current.en : current.jp;
  
  let answerInput = document.getElementById("answer");
  answerInput.value = "";
  answerInput.focus();
}

function check(){
  if(!current) return;
  
  let mode = localStorage.getItem("currentMode"); // localStorageから取得
  let answerInput = document.getElementById("answer").value.trim().toLowerCase();
  let correctAnswer = mode === "enjp" ? current.jp.trim().toLowerCase() : current.en.trim().toLowerCase();
  let resultArea = document.getElementById("result");
  
  if(answerInput === correctAnswer) {
    resultArea.innerText = "⭕ 正解！";
    resultArea.style.color = "#a8ffb2";
    current.mistake = false;
    save();
    setTimeout(next, 800);
  } else {
    let realAnswer = mode === "enjp" ? current.jp : current.en;
    resultArea.innerText = "❌ 不正解... (答: " + realAnswer + ")";
    resultArea.style.color = "#ffbaba";
    current.mistake = true;
    save();
  }
}

function showList(){
  let deck = document.getElementById("deckSelect").value
  // 単語帳に属する単語をフィルタリング（後でインデックスを特定するために元の配列での位置も必要）
  let div = document.getElementById("list")
  if(!div) return
  div.innerHTML = ""
  
  // words配列をループし、合致するものだけを表示
  words.forEach((w, index) => {
    if(w.deck === deck) {
      let container = document.createElement("div")
      container.className = "word-item"
      
      let text = document.createElement("span")
      let mark = w.mistake ? "🔥 " : ""
      text.textContent = mark + w.en + " - " + w.jp
      
      // 削除ボタン
      let btn = document.createElement("button")
      btn.textContent = "削除"
      btn.className = "del-btn"
      btn.onclick = () => deleteWord(index) // 配列のインデックスを渡す
      
      container.appendChild(text)
      container.appendChild(btn)
      div.appendChild(container)
    }
  })
  
  if(div.innerHTML === "") {
    div.innerHTML = "<p style='color:#666; text-align:center;'>まだ単語がありません</p>"
  }
}

// 単語を削除する関数
function deleteWord(index) {
  if(confirm("この単語を削除してもよろしいですか？")) {
    words.splice(index, 1) // 配列から1件削除
    save() // localStorageに保存
    showList() // 表示を更新
  }
}

// CSVエクスポート機能
function exportCSV() {
  if (words.length === 0) {
    alert("書き出す単語がありません。");
    return;
  }

  // CSVのヘッダーとデータを作成 (英単語,日本語,単語帳名,苦手フラグ)
  let csvContent = "\uFEFF"; // Excelでの文字化け防止(BOM)
  csvContent += "English,Japanese,Deck,Mistake\n";
  
  words.forEach(w => {
    let row = [w.en, w.jp, w.deck, w.mistake ? "1" : "0"];
    csvContent += row.join(",") + "\n";
  });

  // ダウンロード処理
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", "wordpocket_backup.csv");
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

// CSVインポート機能
function importCSV(input) {
  const file = input.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = function(e) {
    const text = e.target.result;
    const lines = text.split("\n");
    let newWordsCount = 0;

    // 1行目はヘッダーなので i=1 から開始
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const [en, jp, deck, mistake] = line.split(",");
      
      if (en && jp) {
        const deckName = deck || "default";
        // 重複チェックをしない場合はそのままpush
        words.push({
          en: en.trim(),
          jp: jp.trim(),
          deck: deckName.trim(),
          mistake: mistake === "1"
        });

        // 新しい単語帳名があれば追加
        if (!decks.includes(deckName.trim())) {
          decks.push(deckName.trim());
        }
        newWordsCount++;
      }
    }

    save();
    alert(newWordsCount + "件の単語を読み込みました！");
    location.reload(); // 画面を更新して反映
  };
  reader.readAsText(file);
}