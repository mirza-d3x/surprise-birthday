# Custom Domain Setup Guide

## Free Domain Options

### 1. **Freenom** (Free .tk, .ml, .ga, .cf domains)
- Website: https://www.freenom.com
- Free domains: `.tk`, `.ml`, `.ga`, `.cf`, `.gq`
- **Note**: Some registrars may have restrictions, but these are truly free
- **Best for**: Personal projects, testing

### 2. **GitHub Student Pack** (Free .me domain)
- If you're a student: https://education.github.com/pack
- Includes free `.me` domain from Namecheap
- **Best for**: Students

### 3. **No-IP** (Free subdomain)
- Website: https://www.noip.com
- Free subdomains like `yoursite.ddns.net`
- **Best for**: Quick setup, not a real domain

### 4. **Cloudflare** (Free domain + DNS)
- Website: https://www.cloudflare.com
- They offer free domains sometimes, or you can use their free DNS
- **Best for**: Professional setup

### 5. **Namecheap** (Cheap domains ~$1-2/year)
- Website: https://www.namecheap.com
- Very affordable domains (not free, but very cheap)
- **Best for**: Professional projects

### 6. **GoDaddy** (Promotional domains)
- Website: https://www.godaddy.com
- Often has promotional prices for first year
- **Best for**: If you find a good deal

## Recommended: Freenom for Free Domain

1. Go to https://www.freenom.com
2. Search for a domain (e.g., `yashika21.tk` or `yashika21.ml`)
3. Add to cart and checkout (it's free!)
4. Complete the registration
5. You'll get access to DNS management

## Setting Up Custom Domain in Firebase

### Step 1: Deploy Your App First
```bash
npm run build
firebase deploy --only hosting
```

### Step 2: Add Custom Domain in Firebase Console

1. Go to Firebase Console: https://console.firebase.google.com/project/surprise-birthday/hosting
2. Click **"Add custom domain"**
3. Enter your domain (e.g., `www.yashika.tk` or `yashika.tk`)
4. Firebase will provide you with DNS records

### Step 3: Configure DNS Records

You'll need to add these DNS records in your domain registrar:

#### Option A: A Record (Root Domain)
```
Type: A
Name: @
Value: [Firebase provides this IP]
```

#### Option B: CNAME (Subdomain like www)
```
Type: CNAME
Name: www
Value: [Firebase provides this, e.g., surprise-birthday.web.app]
```

### Step 4: Verify Domain

1. Firebase will verify your domain (can take a few minutes to 48 hours)
2. Once verified, SSL certificate is automatically provisioned
3. Your site will be available at your custom domain!

## Example: Setting up `yashika.tk` from Freenom

1. **Get domain from Freenom:**
   - Register `yashika.tk` (free)
   - Go to "My Domains" → "Manage Domain"

2. **Add DNS records in Freenom:**
   - Go to "Management Tools" → "Nameservers"
   - Use Freenom's nameservers (or custom if you prefer)
   - Add A record or CNAME as provided by Firebase

3. **Add domain in Firebase:**
   - Firebase Console → Hosting → Add custom domain
   - Enter `yashika.tk` or `www.yashika.tk`
   - Follow Firebase's instructions

4. **Wait for verification:**
   - DNS propagation: 5 minutes to 48 hours
   - SSL certificate: Automatic after verification

## Quick Setup Commands

```bash
# 1. Build the app
npm run build

# 2. Deploy to Firebase
firebase deploy --only hosting

# 3. Then add custom domain in Firebase Console
# 4. Configure DNS in your domain registrar
```

## Troubleshooting

### Domain not verifying?
- Check DNS records are correct
- Wait 24-48 hours for DNS propagation
- Use `dig` or `nslookup` to check DNS records

### SSL certificate issues?
- Firebase automatically provisions SSL
- Wait for domain verification first
- Check Firebase Console for status

### Want both www and non-www?
- Add both `yashika.tk` and `www.yashika.tk` in Firebase
- Configure redirects in Firebase Console

## Recommended Setup

For best results:
1. Use **Freenom** for free domain (`.tk`, `.ml`, `.ga`)
2. Add domain in **Firebase Console**
3. Configure **DNS records** in Freenom
4. Wait for **verification** (usually 1-2 hours)
5. Enjoy your custom domain! 🎉

