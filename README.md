# Ansible Warp (iOS + macOS)

A minimal SwiftUI "Hello, world!" app named **Ansible Warp**, generated with [XcodeGen](https://github.com/yonaskolb/XcodeGen). It is set up so you can produce App Store–ready archives for both platforms.

## Checking the "Ansible Warp" name

Uploading a binary does **not** reserve or check an App Store name. The name is checked when you create the app record in App Store Connect:

1. Go to [App Store Connect](https://appstoreconnect.apple.com) → **My Apps** → **+** → **New App**.
2. Pick the platform, enter `Ansible Warp` as the name, choose the primary language, and enter the bundle ID `com.erichchampion.ansible-warp`. Both iOS and macOS use this same ID, so one App Store Connect record can cover both platforms. Register the ID in your Apple Developer account first.
3. App Store Connect immediately tells you whether the name is available. If it is not, try a variation (for example `Ansible Warp Hello World`).
4. Only after the record exists, upload a build from Xcode Organizer and submit it for review.

Caveat: the name still contains **Ansible**, a Red Hat trademark, and an existing third-party app is named *Ansible Semaphore Client*. Even if the exact string is available in App Store Connect, review may reject the name without authorization. This project prepares the binary; it does not guarantee the name can be used.

## Documentation

- [Product requirements (PRD)](docs/product/ansible-warp-prd.md): users, goals, prioritized requirements and release plan
- [Architectural specification](docs/architecture/ansible-warp-spec.md): VNC, SSH and SFTP client design for iOS and macOS
- [Design handoff](docs/design/README.md): iPhone and Mac screens in light and dark mode, color tokens, type and component rules

## Requirements

- Xcode 16 or newer, for the iOS 18 / macOS 15 SDKs and Swift 6 (this project was generated and built with Xcode 27)
- XcodeGen: `brew install xcodegen`
- Python 3 + Pillow, only if you want to regenerate icons: `python3 -m pip install pillow`
- Apple Developer Program membership for App Store distribution

## Project layout

| Path | Purpose |
| --- | --- |
| `project.yml` | XcodeGen spec with `Ansible Warp iOS` and `Ansible Warp macOS` targets sharing sources |
| `Sources/` | SwiftUI app, `ContentView`, and the shared `Assets.xcassets` (icons for both platforms, and the design's color tokens) |
| `Config/` | Debug/Release xcconfigs and the macOS App Sandbox entitlement |
| `Generated/` | Info.plists written by XcodeGen (regenerated on every `xcodegen generate`) |
| `Scripts/generate_icons.py` | Regenerates the full AppIcon set |
| `Scripts/design/` | Rebuilds the design handoff in `docs/design/` and the color tokens in the asset catalog |
| `docs/` | Product requirements, architecture spec and design handoff |
| `Ansible Warp.xcodeproj` | Generated Xcode project (do not edit by hand) |

## Generate and build

```sh
xcodegen generate --use-cache
open 'Ansible Warp.xcodeproj'
```

Or build from the command line:

```sh
# iOS simulator
xcodebuild -project 'Ansible Warp.xcodeproj' -scheme 'Ansible Warp iOS' \
  -configuration Debug -sdk iphonesimulator \
  -destination 'generic/platform=iOS Simulator' \
  CODE_SIGNING_ALLOWED=NO build

# macOS
xcodebuild -project 'Ansible Warp.xcodeproj' -scheme 'Ansible Warp macOS' \
  -configuration Debug -destination 'platform=macOS' build
```

To regenerate the icons after changing the design in `Scripts/generate_icons.py`:

```sh
python3 Scripts/generate_icons.py
```

## Prepare an App Store build

1. **Signing**: the project uses automatic signing. Uncomment `DEVELOPMENT_TEAM` in `Config/Release.xcconfig`, or select your team in Xcode under *Signing & Capabilities* for both targets. Leave *Code Signing Identity* unset so Xcode can choose a development certificate for builds and a distribution certificate for archives; pinning `Apple Distribution` manually causes a signing conflict with automatic signing.
2. **Bundle ID**: both targets in `project.yml` use `com.erichchampion.ansible-warp`. Make sure that ID is registered in your Apple Developer account before archiving.
3. **Version**: update `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` in `project.yml` for each release, then regenerate.
4. **Archive iOS**: select the `Ansible Warp iOS` scheme and an "Any iOS Device" destination, then *Product → Archive*. In Organizer choose *Distribute App → App Store Connect → Upload*.
5. **Archive macOS**: select the `Ansible Warp macOS` scheme and "My Mac" as destination, archive, and upload the same way. The Release configuration applies `Config/macOS-AppStore.entitlements` (App Sandbox is required for the Mac App Store).
6. **Submit**: in App Store Connect select the uploaded builds and fill in the metadata: description, keywords, category (Utilities), age rating (4+), privacy policy URL, and export compliance. `ITSAppUsesNonExemptEncryption` is already set to `false` in both Info.plists, so the export question is normally skipped.

The app collects no data, so choose **Data Not Collected** in the App Store Connect privacy questionnaire.
