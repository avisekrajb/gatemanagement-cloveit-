const translations = {
  en: {
    // Navigation
    dashboard: "Dashboard",
    registerVisitor: "Register Visitor",
    checkInOut: "Check In/Out",
    departments: "Departments",
    reports: "Reports",
    
    // Visitor Registration
    visitorName: "Visitor Name",
    visitorAddress: "Address",
    phoneNumber: "Phone Number",
    citizenshipNo: "Citizenship No.",
    purposeOfVisit: "Purpose of Visit",
    
    // Status
    inProgress: "In Progress",
    completed: "Completed",
    overdue: "Overdue",
    
    // Buttons
    submit: "Submit",
    cancel: "Cancel",
    save: "Save",
    print: "Print"
  },
  
  ne: {
    // Navigation
    dashboard: "ड्यासबोर्ड",
    registerVisitor: "भेटघाट दर्ता गर्नुहोस्",
    checkInOut: "चेक-इन/चेक-आउट",
    departments: "विभागहरू",
    reports: "रिपोर्टहरू",
    
    // Visitor Registration
    visitorName: "भेटघाटको नाम",
    visitorAddress: "ठेगाना",
    phoneNumber: "फोन नम्बर",
    citizenshipNo: "नागरिकता नम्बर",
    purposeOfVisit: "भेटको उद्देश्य",
    
    // Status
    inProgress: "प्रगतिमा",
    completed: "पूरा भयो",
    overdue: "ढिला भयो",
    
    // Buttons
    submit: "पेश गर्नुहोस्",
    cancel: "रद्द गर्नुहोस्",
    save: "सुरक्षित गर्नुहोस्",
    print: "प्रिन्ट गर्नुहोस्"
  }
};

let currentLang = 'en';

export const setLanguage = (lang) => {
  if (translations[lang]) {
    currentLang = lang;
    localStorage.setItem('language', lang);
  }
};

export const getLanguage = () => {
  return currentLang;
};

export const t = (key) => {
  return translations[currentLang][key] || key;
};

// Initialize language from localStorage
const savedLang = localStorage.getItem('language');
if (savedLang && translations[savedLang]) {
  currentLang = savedLang;
}