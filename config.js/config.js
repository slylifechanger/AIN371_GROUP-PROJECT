const CONFIG = {
  // Gemini API key 
  GEMINI_API_KEY: "AIzaSyC0FOtRsv8xkw4bUYILW83GLtS2WvM9m3c",
  
  // Application settings
  APP_NAME: "CodeBuddy",
  APP_VERSION: "2.0.0",
  

  // Chat settings
  MAX_HISTORY_ITEMS: 100,
  TYPING_INDICATOR_DELAY: 1000,
  
  // UI settings
  THEME: "python", // python, dark, light
  ANIMATIONS_ENABLED: true
};

// Export configuration
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CONFIG;
}
