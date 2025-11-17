# Security Notes

## Current Vulnerabilities (npm audit)

As of the latest audit, there are **10 moderate severity vulnerabilities** related to the `undici` package, which is a transitive dependency of Firebase SDK.

### What are these vulnerabilities?

1. **Use of Insufficiently Random Values** (GHSA-c76h-2ccp-4975)
   - Moderate severity
   - Affects `undici` 6.0.0 - 6.21.1
   - Related to random value generation in HTTP client

2. **Denial of Service via bad certificate data** (GHSA-cxrh-j4jr-qwg3)
   - Moderate severity
   - Affects `undici` 6.0.0 - 6.21.1
   - Potential DoS via malformed certificate data

### Why these are acceptable for this app:

1. **Moderate severity** - Not critical or high severity
2. **Client-side app** - This is a web-only application running in browsers
3. **Transitive dependency** - The vulnerability is in Firebase's dependencies, not our code
4. **Browser environment** - `undici` is primarily a Node.js HTTP client; browser uses native fetch/XMLHttpRequest
5. **Firebase responsibility** - Firebase team will update their dependencies when fixes are available

### What to do:

1. **Monitor for updates:**
   ```bash
   npm outdated
   ```

2. **Check Firebase releases:**
   - Watch Firebase SDK releases for updates
   - Update Firebase when new versions are available

3. **Regular audits:**
   ```bash
   npm audit
   ```

4. **For production:**
   - These vulnerabilities are acceptable for a client-side birthday greeting app
   - No sensitive data is stored client-side
   - All data is in Firebase (which has its own security)

### If you want to suppress (not recommended):

You can add to `package.json`:
```json
{
  "overrides": {
    "undici": "^6.22.0"
  }
}
```

However, this may cause compatibility issues with Firebase SDK. **Better to wait for Firebase to update.**

### When to be concerned:

- If vulnerabilities become **high** or **critical** severity
- If Firebase releases a security advisory
- If you're handling sensitive financial or medical data (not applicable here)

---

**Last updated:** After npm audit fix (Vite updated to 6.4.1)

