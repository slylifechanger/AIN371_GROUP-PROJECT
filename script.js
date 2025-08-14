const chatContainer = document.getElementById("chat");
const inputField = document.getElementById("questionInput");
const clearBtn = document.getElementById("clearChat");

const API_KEY = "AIzaSyAtmV_utbDIvFIk9bNjEOzCiSuky_rzel0";

const systemPrompt = `You are CodeBuddy, a friendly and helpful AI assistant for the Introduction to Programming (Python) course.
Explain Python concepts simply, fix beginner mistakes, and give examples that are easy to understand.`;

// Handle sending a question
async function askCodeBuddy() {
  const question = inputField.value.trim();
  if (!question) return;

  appendMessage("You", question, "user-message");
  inputField.value = "";

  // Add a "thinking" placeholder message
  const thinkingId = appendMessage("CodeBuddy", "Thinking", "bot-message thinking");

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: `${systemPrompt}\n\n${question}` }]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            topK: 1,
            topP: 1,
            maxOutputTokens: 512,
          },
        }),
      }
    );

    const data = await response.json();
    console.log("Gemini API response:", data);

    if (data.error) {
      updateMessage(thinkingId, `❌ Error: ${data.error.message}`);
      return;
    }

    const botReply =
      data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "⚠️ Sorry, I didn't understand that.";

    updateMessage(thinkingId, botReply);

  } catch (error) {
    updateMessage(thinkingId, "⚠️ There was an error connecting to Gemini API.");
    console.error("Network or fetch error:", error);
  }
}

// Append message to chat
function appendMessage(sender, text, className) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${className}`;
  messageDiv.innerHTML = `<strong>${sender}:</strong><br>${text}`;
  chatContainer.appendChild(messageDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return messageDiv; // return element so we can update it later
}

// Update existing message
function updateMessage(element, newText) {
  element.classList.remove("thinking");
  element.innerHTML = `<strong>CodeBuddy:</strong><br>${newText}`;
}

// Clear chat history
clearBtn.addEventListener("click", () => {
  chatContainer.innerHTML = "";
});
