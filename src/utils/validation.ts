/**
 * Vartenora News — Client-side Form Validation
 * Validates email format, password requirements (length, special characters, numbers),
 * and confirmation before attempting Firebase Authentication calls.
 */

// RFC 5322 compliant regex for practical email format validation
export const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Special character check: matches standard punctuation and symbols
export const SPECIAL_CHAR_REGEX = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?~`]/;

export interface PasswordCriteria {
  hasMinLength: boolean;
  hasSpecialChar: boolean;
  hasNumber: boolean;
  hasLetter: boolean;
}

/**
 * Checks individual password requirements
 */
export function checkPasswordCriteria(password: string): PasswordCriteria {
  return {
    hasMinLength: password.length >= 8,
    hasSpecialChar: SPECIAL_CHAR_REGEX.test(password),
    hasNumber: /\d/.test(password),
    hasLetter: /[a-zA-Z]/.test(password),
  };
}

/**
 * Validates an email address format
 */
export function validateEmail(email: string): { isValid: boolean; error?: string } {
  const trimmed = email.trim();
  if (!trimmed) {
    return { isValid: false, error: 'कृपया अपना ईमेल पता दर्ज करें।' };
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return {
      isValid: false,
      error: 'कृपया एक मान्य ईमेल पता दर्ज करें (उदा. rahul@example.com)।',
    };
  }
  return { isValid: true };
}

/**
 * Validates registration password requirements
 */
export function validateRegistrationPassword(password: string): {
  isValid: boolean;
  error?: string;
  criteria: PasswordCriteria;
} {
  const criteria = checkPasswordCriteria(password);

  if (!password) {
    return { isValid: false, error: 'कृपया पासवर्ड दर्ज करें।', criteria };
  }
  if (!criteria.hasMinLength) {
    return {
      isValid: false,
      error: 'पासवर्ड में कम से कम 8 अक्षर होने चाहिए।',
      criteria,
    };
  }
  if (!criteria.hasLetter) {
    return {
      isValid: false,
      error: 'पासवर्ड में कम से कम एक अक्षर (a-z या A-Z) होना चाहिए।',
      criteria,
    };
  }
  if (!criteria.hasNumber) {
    return {
      isValid: false,
      error: 'पासवर्ड में कम से कम एक अंक (0-9) होना चाहिए।',
      criteria,
    };
  }
  if (!criteria.hasSpecialChar) {
    return {
      isValid: false,
      error: 'पासवर्ड में कम से कम एक विशेष वर्ण (!@#$%^&* आदि) होना चाहिए।',
      criteria,
    };
  }

  return { isValid: true, criteria };
}

export interface RegistrationValidationResult {
  isValid: boolean;
  errors: {
    displayName?: string;
    email?: string;
    password?: string;
    confirmPassword?: string;
  };
  criteria: PasswordCriteria;
  firstError?: string;
}

/**
 * Complete client-side validation for the registration form
 */
export function validateRegistrationForm(data: {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): RegistrationValidationResult {
  const errors: RegistrationValidationResult['errors'] = {};

  // Name validation (optional but if provided must be >= 2 characters)
  const trimmedName = data.displayName.trim();
  if (trimmedName && trimmedName.length < 2) {
    errors.displayName = 'पूरा नाम कम से कम 2 अक्षरों का होना चाहिए।';
  }

  // Email validation
  const emailRes = validateEmail(data.email);
  if (!emailRes.isValid) {
    errors.email = emailRes.error;
  }

  // Password validation
  const passRes = validateRegistrationPassword(data.password);
  if (!passRes.isValid) {
    errors.password = passRes.error;
  }

  // Confirm password validation
  if (!data.confirmPassword) {
    errors.confirmPassword = 'कृपया पासवर्ड की पुष्टि करें।';
  } else if (data.password !== data.confirmPassword) {
    errors.confirmPassword = 'पासवर्ड और पुष्टि पासवर्ड मेल नहीं खाते हैं।';
  }

  const errorKeys = Object.keys(errors) as (keyof typeof errors)[];
  const firstError = errorKeys.length > 0 ? errors[errorKeys[0]] : undefined;

  return {
    isValid: errorKeys.length === 0,
    errors,
    criteria: passRes.criteria,
    firstError,
  };
}

export interface AuthErrorFeedback {
  title?: string;
  message: string;
  field?: 'displayName' | 'email' | 'password' | 'confirmPassword';
  action?: {
    label: string;
    targetMode: 'login' | 'register' | 'forgot-password';
  };
  hints?: string[];
}

/**
 * Parses Firebase Auth exceptions or custom errors into rich, user-friendly, specific error details
 */
export function parseAuthException(error: any): AuthErrorFeedback {
  const code = (error?.code || '').toLowerCase();
  const rawMessage = (error?.message || '').toLowerCase();

  // 1. Email Already In Use
  if (code.includes('email-already-in-use') || rawMessage.includes('email-already-in-use') || rawMessage.includes('already in use')) {
    return {
      title: 'यह ईमेल पहले से पंजीकृत है',
      message: 'इस ईमेल पते से पहले ही एक वारतेनोरा डिजिटल खाता बनाया जा चुका है। यदि यह आपका खाता है, तो कृपया लॉगिन करें।',
      field: 'email',
      action: {
        label: 'सीधे लॉगिन करें (Go to Sign In)',
        targetMode: 'login',
      },
      hints: [
        'यदि आप पासवर्ड भूल गए हैं, तो "पासवर्ड भूल गए?" का उपयोग करें।',
        'या फिर पंजीकरण के लिए कोई भिन्न ईमेल पता दर्ज करें।',
      ],
    };
  }

  // 2. Weak Password
  if (code.includes('weak-password') || rawMessage.includes('weak-password') || rawMessage.includes('weak password')) {
    return {
      title: 'पासवर्ड पर्याप्त मजबूत नहीं है',
      message: 'सुरक्षा मानकों के अनुसार आपका पासवर्ड कमजोर है। कृपया एक मजबूत पासवर्ड चुनें।',
      field: 'password',
      hints: [
        'कम से कम 8 अक्षर होने चाहिए',
        'कम से कम 1 अक्षर (a-z या A-Z) शामिल करें',
        'कम से कम 1 अंक (0-9) शामिल करें',
        'कम से कम 1 विशेष वर्ण (!@#$%^&* आदि) शामिल करें',
      ],
    };
  }

  // 3. Invalid Email
  if (code.includes('invalid-email') || rawMessage.includes('invalid-email') || rawMessage.includes('invalid email')) {
    return {
      title: 'अमान्य ईमेल प्रारूप',
      message: 'आपके द्वारा दर्ज किया गया ईमेल पता अमान्य है। कृपया प्रारूप जांचें (उदा. rahul@example.com)।',
      field: 'email',
    };
  }

  // 4. User Not Found
  if (code.includes('user-not-found') || rawMessage.includes('user-not-found')) {
    return {
      title: 'खाता नहीं मिला',
      message: 'इस ईमेल पते से कोई वारतेनोरा खाता पंजीकृत नहीं है। कृपया ईमेल जांचें या नया खाता बनाएं।',
      field: 'email',
      action: {
        label: 'नया खाता बनाएं (Register)',
        targetMode: 'register',
      },
    };
  }

  // 5. Wrong Password / Invalid Credentials
  if (
    code.includes('wrong-password') ||
    code.includes('invalid-credential') ||
    rawMessage.includes('wrong-password') ||
    rawMessage.includes('invalid-credential')
  ) {
    return {
      title: 'गलत क्रेडेंशियल',
      message: 'दर्ज किया गया पासवर्ड अथवा ईमेल गलत है। कृपया पुनः जांचें।',
      field: 'password',
      action: {
        label: 'पासवर्ड रीसेट करें (Forgot Password?)',
        targetMode: 'forgot-password',
      },
      hints: ['सुनिश्चित करें कि Caps Lock बंद है', 'यदि आप पासवर्ड भूल गए हैं, तो रीसेट लिंक का उपयोग करें'],
    };
  }

  // 6. Too Many Requests (Brute-force protection)
  if (code.includes('too-many-requests') || rawMessage.includes('too-many-requests')) {
    return {
      title: 'अस्थायी रूप से अवरुद्ध (Too Many Attempts)',
      message: 'लगातार कई गलत प्रयासों के कारण यह खाता सुरक्षा कारणों से कुछ समय के लिए अवरुद्ध है। कृपया कुछ समय प्रतीक्षा करें या पासवर्ड रीसेट करें।',
      action: {
        label: 'पासवर्ड रीसेट करें',
        targetMode: 'forgot-password',
      },
      hints: ['लगभग 10-15 मिनट बाद पुनः प्रयास करें।'],
    };
  }

  // 7. User Disabled
  if (code.includes('user-disabled') || rawMessage.includes('user-disabled')) {
    return {
      title: 'खाता निष्क्रिय कर दिया गया है',
      message: 'यह खाता व्यवस्थापक द्वारा सुरक्षा अथवा नीति कारणों से निष्क्रिय कर दिया गया है।',
      hints: ['सहायता के लिए Vartenora Desk से संपर्क करें: support@vartenora.news'],
    };
  }

  // 8. Network Failure
  if (code.includes('network-request-failed') || rawMessage.includes('network-request-failed')) {
    return {
      title: 'नेटवर्क कनेक्शन त्रुटि',
      message: 'सर्वर से संपर्क नहीं हो पा रहा है। कृपया अपना इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।',
    };
  }

  // 9. Operation Not Allowed
  if (code.includes('operation-not-allowed') || rawMessage.includes('operation-not-allowed')) {
    return {
      title: 'प्रमाणीकरण सेवा सेटिंग',
      message: 'Firebase Console में Email/Password प्रदाता अभी सक्षम नहीं है।',
    };
  }

  // 10. Default / Fallback
  return {
    title: 'प्रमाणीकरण त्रुटि',
    message: error?.message || 'प्रमाणीकरण में त्रुटि हुई। कृपया पुनः प्रयास करें।',
  };
}
