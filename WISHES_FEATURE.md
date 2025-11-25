# Wishes Feature Guide

## ✅ What's Been Added

### 1. **Visitor Wish Form**
- "💝 Leave a Wish" button appears when feature is enabled
- Visitors can leave their name and a wish message (up to 500 characters)
- Completely optional - no login required
- Wishes are auto-approved and displayed immediately

### 2. **Wishes Display (Carousel)**
- Shows approved wishes in a beautiful carousel at the top of the page
- Auto-rotates every 5 seconds
- Shows visitor name and their wish message
- Displays pagination dots (if multiple wishes)
- Only shows when feature is enabled and there are wishes

### 3. **Admin Management**
- **Enable/Disable**: Toggle wishes feature on/off
- **View All Wishes**: See all wishes in admin panel
- **Delete Wishes**: Remove inappropriate or unwanted wishes
- **Real-time Updates**: See new wishes as they come in

## 🎯 How It Works

### For Visitors:
1. When wishes are enabled, they see:
   - "💝 Leave a Wish" button (bottom right)
   - Wishes carousel at the top (if there are wishes)
2. Click "Leave a Wish"
3. Enter name and message (both required)
4. Submit - wish appears immediately in the carousel

### For Admin:
1. Go to `/admin` panel
2. In "Settings" section, check "Enable Wishes"
3. New "Wishes Management" section appears
4. View all wishes with:
   - Visitor name
   - Wish message
   - Timestamp
   - Delete button
5. Delete any wish you don't want displayed

## 📊 Features

### Wishes Display:
- **Location**: Top of the page (fixed position)
- **Style**: Beautiful card with pink theme
- **Auto-rotation**: Changes every 5 seconds
- **Manual navigation**: Click dots to jump to specific wish
- **Counter**: Shows "X of Y wishes"
- **Responsive**: Works on all screen sizes

### Wish Form:
- **Location**: Bottom right (fixed position)
- **Fields**: Name (required, max 50 chars), Message (required, max 500 chars)
- **Character counter**: Shows remaining characters
- **Validation**: Prevents empty submissions
- **Success message**: Shows confirmation after submission

## 🔒 Privacy & Security

- **No login required**: Anyone can leave a wish
- **Auto-approval**: Wishes appear immediately (admin can delete later)
- **Public display**: All approved wishes are visible to everyone
- **Admin control**: Only admin can delete wishes
- **No personal data**: Only name and message are collected

## 📝 Data Structure

### Wishes Collection: `greeting/wishes/messages`
```javascript
{
  name: "Friend Name",
  message: "Happy Birthday! Wishing you all the best!",
  timestamp: Timestamp,
  approved: true
}
```

## 🚀 Setup

### 1. Update Firestore Document
Add `wishesEnabled: false` to `greeting/main` document (already done in seed-data.json)

### 2. Deploy Firestore Rules
The rules already allow:
- Public read of approved wishes
- Public create of wishes
- Admin delete of wishes

Deploy:
```bash
firebase deploy --only firestore:rules
```

Or copy `firestore.rules` to Firebase Console > Firestore > Rules

### 3. Enable in Admin Panel
1. Go to `/admin`
2. Scroll to "Settings"
3. Check "Enable Wishes"
4. Wishes feature is now active!

## 🎨 Customization

The wishes display uses:
- Pink theme (`text-pink-600`) for names
- White/transparent background with backdrop blur
- Responsive design for all screen sizes
- Smooth transitions between wishes

## ⚙️ Admin Controls

In Admin Panel > Wishes Management:
- **View all wishes**: See last 100 wishes
- **Delete wishes**: Click delete button (with confirmation)
- **Real-time updates**: New wishes appear automatically
- **Timestamp display**: See when each wish was submitted

## 📱 User Experience

### When Enabled:
- Visitors see wishes carousel at top (if wishes exist)
- "Leave a Wish" button at bottom right
- Clicking button opens form
- After submission, wish appears in carousel immediately

### When Disabled:
- No wishes carousel
- No "Leave a Wish" button
- Feature is completely hidden

## 🎉 Benefits

1. **Engagement**: Visitors can participate and leave wishes
2. **Social Proof**: Shows that others have visited and wished
3. **Memorable**: Creates a collection of birthday wishes
4. **Admin Control**: You can moderate and delete inappropriate content
5. **Privacy-Friendly**: No personal data collected beyond name and message

---

**Ready to use!** Enable it in the admin panel and visitors can start leaving wishes for Yashika! 💝

