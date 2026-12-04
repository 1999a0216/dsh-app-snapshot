import AppKit
import ApplicationServices
import Foundation
import ScreenCaptureKit
import Darwin

// JSON-lines stdout is reserved for the parent process. Images never touch disk.
private struct NativeSettings {
    var shortcut = "double-command"
    var sound = true
    var captureMode = "front"
    var reduceMotion = false
    // Legacy protocol fields are accepted but can never enable text capture.
    private(set) var includeText = false
    private(set) var ocr = false

    mutating func update(_ value: Any?) throws {
        guard let value else { return }
        guard let object = value as? [String: Any] else {
            throw NativeError("INVALID_SETTINGS", "settings must be a JSON object.")
        }
        if let shortcut = object["shortcut"] {
            guard let name = shortcut as? String,
                  ["double-command", "cmd-shift-s", "off"].contains(name) else {
                throw NativeError("INVALID_SETTINGS", "Unknown shortcut; use double-command, cmd-shift-s, or off.")
            }
            self.shortcut = name
        }
        if let captureMode = object["captureMode"] {
            guard let name = captureMode as? String,
                  ["front", "picker", "hover"].contains(name) else {
                throw NativeError("INVALID_SETTINGS", "Unknown captureMode; use front, picker, or hover.")
            }
            self.captureMode = name
        }
        for key in ["sound", "reduceMotion", "includeText", "ocr"] {
            guard let value = object[key] else { continue }
            guard let number = value as? NSNumber, CFGetTypeID(number) == CFBooleanGetTypeID() else {
                throw NativeError("INVALID_SETTINGS", "\(key) must be a boolean.")
            }
            switch key {
            case "sound": sound = number.boolValue
            case "reduceMotion": reduceMotion = number.boolValue
            case "includeText": includeText = false
            default: ocr = false
            }
        }
    }
}

private struct NativeError: Error {
    let code: String
    let message: String
    init(_ code: String, _ message: String) { self.code = code; self.message = message }
    var json: [String: Any] { ["code": code, "message": message] }
}

// This transient overlay can never take keyboard or main-window focus.
@MainActor
private final class ShutterPanel: NSPanel {
    override var canBecomeKey: Bool { false }
    override var canBecomeMain: Bool { false }
}

@MainActor
private final class NativeDaemon: NSObject {
    private var settings = NativeSettings()
    private var globalMonitor: Any?
    private var localMonitor: Any?
    private var signals: [DispatchSourceSignal] = []
    private var capturing = false
    private var stopping = false
    private var leftCommand = false
    private var rightCommand = false
    private var doubleCommandLatched = false
    private var shutterPanel: ShutterPanel?
    private var shutterTimer: Timer?
    private var shutterSound: NSSound?

    func start() {
        installMonitors()
        for signalNumber in [SIGTERM, SIGINT, SIGHUP] {
            Darwin.signal(signalNumber, SIG_IGN)
            let source = DispatchSource.makeSignalSource(signal: signalNumber, queue: .main)
            source.setEventHandler { [weak self] in self?.stop() }
            source.resume()
            signals.append(source)
        }
        emit(["event": "ready", "value": status()])
        DispatchQueue.global(qos: .userInitiated).async { [weak self] in
            while let line = readLine(strippingNewline: true) {
                DispatchQueue.main.async { self?.handle(line) }
            }
            DispatchQueue.main.async { self?.stop() }
        }
    }

    private func status() -> [String: Any] {
        ["platform": "darwin", "screenPermission": CGPreflightScreenCaptureAccess(),
         "accessibilityPermission": AXIsProcessTrusted(), "shortcut": settings.shortcut,
         "captureMode": settings.captureMode, "reduceMotion": settings.reduceMotion, "ready": true]
    }

    private func emit(_ object: [String: Any]) {
        guard JSONSerialization.isValidJSONObject(object),
              var data = try? JSONSerialization.data(withJSONObject: object, options: [.sortedKeys]) else { return }
        data.append(0x0a)
        do { try FileHandle.standardOutput.write(contentsOf: data) }
        catch { stop() }
    }

