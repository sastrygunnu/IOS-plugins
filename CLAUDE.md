# CLAUDE.md - AI Assistant Guide for IOS-plugins

## Project Overview

This repository contains iOS native plugins, pre-built frameworks, and AppDelegate extensions for a **Kony/Voltmx mobile application** (TMB Bank Thailand). It is not a standalone Xcode project — the contents are integrated into a parent Kony/Voltmx iOS build.

**Language:** Objective-C (no Swift)
**Target Platform:** iOS (minimum iOS 8.1 for some frameworks)

## Repository Structure

```
IOS-plugins/
├── AppDelegateExtension/          # Custom AppDelegate chain (project-owned code)
│   ├── VMAppDelegate.h            # Base delegate interface (extends NSObject)
│   ├── CustomVMAppDelegate.h/m    # WatchKit session support
│   ├── TmbVmAppDelegate.h/m      # TMB-specific delegate (Pendo SDK init)
│   └── KonyAppDelegateClassFactory.h/m  # Factory that selects the active delegate
├── ApplicationNativeCallbacks.m   # Native lifecycle callbacks (Siri authorization)
├── FBSDK/                         # Facebook SDK frameworks (pre-built)
│   ├── FBSDKCoreKit.framework
│   ├── FBSDKShareKit.framework
│   └── FBSDKMessengerShareKit.framework
├── InsertFramework.framework/     # Pendo Mobile SDK v1.51.0 (pre-built)
├── Vkey4.4.1.0/                   # Vkey security framework
│   ├── VGuard.framework           # Device security/threat detection
│   ├── V-Tap.framework            # PKI tokenization & digital signing
│   ├── NSData+Base64.h/m          # Base64 encoding utility
│   ├── NSData+hexString.h/m       # Hex string conversion utility
│   └── iOS/                       # Environment-specific license packs
│       ├── PROD/                  # Production credentials
│       ├── UAT/                   # UAT credentials
│       └── VIT/                   # VIT credentials
├── Default.png                    # Splash screen assets
├── Default@2x.png
└── README.md
```

## Key Architecture

### AppDelegate Inheritance Chain

The project uses a layered AppDelegate pattern via a factory:

```
VMAppDelegate (base, UIApplicationDelegate)
  └── CustomVMAppDelegate (adds WCSession / WatchKit support)
        └── TmbVmAppDelegate (adds Pendo SDK initialization)
```

`KonyAppDelegateClassFactory.appDelegateClass` returns `TmbVmAppDelegate` as the active delegate class. To change the active delegate, modify the return value in `KonyAppDelegateClassFactory.m`.

### Native Callbacks

`ApplicationNativeCallbacks.m` defines C-style lifecycle hooks used by the Kony/Voltmx runtime:
- `konyNC_on_app_start()` — Requests Siri authorization
- `konyNC_on_app_active()` — Currently empty
- `konyNC_on_app_inactive()` — Currently empty
- `konyNC_on_app_foreground()` — Currently empty
- `konyNC_on_app_background()` — Currently empty

## Integrated Frameworks

| Framework | Version | Purpose |
|-----------|---------|---------|
| InsertFramework (Pendo Mobile) | 1.51.0 | In-app analytics and user guidance |
| FBSDKCoreKit | — | Facebook core functionality |
| FBSDKShareKit | — | Facebook sharing |
| FBSDKMessengerShareKit | — | Messenger sharing |
| VGuard | 4.4.1.0 | Device security threat detection |
| V-Tap | 4.4.1.0 | PKI token management and digital signing |

## Build & Integration

### No Standalone Build System

This repository has **no Podfile, Package.swift, or .xcodeproj**. The frameworks and source files are consumed by a parent Kony/Voltmx project during its build process.

### Integration Method

- Pre-built `.framework` bundles are linked directly
- Objective-C source files in `AppDelegateExtension/` are compiled into the host app
- `ApplicationNativeCallbacks.m` is referenced by the Kony/Voltmx native callback mechanism

### Environment Configuration (Vkey)

Vkey license packs are environment-specific. The correct license pack directory (`PROD/`, `UAT/`, or `VIT/`) must be selected based on the target deployment environment.

## Development Conventions

### Code Style
- **Objective-C only** — no Swift files in this repository
- Standard Apple/Objective-C naming conventions (`camelCase` methods, capitalized class names)
- `#import` used throughout (not `#include`)
- `@try/@catch` used for SDK initialization error handling

### File Organization
- One class per file pair (`.h` / `.m`)
- Framework-specific utilities kept inside their framework directories (e.g., `NSData+Base64` inside `Vkey4.4.1.0/`)
- Category files use the `ClassName+CategoryName` naming convention

### Things to Avoid
- Do not modify pre-built `.framework` bundles — they are vendor-supplied binaries
- Do not commit environment-specific secrets or credentials in plaintext (note: `vkeylicensepack.json` files already exist in the repo for different environments)
- Do not change the AppDelegate factory without understanding the full delegate chain

## Testing

There are **no automated tests** in this repository. The code is tested as part of the parent Kony/Voltmx application build and QA process.

## CI/CD

No CI/CD pipelines are configured in this repository. Builds are managed by the parent project's pipeline.

## Sensitive Files

The following files contain credentials or keys and should be handled carefully:
- `Vkey4.4.1.0/iOS/PROD/vkeylicensepack.json` — Production Vkey credentials
- `Vkey4.4.1.0/iOS/UAT/vkeylicensepack.json` — UAT Vkey credentials
- `Vkey4.4.1.0/iOS/VIT/vkeylicensepack.json` — VIT Vkey credentials
- `TmbVmAppDelegate.m` — Contains hardcoded Pendo SDK initialization key

## Common Tasks

### Adding a New Native Callback
Add the function implementation to `ApplicationNativeCallbacks.m` following the existing `konyNC_` naming pattern.

### Changing SDK Initialization
Modify `AppDelegateExtension/TmbVmAppDelegate.m` to adjust Pendo SDK parameters or add new SDK initializations in the `application:didFinishLaunchingWithOptions:` method.

### Adding a New Framework
1. Place the `.framework` bundle in the repository root or an appropriate subdirectory
2. Ensure the parent Kony/Voltmx project references it during build
3. Add any required initialization code to the appropriate AppDelegate in the chain

### Switching Active AppDelegate
Edit `KonyAppDelegateClassFactory.m` and change the class returned by `+appDelegateClass`.
