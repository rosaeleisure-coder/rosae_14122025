// Test phone validation logic
function validatePhone(phoneNumber) {
  if (!phoneNumber) return { isValid: true, error: null };

  let phone = String(phoneNumber).trim();

  // Remove +91 prefix
  if (phone.startsWith('+91')) {
    phone = phone.substring(3).trim();
  }
  // Remove leading 0
  if (phone.startsWith('0')) {
    phone = phone.substring(1);
  }
  // Remove spaces and special characters
  phone = phone.replace(/[\s\-\(\)\.]/g, '');

  // Validate the cleaned phone number
  if (!/^\d{10}$/.test(phone)) {
    let errorMessage = 'Phone number must be exactly 10 digits';
    if (phone.length < 10) {
      errorMessage = 'that particular booking has uneven phonennumber pls chek that';
    } else if (phone.length > 10) {
      errorMessage = `Phone number is too long (${phone.length} digits). Must be exactly 10 digits.`;
    } else {
      errorMessage = 'Phone number contains invalid characters. Only digits are allowed.';
    }
    return { isValid: false, error: errorMessage };
  }

  return { isValid: true, error: null };
}

// Test cases
console.log('Testing phone validation:');
console.log('12345:', validatePhone('12345'));
console.log('9876543210:', validatePhone('9876543210'));
console.log('123456789012:', validatePhone('123456789012'));
console.log('+919876543210:', validatePhone('+919876543210'));
console.log('09876543210:', validatePhone('09876543210'));