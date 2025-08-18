/**
 * CodeBuddy v2.0 - AI Python Teaching Assistant
 * Main JavaScript file with merged functionality from both versions
 */

// Global Variables
let chatContainer, questionInput, voiceBtn, askBtn, suggestionsContainer;
let newChatBtn, clearHistoryBtn, statsBtn, themeToggle;

// Configuration from config.js
let API_KEY = "AIzaSyAtmV_utbDIvFIk9bNjEOzCiSuky_rzel0";
let APP_CONFIG = {};

// Chat state management
let conversationHistory = [];
let currentChatId = Date.now();
let sessionStats = {
  questionsAsked: 0,
  sessionStartTime: new Date(),
  totalChats: 0
};

// Speech recognition setup
let recognition = null;
let isRecording = false;

// Theme management
let currentTheme = 'light';

/**
 * Initialize the application when DOM is loaded
 */
document.addEventListener('DOMContentLoaded', function() {
  console.log("🚀 CodeBuddy v2.0 initializing...");
  
  // Load configuration
  loadConfiguration();
  
  // Initialize DOM elements
  if (!initializeDOMElements()) {
    console.error("❌ Failed to initialize DOM elements");
    return;
  }
  
  // Setup event listeners
  setupEventListeners();
  
  // Initialize speech recognition
  initializeSpeechRecognition();
  
  // Load saved data
  loadTheme();
  loadChatHistory();
  
  // Show welcome message
  showWelcomeMessage();
  
  console.log("✅ CodeBuddy v2.0 initialized successfully!");
});

/**
 * Load configuration from config.js
 */
function loadConfiguration() {
  if (typeof CONFIG !== 'undefined') {
    APP_CONFIG = CONFIG;
    API_KEY = CONFIG.GEMINI_API_KEY || API_KEY;
    console.log("✅ Configuration loaded");
  } else {
    console.warn("⚠️ Config file not found, using defaults");
    APP_CONFIG = {
      APP_NAME: "CodeBuddy",
      APP_VERSION: "2.0.0",
      MAX_HISTORY_ITEMS: 100,
      TYPING_INDICATOR_DELAY: 1000,
      THEME: "light"
    };
  }
}

/**
 * Initialize DOM elements
 */
function initializeDOMElements() {
  chatContainer = document.getElementById("chatBox");
  questionInput = document.getElementById("questionInput");
  voiceBtn = document.getElementById("voiceBtn");
  askBtn = document.getElementById("askBtn");
  suggestionsContainer = document.getElementById("suggestions");
  newChatBtn = document.getElementById("newChatBtn");
  clearHistoryBtn = document.getElementById("clearHistoryBtn");
  statsBtn = document.getElementById("statsBtn");
  themeToggle = document.getElementById("themeToggle");
  
  // Check if all critical elements exist
  const requiredElements = [
    chatContainer, questionInput, voiceBtn, askBtn, 
    newChatBtn, clearHistoryBtn, statsBtn, themeToggle
  ];
  
  return requiredElements.every(element => element !== null);
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
  // Input handling
  questionInput.addEventListener('keypress', handleKeyPress);
  questionInput.addEventListener('input', autoResizeTextarea);
  
  // Button clicks
  askBtn.addEventListener('click', askCodeBuddy);
  voiceBtn.addEventListener('click', toggleVoiceInput);
  newChatBtn.addEventListener('click', startNewChat);
  clearHistoryBtn.addEventListener('click', clearChatHistory);
  statsBtn.addEventListener('click', showSessionStats);
  themeToggle.addEventListener('click', toggleTheme);
  
  // Quick action buttons
  document.querySelectorAll('.quick-btn').forEach(btn => {
    btn.addEventListener('click', function() {
      const question = this.getAttribute('data-question');
      askQuickQuestion(question);
    });
  });
  
  console.log("✅ Event listeners setup complete");
}

/**
 * Initialize speech recognition
 */