    private func respond(_ id: Any, value: Any) { emit(["id": id, "ok": true, "value": value]) }
    private func fail(_ id: Any, _ error: NativeError) { emit(["id": id, "ok": false, "error": error.json]) }

    private func handle(_ line: String) {
        guard !stopping else { return }
        var id: Any = NSNull()
        do {
            guard let data = line.data(using: .utf8),
                  let command = try JSONSerialization.jsonObject(with: data) as? [String: Any] else {
                throw NativeError("INVALID_COMMAND", "Expected one JSON object per input line.")
            }
            id = command["id"] ?? NSNull()
            guard let action = command["action"] as? String else {
                throw NativeError("INVALID_COMMAND", "The action field is required.")
            }
            switch action {
            case "status": respond(id, value: status())
            case "configure":
                var updated = settings
                try updated.update(command["settings"])
                let changedShortcut = updated.shortcut != settings.shortcut
                settings = updated
                if changedShortcut { installMonitors() }
                respond(id, value: status())
            case "capture":
                let requested = (command["mode"] as? String) ?? settings.captureMode
                guard ["front", "hover", "picker"].contains(requested) else {
                    throw NativeError("INVALID_COMMAND", "Unknown capture mode: \(requested)")
                }
                beginCapture(responseID: id, mode: requested)
            case "capture-window":
                guard let number = command["windowId"] as? NSNumber, number.intValue > 0 else {
                    throw NativeError("INVALID_COMMAND", "windowId must be a positive integer.")
                }
                beginWindowCapture(windowID: CGWindowID(number.uint32Value), responseID: id)
            case "windows":
                let responseID = id
                Task { @MainActor [weak self] in
                    guard let self else { return }
                    do { self.respond(responseID, value: try await self.windowList()) }
                    catch {
                        let failure = (error as? NativeError) ?? NativeError("WINDOW_LIST_FAILED", error.localizedDescription)
                        self.fail(responseID, failure)
                    }
                }
            case "request-screen":
                // This is the sole screen-permission prompting path. Host exposes
                // it only through an explicit UI action, never through agent tools.
                _ = CGRequestScreenCaptureAccess()
                respond(id, value: status())
            case "request-accessibility":
                let prompt = kAXTrustedCheckOptionPrompt.takeUnretainedValue() as String
                _ = AXIsProcessTrustedWithOptions([prompt: true] as CFDictionary)
                respond(id, value: status())
            case "quit":
                respond(id, value: ["quitting": true])
                stop()
            default: throw NativeError("INVALID_COMMAND", "Unknown action: \(action)")
            }
        } catch let error as NativeError { fail(id, error) }
        catch { fail(id, NativeError("INVALID_COMMAND", error.localizedDescription)) }
    }

    private func beginCapture(responseID: Any? = nil, mode: String? = nil) {
        guard !capturing else {
            let error = NativeError("CAPTURE_BUSY", "Another snapshot is already being captured.")
            if let id = responseID { fail(id, error) } else { emit(["event": "error", "value": error.json]) }
            return
        }
        let requested = mode ?? settings.captureMode
        if requested == "picker" {
            if let id = responseID {
                fail(id, NativeError("PICKER_REQUIRES_UI", "Choose a window from the DSH picker."))
                return
            }
            activateHostApp()
            emit(["event": "picker"])
            return
        }
        // A rapid next capture must never include the previous success flash.
        clearShutterFeedback()
        capturing = true
        if requested == "hover" {
            beginHover(responseID: responseID)
            return
        }
        let captureSettings = settings
        Task { @MainActor [weak self] in
            guard let self else { return }
            defer { self.capturing = false }
            do {
                let snapshot = try await self.performCapture(captureSettings, windowID: nil)
                self.deliver(responseID, .success(snapshot))
            } catch {
                let failure = (error as? NativeError) ?? NativeError("CAPTURE_FAILED", error.localizedDescription)
                self.deliver(responseID, .failure(failure))
            }
        }
    }

