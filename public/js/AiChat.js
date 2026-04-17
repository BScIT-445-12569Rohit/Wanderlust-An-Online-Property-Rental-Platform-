window.addEventListener("DOMContentLoaded", loadChat);

if (document.getElementById("ai-box").classList.contains("open")) {
  loadChat();
}


function toggleAI() {
  const box = document.getElementById("ai-box");
  const icon = document.querySelector("#ai-arrow i");

  box.classList.toggle("open");

  if (box.classList.contains("open")) {
    icon.classList.replace("fa-chevron-left", "fa-chevron-right");
  } else {
    icon.classList.replace("fa-chevron-right", "fa-chevron-left");
  }
}

// function sendMsg() {
//   const input = document.getElementById("ai-input");
//   const box = document.getElementById("ai-messages");

//   if (!input.value) return;

//   box.innerHTML += `<p>${input.value}</p>`;
//   input.value = "";

//   box.scrollTop = box.scrollHeight;
// }

async function sendMsg() {
  const input = document.getElementById("ai-input");
  const box = document.getElementById("ai-messages");

  const message = input.value.trim();
  if (!message) return;

  // 👤 USER MESSAGE
  const userDiv = document.createElement("div");
  userDiv.classList.add("message", "user-msg");
  userDiv.innerHTML = `<p>${message}</p>`;
  box.appendChild(userDiv);

  input.value = "";
  box.scrollTop = box.scrollHeight;

  // ⏳ Loading (AI typing)
  const loadingDiv = document.createElement("div");
  loadingDiv.classList.add("message", "ai-msg");
  loadingDiv.innerHTML = `<p>Typing...</p>`;
  box.appendChild(loadingDiv);
  box.scrollTop = box.scrollHeight;

  try {
    const res = await fetch("/aichat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message }),
    });

    const data = await res.json();

    // remove typing
    loadingDiv.remove();

    // AI RESPONSE
    const aiDiv = document.createElement("div");
    aiDiv.classList.add("message", "ai-msg");
    aiDiv.innerHTML = `<p>${data.reply}</p>`;
    box.appendChild(aiDiv);

    box.scrollTop = box.scrollHeight;

  } catch (err) {
    loadingDiv.innerHTML = `<p>Error...</p>`;
  }
}

async function loadChat() {
  const box = document.getElementById("ai-messages");

  try {
    const res = await fetch("/aichat/history");
    const data = await res.json();

    box.innerHTML = "";

    data.messages.forEach(msg => {
      const div = document.createElement("div");

      if (msg.role === "user") {
        div.classList.add("message", "user-msg");
      } else {
        div.classList.add("message", "ai-msg");
      }

      div.innerHTML = `<p>${msg.content}</p>`;
      box.appendChild(div);
    });

    box.scrollTop = box.scrollHeight;

  } catch (err) {
    console.error("Load chat error:", err);
  }
}