function initializeSpeechRecognition() {
  if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
    recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    
    recognition.onresult = function(event) {
      const transcript = event.results[0][0].transcript;
      questionInput.value = transcript;
      stopRecording();
      // Auto-ask after voice input
      setTimeout(() => askCodeBuddy(), 500);
    };
    
    recognition.onerror = function(event) {
      console.error('Speech recognition error:', event.error);
      stopRecording();
      showNotification('Voice input error. Please try again.', 'error');
    };
    
    recognition.onend = function() {
      stopRecording();
    };
    
    console.log("✅ Speech recognition initialized");
  } else {
    console.warn("⚠️ Speech recognition not supported");
    voiceBtn.style.display = 'none';
  }
}

/**
 * Handle keyboard input
 */
function handleKeyPress(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    askCodeBuddy();
  }
}

/**
 * Auto-resize textarea based on content
 */
function autoResizeTextarea() {
  questionInput.style.height = 'auto';
  questionInput.style.height = Math.min(questionInput.scrollHeight, 120) + 'px';
}

/**
 * Toggle voice input recording
 */
function toggleVoiceInput() {
  if (!recognition) {
    showNotification('Voice input not supported in your browser', 'error');
    return;
  }
  
  if (isRecording) {
    recognition.stop();
  } else {
    recognition.start();
    startRecording();
  }
}

/**
 * Start recording animation
 */
function startRecording() {
  isRecording = true;
  voiceBtn.classList.add('recording');
  voiceBtn.innerHTML = '<i class="fas fa-stop"></i>';
  showNotification('Listening... Speak now!', 'info');
}

/**
 * Stop recording animation
 */
function stopRecording() {
  isRecording = false;
  voiceBtn.classList.remove('recording');
  voiceBtn.innerHTML = '<i class="fas fa-microphone"></i>';
}

/**
 * Main function to ask CodeBuddy
 */
async function askCodeBuddy() {
  const question = questionInput.value.trim();
  if (!question) return;
  
  // Update stats
  sessionStats.questionsAsked++;
  
  // Add user message
  appendMessage("You", question, "user-message");
  questionInput.value = "";
  autoResizeTextarea();
  
  // Clear suggestions
  clearSuggestions();
  
  // Show thinking indicator
  const thinkingId = showThinkingIndicator();
  
  try {
    let response;
    
    // Check if API key is configured
    if (API_KEY === "YOUR_GEMINI_API_KEY_HERE") {
      console.log("🔄 Running in demo mode");
      response = await getDemoResponse(question);
    } else {
      console.log("🔄 Calling Gemini API");
      response = await callGeminiAPI(question);
    }
    
    // Remove thinking indicator
    removeThinkingIndicator(thinkingId);
    
    // Add bot response
    appendMessage("CodeBuddy", response, "bot-message");
    
    // Add to conversation history
    addToConversationHistory("user", question);
    addToConversationHistory("assistant", response);
    
    // Show contextual suggestions
    showContextualSuggestions(response);
    
  } catch (error) {
    console.error("❌ Error in askCodeBuddy:", error);
    removeThinkingIndicator(thinkingId);
    
    const errorMessage = `⚠️ **Error occurred:**\n\n${error.message}\n\n**Troubleshooting:**\n• Check your internet connection\n• Verify your API key is correct\n• Try refreshing the page`;
    appendMessage("CodeBuddy", errorMessage, "bot-message");
  }
}

/**
 * Call Gemini API with conversation context
 */
async function callGeminiAPI(question) {
  // Build conversation context (last 6 messages)
  const recentHistory = conversationHistory.slice(-6);
  const contextMessage = recentHistory.map(msg => 
    `${msg.role === "user" ? "Student" : "CodeBuddy"}: ${msg.content}`
  ).join("\n");
  
  const systemPrompt = `You are CodeBuddy, a friendly and encouraging AI teaching assistant for the Introduction to Programming (Python) course at Belgium Campus.

PERSONA & TONE:
- Be warm, supportive, and patient with beginners
- Use encouraging language like "Great question!", "You're on the right track!"
- Keep explanations simple and jargon-free
- Always maintain a positive, helpful attitude

SCOPE OF SUPPORT:
- Explain Python concepts (variables, loops, functions, data types, etc.)
- Debug common beginner mistakes with clear explanationsS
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
- For greetings, respond warmly and invite Python-related questions`;

  const fullPrompt = `${systemPrompt}

Previous conversation context:
${contextMessage}

Current question: ${question}

Remember to be encouraging, provide code examples, and keep explanations beginner-friendly!`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{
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

  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
  }

  const data = await response.json();

  if (data.error) {
    throw new Error(`API Error: ${data.error.message}`);
  }

  const botReply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!botReply) {
    throw new Error('No response content received from API');
  }

  return botReply;
}

