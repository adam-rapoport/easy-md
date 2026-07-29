# Releasing Easy MD

This is the plain-English guide to shipping a new version. The short version:
you push a tag, GitHub builds everything, and nothing goes public until you
click **Publish**.

## How a release works

1. Bump the version in `src-tauri/tauri.conf.json` (for example `0.2.0` → `0.3.0`) and commit.
2. Tag that commit and push the tag:

   ```sh
   git tag v0.3.0
   git push origin v0.3.0
   ```

3. GitHub Actions kicks off automatically. It builds Easy MD twice — once on
   an Apple Silicon Mac, once on an Intel Mac — signs and notarizes the apps
   (if the Apple secrets below are set), packages each into a `.dmg`, and
   creates a **draft** GitHub Release with everything attached.
4. Open the repo's **Releases** page, look over the draft, edit the notes if
   you like, and click **Publish**. That's the only moment anything goes live.

The release also includes a small file called `latest.json`. Installed copies
of Easy MD check that file on launch — when it says a newer version exists,
users see a banner offering to restart and update. Publishing the release is
what turns that banner on for everyone.

Which `.dmg` is which: `_x64` is for Intel Macs, `_aarch64` is for Apple
Silicon (M1 and later). There are also two stable-named copies
(`EasyMD_macOS_Intel.dmg` and `EasyMD_macOS_AppleSilicon.dmg`) so any
download link you share never has to change between versions.

## Dry run (test without releasing anything)

On GitHub: **Actions → Release (both Mac builds) → Run workflow**. This builds
both Macs and uploads the results as workflow artifacts you can download and
try — but it creates no release and nothing public. Do this before your first
real tag.

## Works today, even unsigned

The pipeline runs end-to-end with **zero** secrets configured — it just
produces unsigned apps (people who download them have to right-click → Open
the first time). Each secret you add below turns on another layer: updater
signing, then Apple code signing, then notarization. Add them whenever you're
ready; nothing else changes.

## Building on your own Mac

A local `npx tauri build` finishes the app and the `.dmg`, then ends with
`A public key has been found, but no private key` — that's just the updater
signature step, which only matters for real releases (GitHub handles it
there). Your built app in `src-tauri/target/release/bundle/` is fine. To make
the message go away entirely, put this line in `~/.zshrc` (the CLI wants the
key's contents, not its path — the `_PATH` variant doesn't work):

```sh
export TAURI_SIGNING_PRIVATE_KEY="$(cat "$HOME/.tauri/easymd.key")"
```

## One-time Apple setup

You need an Apple Developer account ($99/year — you already have one). The
whole setup is about 30 minutes and you only do it once.

### 1. Create the signing certificate

1. On your Mac, open **Keychain Access** (in Applications → Utilities).
2. Menu bar: **Keychain Access → Certificate Assistant → Request a
   Certificate From a Certificate Authority…**
3. Enter your Apple ID email, leave "CA Email" empty, choose **Saved to
   disk**, and save the `.certSigningRequest` file somewhere handy.
4. Go to [developer.apple.com](https://developer.apple.com) → **Account →
   Certificates** → the **+** button.
5. Pick **Developer ID Application** (this is the type for apps distributed
   outside the Mac App Store), upload the request file from step 3, and
   download the resulting certificate.
6. Double-click the downloaded certificate so it lands in Keychain Access.

### 2. Export the certificate as a .p12

1. In Keychain Access, find the certificate — it's named like
   `Developer ID Application: Your Name (TEAMID)`.
2. Right-click it → **Export…** → file format **Personal Information
   Exchange (.p12)**.
3. It asks you to invent a password for the file. Pick one and note it —
   that's `APPLE_CERTIFICATE_PASSWORD` below.

That full certificate name (`Developer ID Application: Your Name (TEAMID)`)
is also your `APPLE_SIGNING_IDENTITY` — copy it exactly.

### 3. Create an app-specific password

Notarization (Apple's malware scan that makes downloads open without
warnings) needs a password made just for this purpose — never your real
Apple ID password.

1. Go to [account.apple.com](https://account.apple.com) and sign in.
2. **Sign-In and Security → App-Specific Passwords → Generate**.
3. Name it something like "easy-md-notarize" and copy the password it shows
   you (format: `xxxx-xxxx-xxxx-xxxx`). That's `APPLE_PASSWORD` below.

### 4. Find your Team ID

[developer.apple.com](https://developer.apple.com) → **Account →
Membership details** → **Team ID**. It's a 10-character code like
`AB12CD34EF`. (It's also in parentheses at the end of your certificate name.)

### 5. Set the GitHub secrets

Run these in Terminal from anywhere (the `--repo` flag means you don't need
to be in the project folder). Replace the placeholder values with yours:

```sh
# The certificate file, encoded as text:
base64 -i YourExported.p12 | gh secret set APPLE_CERTIFICATE --repo adam-rapoport/easy-md

# The password you invented when exporting the .p12:
gh secret set APPLE_CERTIFICATE_PASSWORD --repo adam-rapoport/easy-md --body "the-p12-password"

# The certificate's full name, exactly as shown in Keychain Access:
gh secret set APPLE_SIGNING_IDENTITY --repo adam-rapoport/easy-md --body "Developer ID Application: Your Name (TEAMID)"

# Your Apple ID email:
gh secret set APPLE_ID --repo adam-rapoport/easy-md --body "you@example.com"

# The app-specific password from step 3:
gh secret set APPLE_PASSWORD --repo adam-rapoport/easy-md --body "xxxx-xxxx-xxxx-xxxx"

# Your Team ID from step 4:
gh secret set APPLE_TEAM_ID --repo adam-rapoport/easy-md --body "AB12CD34EF"
```

And one non-Apple secret — the updater signing key, which proves to installed
apps that an update really came from you. The key already exists on your
machine at `~/.tauri/easymd.key`:

```sh
gh secret set TAURI_SIGNING_PRIVATE_KEY --repo adam-rapoport/easy-md < ~/.tauri/easymd.key
```

If you gave that key a password when it was generated, also set it as
`TAURI_SIGNING_PRIVATE_KEY_PASSWORD` the same way; if not, skip it — the
workflow handles that.

**Keep the key file and the .p12 safe and out of the repo.** Losing the
updater key means shipped apps can't verify future updates; anyone who has it
can impersonate your updates.

## Troubleshooting

- **The workflow ran but there's no release** — dry runs (`Run workflow`)
  never create releases; only pushed `v*` tags do. Check the Releases page
  for a *draft*, too: drafts are easy to miss.
- **The release has no `latest.json`** — the run had no
  `TAURI_SIGNING_PRIVATE_KEY` secret, so updater files couldn't be signed.
  The release still works for fresh downloads; it just won't auto-update
  older installs.
- **Notarization step failed** — it retries on its own for up to 45 minutes.
  If it truly fails, the log usually says why (most often a typo'd secret).
  Re-run the failed job from the Actions page after fixing.
