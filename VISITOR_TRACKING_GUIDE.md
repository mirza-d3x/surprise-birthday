# Visitor Tracking & Error Logging Guide

## ✅ What's Been Implemented

### 1. **Anonymous Visitor Tracking**
- Automatically tracks every visitor (no login required)
- IP addresses are **hashed** for privacy (not stored in plain text)
- Tracks: location (country/city), referrer, device info, timezone, language
- Optional name field - visitors can voluntarily leave their name

### 2. **Error Logging**
- Automatically logs all JavaScript errors
- Logs unhandled promise rejections
- Logs Firestore errors
- All errors saved to `greeting/logs` collection

### 3. **Visitor Logs Viewer**
- New section in Admin Panel
- Shows last 100 visitors
- Displays: date/time, name (if provided), location, referrer, device info
- Helps you see if the site was shared

## 📊 What You'll See in Admin Panel

### Visitor Logs Table Shows:
- **Date/Time**: When they visited
- **Name**: If they left one (optional)
- **Location**: Country/City (approximate from IP)
- **Referrer**: Where they came from
  - "Direct visit" = typed URL directly
  - Domain name = came from that website (e.g., WhatsApp, Facebook, etc.)
- **Device**: Screen size (helps identify mobile vs desktop)

## 🔒 Privacy Features

✅ **Privacy-Friendly:**
- IP addresses are hashed (not stored in plain text)
- No cookies or persistent tracking
- No email collection (unless voluntarily provided)
- Name is completely optional
- No personal identification

✅ **What This Means:**
- You can see if someone visited
- You can see approximate location (country/city)
- You can see if they came from a shared link
- You CANNOT identify specific individuals
- You CANNOT see exact IP addresses

## 🎯 How to Use

### For Visitors:
1. They visit the site (tracking happens automatically)
2. Optional: Click "👋 Leave a greeting" button (bottom right)
3. They can leave their name (completely voluntary)
4. That's it! No login, no forms, nothing intrusive

### For You (Admin):
1. Go to `/admin` panel
2. Scroll to "Visitor Logs" section
3. See all visitors with:
   - When they visited
   - Their name (if they left one)
   - Where they're from (country/city)
   - How they found the site (referrer)
   - Device type

## 📍 Understanding Referrers

The referrer tells you how visitors found the site:

- **"Direct visit"**: They typed the URL or used a bookmark
- **"whatsapp.net"**: Shared via WhatsApp
- **"facebook.com"**: Shared via Facebook
- **"twitter.com"**: Shared via Twitter
- **"instagram.com"**: Shared via Instagram
- **"t.me"**: Shared via Telegram
- **Other domains**: Shared via that website

This helps you see if Yashika shared it with friends!

## 🚀 Next Steps

### 1. Update Firestore Rules
Deploy the updated `firestore.rules` to allow visitor logging:

**Option A: Firebase Console**
1. Go to Firestore Database > Rules
2. Copy contents from `firestore.rules`
3. Paste and click "Publish"

**Option B: CLI**
```bash
firebase deploy --only firestore:rules
```

### 2. Test It
```bash
npm run dev
```

Visit the site and check:
- Visitor is automatically tracked
- "Leave a greeting" button appears
- Check admin panel for visitor logs

### 3. Deploy
```bash
npm run build
firebase deploy --only hosting
```

## 📝 Data Structure

### Visitor Logs Collection: `greeting/visitors/logs`
```javascript
{
  timestamp: Timestamp,
  ipHash: "abc123...", // Hashed IP
  location: {
    country: "India",
    city: "Mumbai",
    region: "Maharashtra"
  },
  userAgent: "Mozilla/5.0...",
  referrer: "whatsapp.net",
  screenSize: { width: 1920, height: 1080 },
  timezone: "Asia/Kolkata",
  language: "en-US",
  visitorName: "Friend Name", // Optional
  pageViews: 1
}
```

### Error Logs Collection: `greeting/logs`
```javascript
{
  type: "error",
  message: "Error message",
  stack: "Error stack trace",
  context: "App:loadGreetingData",
  userAgent: "Mozilla/5.0...",
  url: "https://...",
  timestamp: Timestamp
}
```

## ⚠️ Important Notes

1. **IP Geolocation**: Location is approximate (city-level, not exact address)
2. **Rate Limits**: IP geolocation API (ipapi.co) has free tier limits (1000 requests/day)
3. **Privacy**: All data is privacy-friendly and anonymous
4. **No Cookies**: We don't use cookies, so each visit is tracked separately
5. **Admin Only**: Only you (admin) can see visitor logs

## 🎉 That's It!

Now you can:
- See who visited the site
- Know if it was shared (via referrer)
- See where visitors are from
- Track errors for debugging
- Know if Yashika shared it with friends!

---

**Remember**: This is privacy-friendly tracking. You can see general information but cannot identify specific individuals.