/**
 * Get demo response when API key is not configured
 */
async function getDemoResponse(question) {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000));
  
  const lowerQuestion = question.toLowerCase();
  
  if (lowerQuestion.includes('variable') || lowerQuestion.includes('var')) {
    return `🐍 **Variables in Python**

Great question! A variable is like a labeled container that stores data. Think of it as a box where you can put different types of information.

**Basic Variable Assignment:**
\`\`\`python
# Creating variables
name = "Alice"
age = 25
height = 1.75
is_student = True

# Using variables
print("Hello, " + name)
print(f"Age: {age}")
print(f"Height: {height} meters")
print(f"Is student: {is_student}")
\`\`\`

**Key Points:**
• Variables don't need type declarations
• Use descriptive names (e.g., \`student_name\` not \`sn\`)
• Python is case-sensitive (\`Name\` ≠ \`name\`)
• Use underscores for multi-word names (\`first_name\`)

Need me to explain anything further?`;
  }
  
  else if (lowerQuestion.includes('function') || lowerQuestion.includes('def')) {
    return `🐍 **Functions in Python**

Excellent question! Functions are reusable blocks of code that perform specific tasks. They help organize your code and avoid repetition.

**Basic Function Syntax:**
\`\`\`python
def greet(name):
    """This function greets a person"""
    message = f"Hello, {name}! Welcome to Python!"
    return message

# Calling the function
result = greet("Alice")
print(result)  # Output: Hello, Alice! Welcome to Python!
\`\`\`

**Function Components:**
• \`def\` - keyword to define a function
• \`greet\` - function name
• \`name\` - parameter (input)
• \`return\` - sends output back

Need me to explain anything further?`;
  }
  
  else if (lowerQuestion.includes('loop') || lowerQuestion.includes('for') || lowerQuestion.includes('while')) {
    return `🐍 **Loops in Python**

Great question! Loops allow you to repeat code multiple times. Python has two main types: \`for\` loops and \`while\` loops.

**For Loop (Most Common):**
\`\`\`python
# Loop through a range of numbers
for i in range(5):
    print(f"Count: {i}")

# Loop through a list
fruits = ["apple", "banana", "orange"]
for fruit in fruits:
    print(f"I like {fruit}")
\`\`\`

**While Loop:**
\`\`\`python
# Count down from 5
count = 5
while count > 0:
    print(f"Countdown: {count}")
    count -= 1
print("Blast off!")
\`\`\`

Need me to explain anything further?`;
  }
  
  else if (lowerQuestion.includes('data type') || lowerQuestion.includes('type')) {
    return `🐍 **Data Types in Python**

Excellent question! Python has several built-in data types. Each type has specific properties and uses.

**Basic Data Types:**
\`\`\`python
# Numbers
integer_num = 42          # int
float_num = 3.14         # float

# Text
string_text = "Hello"    # str

# Boolean
is_true = True           # bool
is_false = False         # bool

# Collections
my_list = [1, 2, 3]     # list
my_dict = {"key": "value"}  # dict
\`\`\`

**Type Checking:**
\`\`\`python
print(type(42))          # <class 'int'>
print(type("Hello"))     # <class 'str'>
print(type([1, 2, 3]))  # <class 'list'>
\`\`\`

Need me to explain anything further?`;
  }
  
  else if (lowerQuestion.includes('calculator') || lowerQuestion.includes('math')) {
    return `🐍 **Simple Calculator Program**

Great idea! Here's a basic calculator that demonstrates variables, functions, and user input:

\`\`\`python
def calculator():
    print("🐍 Simple Python Calculator")
    print("Operations: +, -, *, /")
    
    # Get user input
    num1 = float(input("Enter first number: "))
    operator = input("Enter operator: ")
    num2 = float(input("Enter second number: "))
    
    # Perform calculation
    if operator == "+":
        result = num1 + num2
    elif operator == "-":
        result = num1 - num2
    elif operator == "*":
        result = num1 * num2
    elif operator == "/":
        if num2 != 0:
            result = num1 / num2
        else:
            return "Error: Cannot divide by zero!"
    else:
        return "Error: Invalid operator!"
    
    return f"{num1} {operator} {num2} = {result}"

# Run the calculator
print(calculator())
\`\`\`

Need me to explain anything further?`;
  }
  
  else {
    return `👋 **Hello there!**

I'm CodeBuddy, your AI Python teaching assistant! I'm here to help you learn Python programming for your course at Belgium Campus.

**What I can help you with:**
🐍 Python programming concepts (variables, loops, functions, data types)
🔧 Debugging common Python errors
💡 Code examples and best practices
📚 Step-by-step explanations for beginners

**Try asking me about:**
• "What is a variable in Python?"
• "How do I create a function?"
• "Explain loops in Python"
• "What are data types?"
• "Show me a simple calculator program"

What would you like to learn about first?`;
  }
}

