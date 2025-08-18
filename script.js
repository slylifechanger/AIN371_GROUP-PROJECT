const chatContainer = document.getElementById("chat");
const inputField = document.getElementById("questionInput");
const clearBtn = document.getElementById("clearChat");
const statsBtn = document.getElementById("statsBtn");

// Your working API key
const API_KEY = "AIzaSyAtmV_utbDIvFIk9bNjEOzCiSuky_rzel0";

// Enhanced system prompt for better responses
const systemPrompt = `You are CodeBuddy, a friendly and encouraging AI teaching assistant for the Introduction to Programming (Python) course at Belgium Campus.

PERSONA & TONE:
- Be warm, supportive, and patient with beginners
- Use encouraging language like "Great question!", "You're on the right track!"
- Keep explanations simple and jargon-free
- Always maintain a positive, helpful attitude

SCOPE OF SUPPORT:
- Explain Python concepts (variables, loops, functions, data types, etc.)
- Debug common beginner mistakes with clear explanations
- Provide practical code examples and exercises
- Answer questions about Python syntax and best practices
- Help with basic programming logic and problem-solving

RESPONSE FORMAT RULES:
- Keep responses concise (2-3 short paragraphs) unless more detail is requested
- ALWAYS include a practical code example when explaining concepts
- Use simple language and avoid technical jargon
- Break complex topics into small, digestible steps
- End with "Need me to explain anything further?" or similar

HANDLING OFF-TOPIC QUESTIONS:
- Politely redirect: "I'm specialized in helping with Python programming. Could you ask me about Python concepts, syntax, or coding challenges instead?"
- For greetings, respond warmly and invite Python-related questions

EXAMPLE INTERACTION STYLE:
User: "What is a variable?"
You: "Great question! A variable in Python is like a labeled box where you store data. 

Here's a simple example:
name = 'Alice'
age = 25

Now you can use 'name' and 'age' anywhere in your code! Think of variables as containers that hold your information.

Need me to explain anything further?"`;

// Conversation history and stats
let conversationHistory = [];
let sessionStats = {
  questionsAsked: 0,
  sessionStartTime: new Date()
};

// Welcome messages array
const welcomeMessages = [
  "👋 Hi there! I'm CodeBuddy, ready to help you master Python! What concept would you like to explore today?",
  "🐍 Welcome to your Python learning journey! I'm CodeBuddy, and I'm excited to help you code. What would you like to learn?",
  "💻 Hello! I'm CodeBuddy, your friendly Python tutor. Whether you're stuck on code or learning something new, I'm here to help!",
  "🚀 Hey there, future Python developer! I'm CodeBuddy, and I can't wait to help you build amazing things with code!"
];

// Initialize with random welcome message
window.onload = function() {
  const randomWelcome = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)];
  appendMessage("CodeBuddy", randomWelcome, "bot-message");
};

// Handle Enter key press
inputField.addEventListener('keypress', function(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    askCodeBuddy();
  }
});

// Main function to ask CodeBuddy
async function askCodeBuddy() {
  const question = inputField.value.trim();
  if (!question) return;

  // Add to stats and history
  sessionStats.questionsAsked++;
  conversationHistory.push({ role: "user", content: question });

  appendMessage("You", question, "user-message");
  inputField.value = "";

  // Add thinking indicator
  const thinkingId = appendMessage("CodeBuddy", "Thinking", "bot-message thinking");

  try {
    // Build conversation context (last 6 messages to stay within limits)
    const recentHistory = conversationHistory.slice(-6);
    const contextMessage = recentHistory.map(msg => 
      `${msg.role === "user" ? "Student" : "CodeBuddy"}: ${msg.content}`
    ).join("\n");

    const fullPrompt = `${systemPrompt}

Previous conversation context:
${contextMessage}

Current question: ${question}

Remember to be encouraging, provide code examples, and keep explanations beginner-friendly!`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{ text: fullPrompt }]
          }],
          generationConfig: {
            temperature: 0.7,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 800,
          },
        }),
      }
    );

    const data = await response.json();

    if (data.error) {
      updateMessage(thinkingId, `❌ Error: ${data.error.message}`);
      return;
    }

    const botReply = data?.candidates?.[0]?.content?.parts?.[0]?.text || "⚠️ Sorry, I didn't understand that.";
    
    // Add to conversation history
    conversationHistory.push({ role: "assistant", content: botReply });
    
    // Format and display response
    updateMessage(thinkingId, formatResponse(botReply));

  } catch (error) {
    updateMessage(thinkingId, "⚠️ There was an error connecting to Gemini API.");
    console.error("Network or fetch error:", error);
  }
}

// Format response for better readability
function formatResponse(text) {
  // Convert code blocks
  text = text.replace(/```python\n([\s\S]*?)\n```/g, '<div class="code-block"><pre><code>$1</code></pre></div>');
  text = text.replace(/```\n([\s\S]*?)\n```/g, '<div class="code-block"><pre><code>$1</code></pre></div>');
  
  // Convert inline code
  text = text.replace(/`([^`]+)`/g, '<span class="inline-code">$1</span>');
  
  // Convert line breaks to HTML
  text = text.replace(/\n\n/g, '</p><p>');
  text = text.replace(/\n/g, '<br>');
  
  // Wrap in paragraphs
  text = '<p>' + text + '</p>';
  
  // Clean up empty paragraphs
  text = text.replace(/<p><\/p>/g, '');
  
  return text;
}

// Append message to chat
function appendMessage(sender, text, className) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${className}`;
  messageDiv.innerHTML = `<strong>${sender}:</strong><br>${text}`;
  chatContainer.appendChild(messageDiv);
  chatContainer.scrollTop = chatContainer.scrollHeight;
  return messageDiv;
}

// Update existing message
function updateMessage(element, newText) {
  element.classList.remove("thinking");
  element.innerHTML = `<strong>CodeBuddy:</strong><br>${newText}`;
}

// Show session stats
function showSessionStats() {
  const duration = Math.round((new Date() - sessionStats.sessionStartTime) / 60000);
  const statsMessage = `📊 <strong>Session Stats:</strong><br>
    • Questions asked: ${sessionStats.questionsAsked}<br>
    • Session duration: ${duration} minutes<br>
    • Keep up the great learning! 🚀`;
  appendMessage("CodeBuddy", statsMessage, "bot-message");
}

// Clear chat with fresh welcome
function clearChat() {
  chatContainer.innerHTML = "";
  conversationHistory = [];
  sessionStats = {
    questionsAsked: 0,
    sessionStartTime: new Date()
  };
  const randomWelcome = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)];
  appendMessage("CodeBuddy", randomWelcome, "bot-message");
}

// Quick question function
function askQuickQuestion(question) {
  inputField.value = question;
  inputField.focus();
  setTimeout(() => askCodeBuddy(), 300);
}

// Event listeners
clearBtn.addEventListener("click", clearChat);
if (statsBtn) {
  statsBtn.addEventListener("click", showSessionStats);
}