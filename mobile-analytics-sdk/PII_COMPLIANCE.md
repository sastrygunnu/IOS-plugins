# PII Protection & Compliance Guide 🔒

## What is PII?

**PII (Personally Identifiable Information)** is any data that can identify a specific individual:

### ✅ PII Examples
- ✉️ Email addresses
- 📱 Phone numbers
- 👤 Full names
- 🏠 Physical addresses
- 🆔 Social Security Numbers
- 💳 Credit card numbers
- 🌐 IP addresses
- 📱 Device IDs (UDID, IMEI)
- 🎂 Date of birth
- 🪪 Passport/License numbers

---

## 🛡️ Default Behavior: NO PII Collection

**By default, this SDK does NOT collect any PII!**

```typescript
// Default configuration - NO PII collected
analytics.initialize({
  apiKey: 'your-key',
  // collectPII: false (default)
  // collectEmail: false (default)
  // collectPhone: false (default)
  // All PII disabled by default!
});
```

### What Happens to PII?

If PII is accidentally sent, the SDK **automatically**:
- ✅ **Masks emails**: `john.doe@email.com` → `j******e@email.com`
- ✅ **Masks phones**: `555-123-4567` → `*******4567`
- ✅ **Masks names**: `John Doe` → `J*** D**`
- ✅ **Removes addresses**: `123 Main St` → `[REDACTED]`
- ✅ **Masks IPs**: `192.168.1.1` → `192.168.xxx.xxx`
- ✅ **Uses anonymous IDs**: Real device ID → `anon_xyz123`

---

## 🎯 What We DO Collect (Non-PII)

### Safe Data (Collected by Default)
- ✅ **Screen names**: "HomeScreen", "ProductDetails"
- ✅ **Event names**: "button_tap", "add_to_cart"
- ✅ **Device type**: "iPhone 14", "Samsung Galaxy"
- ✅ **OS version**: "iOS 17.0", "Android 13"
- ✅ **App version**: "1.2.3"
- ✅ **Location** (city/state only, if permission granted): "San Francisco, CA"
- ✅ **Performance metrics**: Load times, crash counts
- ✅ **Anonymous user IDs**: Hashed identifiers

### ❌ What We DON'T Collect
- ❌ Emails, phone numbers, names
- ❌ Physical addresses, ZIP codes
- ❌ Credit card or payment info
- ❌ Social security numbers
- ❌ Exact GPS coordinates (only city/state)
- ❌ IP addresses
- ❌ Real device IDs

---

## 🔧 Enabling PII Collection (When Required)

### Option 1: Enable All PII

```typescript
analytics.initialize({
  apiKey: 'your-key',
  collectPII: true  // ⚠️ Enables ALL PII collection
});
```

⚠️ **Warning**: Only enable if:
- You have **explicit user consent**
- Your privacy policy covers it
- You're GDPR/CCPA compliant
- You have legal reason to collect it

### Option 2: Enable Specific PII Types

```typescript
analytics.initialize({
  apiKey: 'your-key',
  collectEmail: true,    // Only collect emails
  collectPhone: false,   // Don't collect phones
  collectName: false     // Don't collect names
});
```

### Option 3: Custom PII Fields

```typescript
analytics.initialize({
  apiKey: 'your-key',
  customPIIFields: ['employee_id', 'badge_number']  // Custom fields to mask
});
```

---

## 📊 Examples

### Example 1: E-commerce App (Default - No PII)

```typescript
// Initialize without PII
analytics.initialize({
  apiKey: 'your-key'
  // No PII config needed - safe by default!
});

// Track purchase
analytics.trackEvent('purchase', {
  product_id: '123',           // ✅ OK - Not PII
  amount: 99.99,               // ✅ OK - Not PII
  category: 'electronics'      // ✅ OK - Not PII
  // email automatically masked if accidentally included
});
```

### Example 2: User Accidentally Sends Email

```typescript
// User data with email (accidentally)
analytics.trackEvent('form_submit', {
  user_email: 'john@example.com',  // ⚠️ PII!
  age: 25
});

// What gets sent:
// {
//   user_email: 'j***@example.com',  // ← Automatically masked!
//   age: 25
// }
```

### Example 3: Healthcare App (Need to Collect Email - With Consent)

```typescript
// After getting explicit user consent
analytics.initialize({
  apiKey: 'your-key',
  collectEmail: true,  // ⚠️ Only after consent!
  collectPII: false    // Other PII still protected
});

// Now emails are collected
analytics.trackEvent('appointment_booked', {
  patient_email: 'patient@example.com',  // ✅ Collected (with consent)
  appointment_id: '12345'
});
```