/**
 * Show thinking indicator
 */
function showThinkingIndicator() {
  const thinkingDiv = document.createElement("div");
  thinkingDiv.className = "message bot-message thinking-indicator";
  thinkingDiv.innerHTML = `
    <div class="message-header">
      <span class="message-sender">CodeBuddy</span>
    </div>
    <div class="thinking-content">
      <span>Thinking</span>
      <div class="thinking-dots">
        <span></span><span></span><span></span>
      </div>
    </div>
  `;
  
  chatContainer.appendChild(thinkingDiv);
  scrollToBottom();
  
  return thinkingDiv;
}

/**
 * Remove thinking indicator
 */
function removeThinkingIndicator(element) {
  if (element && element.parentNode) {
    element.parentNode.removeChild(element);
  }
}

/**
 * Append message to chat
 */
function appendMessage(sender, text, className) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `message ${className}`;
  
  const formattedText = formatResponse(text);
  
  messageDiv.innerHTML = `
    <div class="message-header">
      <span class="message-sender">${sender}</span>
      ${className === 'bot-message' ? '<button class="copy-btn" onclick="copyMessage(this)" title="Copy message"><i class="fas fa-copy"></i></button>' : ''}
    </div>
    <div class="message-content">${formattedText}</div>
  `;
  
  chatContainer.appendChild(messageDiv);
  scrollToBottom();
}

/**
 * Format response text with code blocks and styling
 */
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

/**
 * Copy message content to clipboard
 */
function copyMessage(button) {
  const messageContent = button.closest('.message').querySelector('.message-content');
  const textToCopy = messageContent.innerText || messageContent.textContent;
  
  navigator.clipboard.writeText(textToCopy).then(() => {
    // Show feedback
    const originalIcon = button.innerHTML;
    button.innerHTML = '<i class="fas fa-check"></i>';
    button.style.background = '#48bb78';
    
    setTimeout(() => {
      button.innerHTML = originalIcon;
      button.style.background = '';
    }, 2000);
    
    showNotification('Message copied to clipboard!', 'success');
  }).catch(err => {
    console.error('Failed to copy:', err);
    showNotification('Failed to copy message', 'error');
  });
}

/**
 * Scroll chat to bottom
 */
function scrollToBottom() {
  chatContainer.scrollTop = chatContainer.scrollHeight;
}

/**
 * Ask a quick question
 */
function askQuickQuestion(question) {
  questionInput.value = question;
  autoResizeTextarea();
  setTimeout(() => askCodeBuddy(), 300);
}

/**
 * Show contextual suggestions based on response
 */
function showContextualSuggestions(response) {
  const suggestions = [];
  const lowerResponse = response.toLowerCase();
  
  if (lowerResponse.includes('variable')) {
    suggestions.push(
      'How do I change variable values?',
      'What are global vs local variables?',
      'Show me variable naming conventions'
    );
  } else if (lowerResponse.includes('function')) {
    suggestions.push(
      'How do I return values from functions?',
      'What are parameters and arguments?',
      'Show me more function examples'
    );
  } else if (lowerResponse.includes('loop')) {
    suggestions.push(
      'How do I break out of loops?',
      'What are nested loops?',
      'Show me loop examples with lists'
    );
  } else if (lowerResponse.includes('list') || lowerResponse.includes('array')) {
    suggestions.push(
      'How do I add items to a list?',
      'What are list methods?',
      'Show me list operations'
    );
  } else if (lowerResponse.includes('data type')) {
    suggestions.push(
      'How do I convert between types?',
      'What are dictionaries?',
      'Show me string methods'
    );
  } else {
    suggestions.push(
      'Can you give me another example?',
      'What should I learn next?',
      'How do I practice this concept?'
    );
  }
  
  showSuggestions(suggestions);
}