    private func beginWindowCapture(windowID: CGWindowID, responseID: Any? = nil) {
        guard !capturing else {
            let error = NativeError("CAPTURE_BUSY", "Another snapshot is already being captured.")
            if let id = responseID { fail(id, error) } else { emit(["event": "error", "value": error.json]) }
            return
        }
        clearShutterFeedback()
        capturing = true
        let captureSettings = settings
        Task { @MainActor [weak self] in
            guard let self else { return }
            defer { self.capturing = false }
            do {
                let snapshot = try await self.performCapture(captureSettings, windowID: windowID)
                self.deliver(responseID, .success(snapshot))
            } catch {
                let failure = (error as? NativeError) ?? NativeError("CAPTURE_FAILED", error.localizedDescription)
                self.deliver(responseID, .failure(failure))
            }
        }
    }

    private func deliver(_ responseID: Any?, _ result: Result<[String: Any], NativeError>) {
        guard !stopping else { return }
        switch result {
        case .success(let snapshot):
            if let id = responseID { respond(id, value: snapshot) } else { emit(["event": "capture", "value": snapshot]) }
        case .failure(let failure):
            if let id = responseID { fail(id, failure) } else { emit(["event": "error", "value": failure.json]) }
        }
    }

    private func isHarness(pid: pid_t?) -> Bool {
        guard let pid else { return false }
        if pid == ProcessInfo.processInfo.processIdentifier { return true }
        guard let app = NSRunningApplication(processIdentifier: pid) else { return false }
        return app.bundleIdentifier == "com.deepseek.dsh" || app.localizedName == "DeepSeek Harness"
    }

    private func activateHostApp() {
        let candidates = NSWorkspace.shared.runningApplications.filter {
            $0.activationPolicy == .regular && ($0.bundleIdentifier == "com.deepseek.dsh" || $0.localizedName == "DeepSeek Harness")
        }
        candidates.first?.activate(options: [.activateIgnoringOtherApps])
    }

    /// Captures the window directly under the pointer without showing a selection layer.
    private func beginHover(responseID: Any?) {
        guard CGPreflightScreenCaptureAccess() else {
            capturing = false
            deliver(responseID, .failure(NativeError("SCREEN_PERMISSION_REQUIRED", "Screen Recording permission is required.")))
            return
        }
        guard let point = CGEvent(source: nil)?.location,
              let target = hoverWindows().first(where: { $0.rect.contains(point) }) else {
            capturing = false
            deliver(responseID, .failure(NativeError("NO_WINDOW_UNDER_POINTER", "Move the pointer over a window and try again.")))
            return
        }
        let captureSettings = settings
        Task { @MainActor [weak self] in
            guard let self else { return }
            defer { self.capturing = false }
            do { self.deliver(responseID, .success(try await self.performCapture(captureSettings, windowID: target.id))) }
            catch {
                let failure = (error as? NativeError) ?? NativeError("CAPTURE_FAILED", error.localizedDescription)
                self.deliver(responseID, .failure(failure))
            }
        }
    }

    private struct HoverInfo { let id: CGWindowID; let appName: String; let title: String; let rect: CGRect }

