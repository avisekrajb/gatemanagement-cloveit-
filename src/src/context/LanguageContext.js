import React, { createContext, useState, useContext } from 'react';

// Translations
const translations = {
  en: {
    // Navigation
    dashboard: "Dashboard",
    registerVisitor: "Register Visitor",
    checkInOut: "Check In/Out",
    departments: "Departments",
    reports: "Reports",
    allVisitors: "All Visitors",
    gateDashboard: "Gate Dashboard",
    emergencyOverride: "Emergency Override",
    departmentDashboard: "Department Dashboard",
    departmentVisitors: "Department Visitors",
    approvals: "Approvals",
    adminPanel: "Admin Panel",
    userManagement: "User Management",
    gateManagement: "Gate Management",
    logout: "Logout",
    
    // Visitor Registration
    visitorName: "Visitor Name",
    visitorAddress: "Address",
    phoneNumber: "Phone Number",
    citizenshipNo: "Citizenship No.",
    purposeOfVisit: "Purpose of Visit",
    visitorType: "Visitor Type",
    expectedDuration: "Expected Duration",
    idProof: "ID Proof",
    
    // Status
    inProgress: "In Progress",
    completed: "Completed",
    overdue: "Overdue",
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    checkedIn: "Checked In",
    checkedOut: "Checked Out",
    
    // Buttons
    submit: "Submit",
    cancel: "Cancel",
    save: "Save",
    print: "Print",
    search: "Search",
    filter: "Filter",
    export: "Export",
    import: "Import",
    edit: "Edit",
    delete: "Delete",
    view: "View",
    approve: "Approve",
    reject: "Reject",
    checkIn: "Check In",
    checkOut: "Check Out",
    
    // Common
    id: "ID",
    name: "Name",
    email: "Email",
    phone: "Phone",
    status: "Status",
    actions: "Actions",
    date: "Date",
    time: "Time",
    description: "Description",
    remarks: "Remarks",
    createdBy: "Created By",
    createdAt: "Created At",
    updatedAt: "Updated At",
    fromDate: "From Date",
    toDate: "To Date",
    
    // Table Headers
    visitorId: "Visitor ID",
    visitorName: "Visitor Name",
    departmentName: "Department Name",
    officerName: "Officer Name",
    checkInTime: "Check-in Time",
    checkOutTime: "Check-out Time",
    totalVisitors: "Total Visitors",
    todayVisitors: "Today's Visitors",
    activeVisitors: "Active Visitors",
    
    // Messages
    noDataFound: "No data found",
    loading: "Loading...",
    pleaseWait: "Please wait...",
    confirmDelete: "Are you sure you want to delete?",
    success: "Success!",
    error: "Error!",
    warning: "Warning!",
    info: "Information",
    
    // Login
    login: "Login",
    username: "Username",
    password: "Password",
    rememberMe: "Remember me",
    forgotPassword: "Forgot password?",
    signIn: "Sign In",
    
    // Dashboard Cards
    totalVisitorsToday: "Total Visitors Today",
    pendingApprovals: "Pending Approvals",
    activeInCampus: "Active in Campus",
    visitorsThisMonth: "Visitors This Month",
    
    // Form Labels
    requiredField: "This field is required",
    invalidEmail: "Invalid email address",
    invalidPhone: "Invalid phone number",
    
    // Months
    january: "January",
    february: "February",
    march: "March",
    april: "April",
    may: "May",
    june: "June",
    july: "July",
    august: "August",
    september: "September",
    october: "October",
    november: "November",
    december: "December",
    
    // Days
    monday: "Monday",
    tuesday: "Tuesday",
    wednesday: "Wednesday",
    thursday: "Thursday",
    friday: "Friday",
    saturday: "Saturday",
    sunday: "Sunday",
    
    // Time
    morning: "Morning",
    afternoon: "Afternoon",
    evening: "Evening",
    night: "Night"
  },
  
  ne: {
    // Navigation
    dashboard: "ड्यासबोर्ड",
    registerVisitor: "भेटघाट दर्ता गर्नुहोस्",
    checkInOut: "चेक-इन/चेक-आउट",
    departments: "विभागहरू",
    reports: "रिपोर्टहरू",
    allVisitors: "सबै भेटघाटहरू",
    gateDashboard: "गेट ड्यासबोर्ड",
    emergencyOverride: "आपतकालीन ओभरराइड",
    departmentDashboard: "विभाग ड्यासबोर्ड",
    departmentVisitors: "विभागका भेटघाटहरू",
    approvals: "स्वीकृति",
    adminPanel: "प्रशासन प्यानल",
    userManagement: "प्रयोगकर्ता प्रबन्धन",
    gateManagement: "गेट प्रबन्धन",
    logout: "लगआउट",
    
    // Visitor Registration
    visitorName: "भेटघाटको नाम",
    visitorAddress: "ठेगाना",
    phoneNumber: "फोन नम्बर",
    citizenshipNo: "नागरिकता नम्बर",
    purposeOfVisit: "भेटको उद्देश्य",
    visitorType: "भेटघाटको प्रकार",
    expectedDuration: "अपेक्षित अवधि",
    idProof: "पहिचान प्रमाण",
    
    // Status
    inProgress: "प्रगतिमा",
    completed: "पूरा भयो",
    overdue: "ढिला भयो",
    pending: "पेन्डिङ",
    approved: "स्वीकृत",
    rejected: "अस्वीकृत",
    checkedIn: "चेक इन गरियो",
    checkedOut: "चेक आउट गरियो",
    
    // Buttons
    submit: "पेश गर्नुहोस्",
    cancel: "रद्द गर्नुहोस्",
    save: "सुरक्षित गर्नुहोस्",
    print: "प्रिन्ट गर्नुहोस्",
    search: "खोजी गर्नुहोस्",
    filter: "फिल्टर गर्नुहोस्",
    export: "निर्यात गर्नुहोस्",
    import: "आयात गर्नुहोस्",
    edit: "सम्पादन गर्नुहोस्",
    delete: "मेटाउनुहोस्",
    view: "हेर्नुहोस्",
    approve: "स्वीकृत गर्नुहोस्",
    reject: "अस्वीकृत गर्नुहोस्",
    checkIn: "चेक इन गर्नुहोस्",
    checkOut: "चेक आउट गर्नुहोस्",
    
    // Common
    id: "आईडी",
    name: "नाम",
    email: "ईमेल",
    phone: "फोन",
    status: "स्थिति",
    actions: "कार्यहरू",
    date: "मिति",
    time: "समय",
    description: "विवरण",
    remarks: "टिप्पणी",
    createdBy: "सिर्जनाकर्ता",
    createdAt: "सिर्जना मिति",
    updatedAt: "अद्यावधिक मिति",
    fromDate: "शुरू मिति",
    toDate: "समाप्ति मिति",
    
    // Table Headers
    visitorId: "भेटघाट आईडी",
    visitorName: "भेटघाटको नाम",
    departmentName: "विभागको नाम",
    officerName: "अधिकृतको नाम",
    checkInTime: "चेक-इन समय",
    checkOutTime: "चेक-आउट समय",
    totalVisitors: "कुल भेटघाट",
    todayVisitors: "आजका भेटघाट",
    activeVisitors: "सक्रिय भेटघाट",
    
    // Messages
    noDataFound: "कुनै डाटा भेटिएन",
    loading: "लोड हुँदैछ...",
    pleaseWait: "कृपया प्रतिक्षा गर्नुहोस्...",
    confirmDelete: "तपाईं मेटाउन निश्चित हुनुहुन्छ?",
    success: "सफलता!",
    error: "त्रुटि!",
    warning: "चेतावनी!",
    info: "सूचना",
    
    // Login
    login: "लगइन",
    username: "प्रयोगकर्ता नाम",
    password: "पासवर्ड",
    rememberMe: "मलाई सम्झनुहोस्",
    forgotPassword: "पासवर्ड बिर्सनुभयो?",
    signIn: "साइन इन",
    
    // Dashboard Cards
    totalVisitorsToday: "आजका कुल भेटघाट",
    pendingApprovals: "पेन्डिङ स्वीकृति",
    activeInCampus: "क्याम्पसमा सक्रिय",
    visitorsThisMonth: "यस महिनाका भेटघाट",
    
    // Form Labels
    requiredField: "यो क्षेत्र आवश्यक छ",
    invalidEmail: "अमान्य ईमेल ठेगाना",
    invalidPhone: "अमान्य फोन नम्बर",
    
    // Months
    january: "जनवरी",
    february: "फेब्रुअरी",
    march: "मार्च",
    april: "अप्रिल",
    may: "मे",
    june: "जुन",
    july: "जुलाई",
    august: "अगस्ट",
    september: "सेप्टेम्बर",
    october: "अक्टोबर",
    november: "नोभेम्बर",
    december: "डिसेम्बर",
    
    // Days
    monday: "सोमबार",
    tuesday: "मंगलबार",
    wednesday: "बुधबार",
    thursday: "बिहिबार",
    friday: "शुक्रबार",
    saturday: "शनिबार",
    sunday: "आइतबार",
    
    // Time
    morning: "बिहान",
    afternoon: "दिउँसो",
    evening: "साँझ",
    night: "रात"
  }
};

const LanguageContext = createContext();

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return context;
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(() => {
    const savedLang = localStorage.getItem('language');
    if (savedLang && translations[savedLang]) {
      return savedLang;
    }
    return 'en';
  });

  const changeLanguage = (lang) => {
    if (translations[lang]) {
      setLanguage(lang);
      localStorage.setItem('language', lang);
    }
  };

  const t = (key) => {
    return translations[language]?.[key] || key;
  };

  const value = {
    language,
    setLanguage: changeLanguage,
    t
  };

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};