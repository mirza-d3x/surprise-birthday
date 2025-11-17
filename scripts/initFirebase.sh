#!/bin/bash

# Firebase Project Initialization Script
# This script helps you initialize Firebase for the SurpriseBirthday app

echo "🔥 Firebase Project Initialization"
echo "=================================="
echo ""

# Check if Firebase CLI is installed
if ! command -v firebase &> /dev/null; then
    echo "❌ Firebase CLI not found!"
    echo "Installing Firebase CLI..."
    npm install -g firebase-tools
fi

echo "✅ Firebase CLI found"
echo ""

# Check if user is logged in
echo "Checking Firebase login status..."
if firebase login:list 2>/dev/null | grep -q "No authorized accounts"; then
    echo "⚠️  Not logged in to Firebase"
    echo "Opening browser for login..."
    firebase login
else
    echo "✅ Already logged in to Firebase"
fi

echo ""
echo "📋 Next Steps:"
echo "=============="
echo ""
echo "1. Create a Firebase project at: https://console.firebase.google.com/"
echo "   - Click 'Add project'"
echo "   - Name it 'surprise-birthday' (or your choice)"
echo "   - Enable Analytics (optional)"
echo ""
echo "2. After creating the project, run:"
echo "   firebase init"
echo ""
echo "3. When prompted, select:"
echo "   - Firestore: Configure security rules and indexes"
echo "   - Storage: Configure security rules"
echo "   - Hosting: Configure files for Firebase Hosting (optional)"
echo ""
echo "4. Choose your existing project when prompted"
echo ""
echo "5. Use these settings:"
echo "   - Firestore rules file: firestore.rules"
echo "   - Firestore indexes file: firestore.indexes.json"
echo "   - Storage rules file: storage.rules"
echo "   - Public directory: dist"
echo ""
echo "6. After initialization, update .firebaserc with your project ID"
echo ""
echo "7. Copy .env.example to .env and add your Firebase config"
echo ""
echo "📖 For detailed instructions, see: FIREBASE_INIT_GUIDE.md"
echo ""