    private func hoverWindows() -> [HoverInfo] {
        guard let list = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else { return [] }
        var seen = Set<CGWindowID>()
        var result: [HoverInfo] = []
        for info in list {
            guard (info[kCGWindowLayer as String] as? NSNumber)?.intValue == 0,
                  let ownerPID = (info[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value,
                  !isHarness(pid: ownerPID),
                  let number = info[kCGWindowNumber as String] as? NSNumber,
                  let bounds = info[kCGWindowBounds as String] as? [String: Any],
                  let rect = CGRect(dictionaryRepresentation: bounds as CFDictionary),
                  rect.width > 80, rect.height > 60,
                  (info[kCGWindowAlpha as String] as? NSNumber)?.doubleValue ?? 1 > 0 else { continue }
            let id = CGWindowID(number.uint32Value)
            guard seen.insert(id).inserted else { continue }
            let app = (info[kCGWindowOwnerName as String] as? String) ?? "Application"
            let title = (info[kCGWindowName as String] as? String) ?? ""
            result.append(HoverInfo(id: id, appName: app, title: title, rect: rect))
        }
        return Array(result.prefix(40))
    }

    private func windowList() async throws -> [String: Any] {
        guard CGPreflightScreenCaptureAccess() else {
            throw NativeError("SCREEN_PERMISSION_REQUIRED", "Screen Recording permission is required.")
        }
        let content = try await SCShareableContent.excludingDesktopWindows(false, onScreenWindowsOnly: true)
        let order = hoverWindows().map(\.id)
        var windows = content.windows.filter { window in
            window.windowLayer == 0 && window.frame.width > 80 && window.frame.height > 60 &&
            !isHarness(pid: window.owningApplication?.processID) && !(window.title ?? "").isEmpty
        }
        windows.sort { left, right in
            let l = order.firstIndex(of: left.windowID) ?? Int.max
            let r = order.firstIndex(of: right.windowID) ?? Int.max
            return l < r
        }
        var items: [[String: Any]] = []
        for window in windows.prefix(16) {
            guard let image = try? await captureImage(window, maxDimension: 420) else { continue }
            let app = window.owningApplication?.applicationName ?? "Application"
            items.append(["id": Int(window.windowID), "appName": app, "title": window.title ?? "",
                          "width": Int(window.frame.width), "height": Int(window.frame.height),
                          "thumbnailBase64": thumbnailBase64(image), "thumbnailMediaType": "image/jpeg"])
        }
        return ["windows": items]
    }

    private func captureImage(_ window: SCWindow, maxDimension: CGFloat) async throws -> CGImage {
        let scale = NSScreen.main?.backingScaleFactor ?? 2
        let natural = max(window.frame.width, window.frame.height) * scale
        let ratio = min(1, maxDimension / max(1, natural))
        let configuration = SCStreamConfiguration()
        configuration.width = max(1, Int((window.frame.width * scale * ratio).rounded()))
        configuration.height = max(1, Int((window.frame.height * scale * ratio).rounded()))
        configuration.showsCursor = false
        configuration.scalesToFit = true
        let filter = SCContentFilter(desktopIndependentWindow: window)
        return try await SCScreenshotManager.captureImage(contentFilter: filter, configuration: configuration)
    }

    private func thumbnailBase64(_ image: CGImage) -> String {
        let maxDimension: CGFloat = 420
        let scale = min(1, maxDimension / CGFloat(max(image.width, image.height)))
        let size = NSSize(width: max(1, CGFloat(image.width) * scale), height: max(1, CGFloat(image.height) * scale))
        let thumbnail = NSImage(size: size)
        thumbnail.lockFocus()
        NSGraphicsContext.current?.imageInterpolation = .high
        NSImage(cgImage: image, size: NSSize(width: image.width, height: image.height)).draw(in: NSRect(origin: .zero, size: size))
        thumbnail.unlockFocus()
        guard let tiff = thumbnail.tiffRepresentation, let rep = NSBitmapImageRep(data: tiff),
              let jpeg = rep.representation(using: .jpeg, properties: [.compressionFactor: 0.72]) else { return "" }
        return jpeg.base64EncodedString()
    }

    private func performCapture(_ settings: NativeSettings, windowID: CGWindowID?) async throws -> [String: Any] {
        // Preflight must precede SCShareableContent: ordinary captures never prompt.
        guard CGPreflightScreenCaptureAccess() else {
            throw NativeError("SCREEN_PERMISSION_REQUIRED", "Screen Recording permission is required. Grant it using the plugin's explicit permission action in Settings.")
        }
        let content = try await SCShareableContent.excludingDesktopWindows(true, onScreenWindowsOnly: true)
        let window: SCWindow
        let appName: String
        let title: String
        let appIcon: NSImage?
        let frame: CGRect
        if let windowID {
            guard let found = content.windows.first(where: { $0.windowID == windowID }) else {
                throw NativeError("NO_FRONT_WINDOW", "The selected window closed or is not shareable.")
            }
            window = found
            appName = found.owningApplication?.applicationName ?? "Application"
            title = found.title ?? ""
            appIcon = found.owningApplication.flatMap { NSRunningApplication(processIdentifier: $0.processID)?.icon }
            frame = found.frame
        } else {
            var targetApplication = NSWorkspace.shared.frontmostApplication
            let selfPID = ProcessInfo.processInfo.processIdentifier
            if targetApplication == nil || targetApplication?.processIdentifier == selfPID || isHarness(pid: targetApplication?.processIdentifier) {
                // DSH is usually frontmost when the shortcut fires; capture the window behind it instead of DSH itself.
                targetApplication = nil
                if let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] {
                    for info in windows {
                        guard (info[kCGWindowLayer as String] as? NSNumber)?.intValue == 0,
                              (info[kCGWindowAlpha as String] as? NSNumber)?.doubleValue ?? 1 > 0,
                              let pid = (info[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value,
                              !isHarness(pid: pid),
                              let app = NSRunningApplication(processIdentifier: pid) else { continue }
                        targetApplication = app
                        break
                    }
                }
            }
            guard let application = targetApplication,
                  application.processIdentifier != selfPID else {
                throw NativeError("NO_ACTIVE_APPLICATION", "No external foreground application is available.")
            }
            let pid = application.processIdentifier
            appName = application.localizedName ?? application.bundleIdentifier ?? "Application"
            appIcon = application.icon
            guard let windows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]],
                  let info = windows.first(where: { info in
                      guard (info[kCGWindowOwnerPID as String] as? NSNumber)?.int32Value == pid,
                            (info[kCGWindowLayer as String] as? NSNumber)?.intValue == 0,
                            let bounds = info[kCGWindowBounds as String] as? [String: Any],
                            let rect = CGRect(dictionaryRepresentation: bounds as CFDictionary), rect.width > 1, rect.height > 1 else { return false }
                      return ((info[kCGWindowAlpha as String] as? NSNumber)?.doubleValue ?? 1) > 0
                  }),
                  let windowNumber = info[kCGWindowNumber as String] as? NSNumber,
                  let found = content.windows.first(where: { $0.windowID == CGWindowID(windowNumber.uint32Value) }) else {
                throw NativeError("NO_FRONT_WINDOW", "The foreground application has no normal on-screen window.")
            }
            window = found
            title = window.title ?? (info[kCGWindowName as String] as? String) ?? ""
            frame = window.frame
        }
        let image = try await captureImage(window, maxDimension: 2_400)
        guard let png = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:]) else {
            throw NativeError("CAPTURE_FAILED", "Unable to encode the captured window as PNG.")
        }
        let capturedAt = ISO8601DateFormatter().string(from: Date())
        let feedbackDuration = showShutterFeedback(windowFrame: frame, image: image, appName: appName, windowTitle: title, appIcon: appIcon, reduceMotion: settings.reduceMotion)
        let feedbackEndsAt = Int((Date().timeIntervalSince1970 + feedbackDuration) * 1_000)
        if settings.sound { playShutterSound() }
        return ["id": UUID().uuidString, "appName": appName, "windowTitle": title,
                "capturedAt": capturedAt, "feedbackEndsAt": feedbackEndsAt,
                "mediaType": "image/png", "imageBase64": png.base64EncodedString(),
                "thumbnailBase64": thumbnailBase64(image), "thumbnailMediaType": "image/jpeg",
                "width": image.width, "height": image.height, "text": "",
                "accessibilityText": "", "ocrText": "", "textTruncated": false]
    }

    private func playShutterSound() {
        // Reference the OS asset in place; never redistribute it. Grab is the
        // standard screenshot shutter. A renamed modern OS asset is the only
        // alternative: no key-click/Tink/beep fallback.
        let root = "/System/Library/Components/CoreAudio.component/Contents/SharedSupport/SystemSounds/system/"
        for filename in ["Grab.aif", "Screen Capture.aif"] {
            guard let sound = NSSound(contentsOfFile: root + filename, byReference: true) else { continue }
            shutterSound?.stop()
            shutterSound = sound // Retain until playback finishes or shutdown.
            _ = sound.play()
            return
        }
        // Missing/unreadable OS assets or muted output must not fail a capture.
    }

    private func clearShutterFeedback() {
        shutterTimer?.invalidate()
        shutterTimer = nil
        shutterPanel?.orderOut(nil)
        // Drop the NSImage/CGImage with the panel; no retained preview cache.
        shutterPanel?.contentView = nil
        shutterPanel?.close()
        shutterPanel = nil
    }

    @discardableResult
    private func showShutterFeedback(windowFrame: CGRect, image: CGImage, appName: String, windowTitle: String, appIcon: NSImage?, reduceMotion requestedReduceMotion: Bool) -> TimeInterval {
        clearShutterFeedback()
        guard !stopping, !windowFrame.isEmpty,
              windowFrame.origin.x.isFinite, windowFrame.origin.y.isFinite,
              windowFrame.width.isFinite, windowFrame.height.isFinite,
              let primaryScreen = NSScreen.screens.first else { return 0 }
        // ScreenCaptureKit/CoreGraphics use the primary display's top-left;
        // AppKit uses its bottom-left. This conversion also handles displays
        // positioned above/below/left of the primary display.
        let frame = NSRect(x: windowFrame.minX,
                           y: primaryScreen.frame.maxY - windowFrame.maxY,
                           width: windowFrame.width, height: windowFrame.height)
        let targetScreen = NSScreen.screens.max { left, right in
            let lhs = frame.intersection(left.frame)
            let rhs = frame.intersection(right.frame)
            return max(0, lhs.width) * max(0, lhs.height) < max(0, rhs.width) * max(0, rhs.height)
        } ?? primaryScreen
        let maxWidth = min(340.0, targetScreen.frame.width * 0.8)
        let maxHeight = min(220.0, targetScreen.frame.height * 0.8)
        let imageScale = min(1, maxWidth / CGFloat(image.width), maxHeight / CGFloat(image.height))
        let size = NSSize(width: CGFloat(image.width) * imageScale,
                          height: CGFloat(image.height) * imageScale)
        let centerFrame = NSRect(x: targetScreen.frame.midX - size.width / 2,
                                 y: targetScreen.frame.midY - size.height / 2,
                                 width: size.width, height: size.height)
        let reduceMotion = requestedReduceMotion || NSWorkspace.shared.accessibilityDisplayShouldReduceMotion
        let initialFrame = reduceMotion ? centerFrame : frame
        let panel = ShutterPanel(contentRect: initialFrame,
                                 styleMask: [.borderless, .nonactivatingPanel],
                                 backing: .buffered, defer: false)
        panel.isFloatingPanel = true
        panel.hidesOnDeactivate = false
        panel.becomesKeyOnlyIfNeeded = true
        panel.isExcludedFromWindowsMenu = true
        panel.isReleasedWhenClosed = false
        panel.ignoresMouseEvents = true
        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = true
        panel.level = .screenSaver
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .ignoresCycle, .stationary]
        panel.sharingType = .none
        panel.animationBehavior = .none
        panel.alphaValue = 1

        // The view is the only strong owner of this in-memory screenshot after
        // capture returns. Closing feedback clears contentView and its image.
        let view = NSView(frame: NSRect(origin: .zero, size: initialFrame.size))
        view.wantsLayer = true
        view.layer?.cornerRadius = 12
        view.layer?.masksToBounds = true
        view.layer?.borderWidth = 1
        view.layer?.borderColor = NSColor.white.withAlphaComponent(0.65).cgColor
        let imageView = NSImageView(frame: view.bounds)
        imageView.image = NSImage(cgImage: image, size: NSSize(width: image.width, height: image.height))
        imageView.imageScaling = .scaleAxesIndependently
        imageView.imageAlignment = .alignCenter
        imageView.autoresizingMask = [.width, .height]
        view.addSubview(imageView)
        let pulse = NSView(frame: view.bounds)
        pulse.wantsLayer = true
        pulse.layer?.backgroundColor = NSColor.white.cgColor
        pulse.alphaValue = reduceMotion ? 0 : 0.18
        pulse.autoresizingMask = [.width, .height]
        view.addSubview(pulse)

        // Match Codex Appshot's confirmation: the app icon and window title
        // fade in over the snapshot, so the user can see what was captured
        // without switching apps.
        let footer = NSView(frame: NSRect(x: 8, y: 8, width: max(0, view.bounds.width - 16), height: 38))
        footer.wantsLayer = true
        footer.layer?.backgroundColor = NSColor.black.withAlphaComponent(0.62).cgColor
        footer.layer?.cornerRadius = 9
        footer.autoresizingMask = [.width, .maxYMargin]
        footer.alphaValue = reduceMotion ? 1 : 0
        let iconView = NSImageView(frame: NSRect(x: 9, y: 7, width: 24, height: 24))
        iconView.image = appIcon
        iconView.imageScaling = .scaleProportionallyUpOrDown
        footer.addSubview(iconView)
        let titleLabel = NSTextField(labelWithString: appName)
        titleLabel.frame = NSRect(x: 41, y: 19, width: max(0, footer.bounds.width - 50), height: 15)
        titleLabel.font = .systemFont(ofSize: 11.5, weight: .semibold)
        titleLabel.textColor = .white
        titleLabel.lineBreakMode = .byTruncatingTail
        footer.addSubview(titleLabel)
        let windowLabel = NSTextField(labelWithString: windowTitle.isEmpty ? "窗口快照" : windowTitle)
        windowLabel.frame = NSRect(x: 41, y: 5, width: max(0, footer.bounds.width - 50), height: 14)
        windowLabel.font = .systemFont(ofSize: 10)
        windowLabel.textColor = NSColor.white.withAlphaComponent(0.72)
        windowLabel.lineBreakMode = .byTruncatingTail
        footer.addSubview(windowLabel)
        view.addSubview(footer)
        panel.contentView = view
        shutterPanel = panel
        panel.orderFrontRegardless() // No activate or makeKeyAndOrderFront.

        // Normal: 260 ms shrink + 200 ms center hold + 100 ms fade = 560 ms.
        // Reduce Motion: stationary center thumbnail fading for only 90 ms.
        let shrinkDuration: TimeInterval = 0.26
        let holdDuration: TimeInterval = 0.20
        let fadeDuration: TimeInterval = reduceMotion ? 0.09 : 0.10
        let duration = reduceMotion ? fadeDuration : shrinkDuration + holdDuration + fadeDuration
        let start = ProcessInfo.processInfo.systemUptime
        let timer = Timer(timeInterval: 1.0 / 60.0, repeats: true) { [weak self, weak panel, weak pulse] timer in
            // Installed only on the main run loop; weak captures retain no image.
            MainActor.assumeIsolated {
                guard let self, let panel, self.shutterPanel === panel, !self.stopping else {
                    timer.invalidate(); return
                }
                let elapsed = ProcessInfo.processInfo.systemUptime - start
                if elapsed >= duration { self.clearShutterFeedback(); return }
                if reduceMotion {
                    panel.alphaValue = max(0, 1 - elapsed / fadeDuration)
                    return
                }
                let progress = min(1, max(0, elapsed / shrinkDuration))
                let eased = 1 - pow(1 - progress, 3) // Smooth ease-out, no bounce.
                if elapsed <= shrinkDuration {
                    let nextFrame = NSRect(
                        x: frame.minX + (centerFrame.minX - frame.minX) * eased,
                        y: frame.minY + (centerFrame.minY - frame.minY) * eased,
                        width: frame.width + (centerFrame.width - frame.width) * eased,
                        height: frame.height + (centerFrame.height - frame.height) * eased)
                    panel.setFrame(nextFrame, display: true)
                } else if panel.frame != centerFrame {
                    panel.setFrame(centerFrame, display: true)
                }
                // A light shutter pulse over the actual image, not a white card.
                pulse?.alphaValue = 0.18 * max(0, 1 - elapsed / 0.12)
                if !reduceMotion {
                    footer.alphaValue = min(1, max(0, (elapsed - shrinkDuration) / 0.12))
                }
                let fadeStart = shrinkDuration + holdDuration
                panel.alphaValue = elapsed > fadeStart ? max(0, 1 - (elapsed - fadeStart) / fadeDuration) : 1
            }
        }
        shutterTimer = timer
        RunLoop.main.add(timer, forMode: .common)
        return duration
    }

    private func removeMonitors() {
        if let monitor = globalMonitor { NSEvent.removeMonitor(monitor) }
        if let monitor = localMonitor { NSEvent.removeMonitor(monitor) }
        globalMonitor = nil; localMonitor = nil
        leftCommand = false; rightCommand = false; doubleCommandLatched = false
    }

    private func installMonitors() {
        removeMonitors()
        guard settings.shortcut != "off" else { return }
        let mask: NSEvent.EventTypeMask = [.flagsChanged, .keyDown]
        globalMonitor = NSEvent.addGlobalMonitorForEvents(matching: mask) { [weak self] event in
            DispatchQueue.main.async { self?.handleEvent(event) }
        }
        localMonitor = NSEvent.addLocalMonitorForEvents(matching: mask) { [weak self] event in
            DispatchQueue.main.async { self?.handleEvent(event) }
            return event
        }
    }

    private func handleEvent(_ event: NSEvent) {
        guard !stopping else { return }
        let modifiers = event.modifierFlags.intersection(.deviceIndependentFlagsMask)
        if settings.shortcut == "cmd-shift-s", event.type == .keyDown, !event.isARepeat,
           modifiers.contains([.command, .shift]), !modifiers.contains(.control), !modifiers.contains(.option),
           (event.keyCode == 1 || event.charactersIgnoringModifiers?.lowercased() == "s") {
            beginCapture(); return
        }
        guard settings.shortcut == "double-command", event.type == .flagsChanged else { return }
        // NX_DEVICELCMDKEYMASK = 0x8, NX_DEVICERCMDKEYMASK = 0x10.
        // Key-code state is a fallback for devices omitting those low bits.
        let deviceCommandFlags = event.modifierFlags.rawValue & 0x18
        if !modifiers.contains(.command) { leftCommand = false; rightCommand = false }
        else if deviceCommandFlags != 0 {
            leftCommand = (deviceCommandFlags & 0x8) != 0
            rightCommand = (deviceCommandFlags & 0x10) != 0
        } else if event.keyCode == 55 { leftCommand.toggle() }
        else if event.keyCode == 54 { rightCommand.toggle() }
        let both = leftCommand && rightCommand
        if !both { doubleCommandLatched = false }
        if both && !doubleCommandLatched {
            doubleCommandLatched = true
            guard !modifiers.contains(.control), !modifiers.contains(.option), !modifiers.contains(.shift) else { return }
            beginCapture()
        }
    }

    private func stop() {
        guard !stopping else { return }
        stopping = true
        removeMonitors()
        clearShutterFeedback()
        shutterSound?.stop()
        shutterSound = nil
        signals.forEach { $0.cancel() }
        signals.removeAll()
        Darwin.exit(EXIT_SUCCESS)
    }
}

// Accessory permits the transient NSPanel without a Dock icon or menu bar.
// Prohibited disallows windows. Never call activate or makeKeyAndOrderFront;
// the mouse-ignoring nonactivating panel cannot become key/main or be clicked.
@main
private struct AppSnapshotMain {
    @MainActor
    static func main() {
        let application = NSApplication.shared
        application.setActivationPolicy(.accessory)
        let daemon = NativeDaemon()
        daemon.start()
        application.run()
        withExtendedLifetime(daemon) {}
    }
}
