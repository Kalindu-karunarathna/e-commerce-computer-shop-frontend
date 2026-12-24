const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s]+$/;
const OTP_REGEX = /^\d{6}$/;

export function isValidEmail(email) {
  const trimmed = typeof email === "string" ? email.trim() : "";
  if (!trimmed) {
    return "Email is required";
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return "Please enter a valid email address";
  }
  return null;
}

export function validatePassword(password) {
  const value = typeof password === "string" ? password : "";
  if (!value) {
    return "Password is required";
  }
  if (value.length < 8 || value.length > 72) {
    return "Password must be between 8 and 72 characters";
  }
  return null;
}

export function validateName(name, label = "Name") {
  const trimmed = typeof name === "string" ? name.trim() : "";
  if (!trimmed) {
    return `${label} is required`;
  }
  if (trimmed.length < 1 || trimmed.length > 50) {
    return `${label} must be between 1 and 50 characters`;
  }
  return null;
}

export function validatePhone(phone) {
  const trimmed = typeof phone === "string" ? phone.trim() : "";
  if (!trimmed) {
    return "Phone number is required";
  }
  if (trimmed.length < 7 || trimmed.length > 20) {
    return "Phone number must be between 7 and 20 characters";
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return "Phone number may only contain digits, spaces, + and -";
  }
  return null;
}

export function validateAddress(address) {
  const trimmed = typeof address === "string" ? address.trim() : "";
  if (!trimmed) {
    return "Address is required";
  }
  if (trimmed.length < 5 || trimmed.length > 300) {
    return "Address must be between 5 and 300 characters";
  }
  return null;
}

export function validateCity(city) {
  const trimmed = typeof city === "string" ? city.trim() : "";
  if (!trimmed) {
    return "City is required";
  }
  if (trimmed.length < 2 || trimmed.length > 60) {
    return "City must be between 2 and 60 characters";
  }
  return null;
}

export function validateOtp(otp) {
  const trimmed = typeof otp === "string" ? otp.trim() : "";
  if (!trimmed) {
    return "OTP is required";
  }
  if (!OTP_REGEX.test(trimmed)) {
    return "OTP must be exactly 6 digits";
  }
  return null;
}

export function validateMessage(message) {
  const trimmed = typeof message === "string" ? message.trim() : "";
  if (!trimmed) {
    return "Message is required";
  }
  if (trimmed.length < 10 || trimmed.length > 2000) {
    return "Message must be between 10 and 2000 characters";
  }
  return null;
}

export function validateOptionalUrl(url, label = "URL") {
  const trimmed = typeof url === "string" ? url.trim() : "";
  if (!trimmed) {
    return null;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return `${label} must start with http:// or https://`;
    }
    return null;
  } catch {
    return `Please enter a valid ${label.toLowerCase()}`;
  }
}