/**
 * Show suggestion buttons
 */
function showSuggestions(suggestions) {
  if (!suggestionsContainer) return;
  
  suggestionsContainer.innerHTML = '';
  
  suggestions.forEach(suggestion => {
    const btn = document.createElement('button');
    btn.className = 'suggestion-btn';
    btn.textContent = suggestion;
    btn.onclick = () => askQuickQuestion(suggestion);
    suggestionsContainer.appendChild(btn);
  });
}

/**
 * Clear suggestions
 */
function clearSuggestions() {
  if (suggestionsContainer) {
    suggestionsContainer.innerHTML = '';
  }
}

/**
 * Show welcome message
 */
function showWelcomeMessage() {
  const welcomeMessages = [
    "👋 Hi there! I'm CodeBuddy, ready to help you master Python! What concept would you like to explore today?",
    "🐍 Welcome to your Python learning journey! I'm CodeBuddy, and I'm excited to help you code. What would you like to learn?",
    "💻 Hello! I'm CodeBuddy, your friendly Python tutor. Whether you're stuck on code or learning something new, I'm here to help!",
    "🚀 Hey there, future Python developer! I'm CodeBuddy, and I can't wait to help you build amazing things with code!"
  ];
  
  const randomWelcome = welcomeMessages[Math.floor(Math.random() * welcomeMessages.length)];
  appendMessage("CodeBuddy", randomWelcome, "bot-message");
  
  // Show initial suggestions
  showSuggestions([
    "What is a variable in Python?",
    "How do I create a function?",
    "Explain loops in Python",
    "What are data types?",
    "Show me a simple calculator program"
  ]);
}

/**
 * Start a new chat
 */
function startNewChat() {
  currentChatId = Date.now();
  conversationHistory = [];
  chatContainer.innerHTML = '';
  clearSuggestions();
  sessionStats.totalChats++;
  showWelcomeMessage();
  saveChatHistory();
  showNotification('New chat started!', 'success');
}

/**
 * Clear chat history
 */
function clearChatHistory() {
  if (confirm('Are you sure you want to clear all chat history? This cannot be undone.')) {
    conversationHistory = [];
    chatContainer.innerHTML = '';
    clearSuggestions();
    sessionStats = {
      questionsAsked: 0,
      sessionStartTime: new Date(),
      totalChats: 0
    };
    showWelcomeMessage();
    saveChatHistory();
    showNotification('Chat history cleared!', 'success');
  }
}

/**
 * Show session statistics
 */
function showSessionStats() {
  const duration = Math.round((new Date() - sessionStats.sessionStartTime) / 60000);
  const avgQuestionsPerChat = sessionStats.totalChats > 0 ? 
    Math.round(sessionStats.questionsAsked / sessionStats.totalChats) : 0;
  
  const statsMessage = `📊 **Session Statistics**

**Current Session:**
• Questions asked: ${sessionStats.questionsAsked}
• Session duration: ${duration} minutes
• Total chats: ${sessionStats.totalChats}
• Average questions per chat: ${avgQuestionsPerChat}

**Learning Progress:**
• Keep up the great work! 🚀
• Remember to practice coding regularly
• Try building small projects to reinforce concepts

**Tips for Better Learning:**
• Ask specific questions about concepts you don't understand
• Request code examples for better understanding
• Practice the examples I provide in your own Python environment

Ready to continue learning? What would you like to explore next?`;
  
  appendMessage("CodeBuddy", statsMessage, "bot-message");
}

/**
 * Toggle theme between light and dark
 */
function toggleTheme() {
  currentTheme = currentTheme === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', currentTheme);
  
  // Update theme toggle icon
  const icon = themeToggle.querySelector('i');
  icon.className = currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
  
  // Save theme preference
  localStorage.setItem('codebuddy_theme', currentTheme);
  
  showNotification(`Switched to ${currentTheme} theme`, 'info');
}

