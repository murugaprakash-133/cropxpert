export const translations = {
  en: {
    // Navigation
    home: 'Home',
    advisory: 'Advisory',
    diagnostics: 'Diagnostics',
    community: 'Community',
    profile: 'Profile',
    
    // Home Screen
    welcome: 'Welcome',
    todayWeather: "Today's Weather",
    recentAdvisories: 'Recent Advisories',
    quickActions: 'Quick Actions',
    askQuestion: 'Ask Question',
    takePhoto: 'Take Photo',
    checkWeather: 'Check Weather',
    marketPrices: 'Market Prices',
    
    // Voice Interface
    tapToSpeak: 'Tap to speak',
    listening: 'Listening...',
    processing: 'Processing...',
    
    // Weather
    temperature: 'Temperature',
    humidity: 'Humidity',
    rainfall: 'Rainfall',
    windSpeed: 'Wind Speed',
    forecast: 'Forecast',
    
    // Advisory
    weatherAdvisory: 'Weather Advisory',
    cropAdvisory: 'Crop Advisory',
    pestAlert: 'Pest Alert',
    irrigationTip: 'Irrigation Tip',
    
    // Diagnostics
    captureImage: 'Capture Image',
    analyzeImage: 'Analyze Image',
    diagnosis: 'Diagnosis',
    treatment: 'Treatment',
    confidence: 'Confidence',
    
    // Profile
    farmDetails: 'Farm Details',
    farmSize: 'Farm Size',
    crops: 'Crops',
    soilType: 'Soil Type',
    location: 'Location',
    language: 'Language',
    
    // Common
    save: 'Save',
    cancel: 'Cancel',
    loading: 'Loading...',
    error: 'Error',
    success: 'Success',
    retry: 'Retry',
  },
  pa: {
    // Navigation
    home: 'ਘਰ',
    advisory: 'ਸਲਾਹ',
    diagnostics: 'ਜਾਂਚ',
    community: 'ਸਮੁਦਾਇ',
    profile: 'ਪ੍ਰੋਫਾਈਲ',
    
    // Home Screen
    welcome: 'ਸਵਾਗਤ',
    todayWeather: 'ਅੱਜ ਦਾ ਮੌਸਮ',
    recentAdvisories: 'ਤਾਜ਼ਾ ਸਲਾਹਾਂ',
    quickActions: 'ਤੁਰੰਤ ਕਾਰਵਾਈਆਂ',
    askQuestion: 'ਸਵਾਲ ਪੁਛੋ',
    takePhoto: 'ਫੋਟੋ ਖਿਚੋ',
    checkWeather: 'ਮੌਸਮ ਦੇਖੋ',
    marketPrices: 'ਮਾਰਕਿਟ ਭਾਅ',
    
    // Voice Interface
    tapToSpeak: 'ਬੋਲਣ ਲਈ ਦਬਾਓ',
    listening: 'ਸੁਣ ਰਿਹਾ ਹੈ...',
    processing: 'ਪ੍ਰਕਿਰਿਆ ਕਰ ਰਿਹਾ ਹੈ...',
    
    // Weather
    temperature: 'ਤਾਪਮਾਨ',
    humidity: 'ਨਮੀ',
    rainfall: 'ਬਰਸਾਤ',
    windSpeed: 'ਹਵਾ ਦੀ ਗਤੀ',
    forecast: 'ਪੂਰਵ-ਅਨੁਮਾਨ',
    
    // Advisory
    weatherAdvisory: 'ਮੌਸਮੀ ਸਲਾਹ',
    cropAdvisory: 'ਫਸਲ ਸਲਾਹ',
    pestAlert: 'ਕੀੜਿਆਂ ਦੀ ਚੇਤਾਵਨੀ',
    irrigationTip: 'ਸਿੰਚਾਈ ਸੁਝਾਅ',
    
    // Diagnostics
    captureImage: 'ਤਸਵੀਰ ਖਿਚੋ',
    analyzeImage: 'ਤਸਵੀਰ ਦਾ ਵਿਸ਼ਲੇਸ਼ਣ',
    diagnosis: 'ਨਿਦਾਨ',
    treatment: 'ਇਲਾਜ',
    confidence: 'ਭਰੋਸਾ',
    
    // Profile
    farmDetails: 'ਖੇਤ ਦੀ ਜਾਣਕਾਰੀ',
    farmSize: 'ਖੇਤ ਦਾ ਆਕਾਰ',
    crops: 'ਫਸਲਾਂ',
    soilType: 'ਮਿੱਟੀ ਦੀ ਕਿਸਮ',
    location: 'ਸਥਾਨ',
    language: 'ਭਾਸ਼ਾ',
    
    // Common
    save: 'ਸੇਵ ਕਰੋ',
    cancel: 'ਰੱਦ ਕਰੋ',
    loading: 'ਲੋਡ ਹੋ ਰਿਹਾ ਹੈ...',
    error: 'ਗਲਤੀ',
    success: 'ਸਫਲ',
    retry: 'ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼',
  }
};

export type Language = keyof typeof translations;