---

## 🔍 Automatic PII Detection

The SDK automatically detects and masks PII patterns:

### Email Detection
```typescript
// Input
properties: {
  message: "Contact us at support@company.com"
}

// Output (without collectEmail: true)
properties: {
  message: "Contact us at s******t@company.com"
}
```

### Phone Detection
```typescript
// Input
properties: {
  text: "Call me at 555-123-4567"
}

// Output
properties: {
  text: "Call me at *******4567"
}
```

### Credit Card Detection
```typescript
// Input
properties: {
  note: "Card: 1234-5678-9012-3456"
}

// Output
properties: {
  note: "Card: **** **** **** ****"
}
```

---

## 📜 Legal Compliance

### GDPR Requirements

✅ **Article 5** - Data Minimization
- SDK collects minimum data by default
- PII disabled unless explicitly enabled

✅ **Article 6** - Lawful Basis
- Only collect PII with consent
- Document consent before enabling PII

✅ **Article 25** - Privacy by Design
- PII protection built-in by default
- Automatic masking and filtering

### CCPA Requirements

✅ **Right to Know**
- Users can see what data is collected
- Clear documentation of collected data

✅ **Right to Delete**
- SDK provides `clearUserData()` method
- Backend should support deletion requests

✅ **Right to Opt-Out**
- Users can disable tracking: `setTrackingEnabled(false)`
- Location opt-out: don't call `enableLocationTracking()`

---

## 🚨 Common Mistakes to Avoid

### ❌ DON'T: Include PII in event names
```typescript
// Bad
analytics.trackEvent('user_john.doe@email.com_purchased');

// Good
analytics.trackEvent('purchase', {
  user_id: 'user_123'  // Use anonymous ID
});
```

### ❌ DON'T: Put PII in custom properties without config
```typescript
// Bad (without collectEmail: true)
analytics.trackEvent('signup', {
  email: 'user@email.com'  // Will be masked!
});

// Good (use anonymous ID)
analytics.trackEvent('signup', {
  user_id: 'anon_abc123'
});
```

### ❌ DON'T: Enable PII without user consent
```typescript
// Bad
analytics.initialize({
  collectPII: true  // ⚠️ Without consent!
});

// Good
if (userConsentedToPII) {
  analytics.initialize({
    collectEmail: true  // ✅ With consent
  });
}
```

---

## ✅ Validation & Testing

### Test PII Filtering

```typescript
import { PIIFilter } from '@mobile-analytics/sdk';

const filter = new PIIFilter({
  collectPII: false
});

// Test email masking
const data = {
  email: 'test@example.com',
  message: 'Contact support@company.com'
};

const filtered = filter.filterEventProperties(data);
console.log(filtered);
// {
//   email: 't***@example.com',
//   message: 'Contact s******t@company.com'
// }
```

### Validate Events

```typescript
const validation = filter.validateEvent({
  eventName: 'signup',
  properties: {
    email: 'user@test.com'  // PII!
  }
});

if (!validation.valid) {
  console.error('PII violations:', validation.violations);
  // ['Property "email" is PII but PII collection is disabled']
}
```

---

## 📋 Checklist Before Production

Before deploying with this SDK:

- [ ] Review what data you're collecting
- [ ] Ensure PII collection is disabled (unless needed)
- [ ] If collecting PII, get explicit user consent
- [ ] Update your privacy policy
- [ ] Test PII filtering in development
- [ ] Document what data is collected
- [ ] Set up data deletion process
- [ ] Train team on PII handling
- [ ] Regular privacy audits

---

## 🛠️ SDK Methods for Privacy

```typescript
// Disable all tracking
analytics.setTrackingEnabled(false);

// Clear all stored data
analytics.clearUserData();

// Use anonymous user ID
analytics.setUserId(undefined);  // Uses anonymous ID

// Check if data contains PII
const hasPII = piiFilter.containsPII(someString);

// Get safe user ID (hashed)
const safeId = piiFilter.getSafeUserId(realUserId);
```

---

## 📖 Summary

### Default Behavior
✅ **NO PII collected** out of the box
✅ **Automatic masking** of accidental PII
✅ **Anonymous IDs** by default
✅ **Privacy-first** design

### When You Need PII
⚠️ Get **explicit user consent**
⚠️ Update **privacy policy**
⚠️ Enable **specific PII types only**
⚠️ Implement **deletion** capability

### Legal Compliance
✅ **GDPR compliant** by default
✅ **CCPA compliant** by default
✅ **Privacy by design** built-in
✅ **Data minimization** enforced

---

**Bottom line**: This SDK is safe by default. You can't accidentally collect PII!