/**
 * Load saved theme
 */
function loadTheme() {
  const savedTheme = localStorage.getItem('codebuddy_theme');
  if (savedTheme) {
    currentTheme = savedTheme;
    document.documentElement.setAttribute('data-theme', currentTheme);
    
    // Update theme toggle icon
    const icon = themeToggle.querySelector('i');
    icon.className = currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
  }
}

/**
 * Add message to conversation history
 */
function addToConversationHistory(role, content) {
  conversationHistory.push({
    role: role,
    content: content,
    timestamp: new Date().toISOString(),
    chatId: currentChatId
  });
  
  // Limit history size
  if (conversationHistory.length > APP_CONFIG.MAX_HISTORY_ITEMS) {
    conversationHistory = conversationHistory.slice(-APP_CONFIG.MAX_HISTORY_ITEMS);
  }
  
  saveChatHistory();
}

/**
 * Save chat history to localStorage
 */
function saveChatHistory() {
  try {
    const historyData = {
      conversationHistory: conversationHistory,
      sessionStats: sessionStats,
      currentChatId: currentChatId
    };
    localStorage.setItem('codebuddy_chat_history', JSON.stringify(historyData));
  } catch (error) {
    console.error('Failed to save chat history:', error);
  }
}

/**
 * Load chat history from localStorage
 */
function loadChatHistory() {
  try {
    const saved = localStorage.getItem('codebuddy_chat_history');
    if (saved) {
      const historyData = JSON.parse(saved);
      conversationHistory = historyData.conversationHistory || [];
      sessionStats = historyData.sessionStats || sessionStats;
      currentChatId = historyData.currentChatId || currentChatId;
      
      // Restore recent messages from current chat
      const currentChatMessages = conversationHistory.filter(msg => msg.chatId === currentChatId);
      const recentMessages = currentChatMessages.slice(-6); // Last 3 Q&A pairs
      
      recentMessages.forEach(msg => {
        const sender = msg.role === 'user' ? 'You' : 'CodeBuddy';
        const className = msg.role === 'user' ? 'user-message' : 'bot-message';
        appendMessage(sender, msg.content, className);
      });
      
      console.log(`✅ Loaded ${conversationHistory.length} messages from history`);
    }
  } catch (error) {
    console.error('Failed to load chat history:', error);
    conversationHistory = [];
  }
}

/**
 * Show notification to user
 */
function showNotification(message, type = 'info') {
  // Create notification element
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  // Style the notification
  Object.assign(notification.style, {
    position: 'fixed',
    top: '20px',
    right: '20px',
    padding: '12px 20px',
    borderRadius: '8px',
    color: 'white',
    fontWeight: '500',
    zIndex: '10000',
    opacity: '0',
    transform: 'translateX(100%)',
    transition: 'all 0.3s ease'
  });
  
  // Set background color based on type
  const colors = {
    success: '#48bb78',
    error: '#f56565',
    warning: '#ed8936',
    info: '#4299e1'
  };
  notification.style.background = colors[type] || colors.info;
  
  // Add to page
  document.body.appendChild(notification);
  
  // Animate in
  setTimeout(() => {
    notification.style.opacity = '1';
    notification.style.transform = 'translateX(0)';
  }, 100);
  
  // Remove after delay
  setTimeout(() => {
    notification.style.opacity = '0';
    notification.style.transform = 'translateX(100%)';
    setTimeout(() => {
      if (notification.parentNode) {
        notification.parentNode.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

/**
 * Handle errors gracefully
 */
window.addEventListener('error', function(event) {
  console.error('Global error:', event.error);
  showNotification('An unexpected error occurred. Please refresh the page.', 'error');
});

/**
 * Handle unhandled promise rejections
 */
window.addEventListener('unhandledrejection', function(event) {
  console.error('Unhandled promise rejection:', event.reason);
  showNotification('A network error occurred. Please check your connection.', 'error');
});

// Export functions for global access (for onclick handlers)
window.copyMessage = copyMessage;
window.askQuickQuestion = askQuickQuestion;