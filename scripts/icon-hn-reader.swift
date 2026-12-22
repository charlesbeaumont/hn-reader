// HN Reader icon — inverted Y Combinator mark (woodblock HN orange Y on warm Shironeri washi paper).
// Matches the washi/hanko CoreGraphics texture used in capture-launcher & second-brain.
//
// Usage:
//   swift scripts/icon-hn-reader.swift
import AppKit
import CoreGraphics

let SHIRONERI: UInt32 = 0xFCFAF2 // Warm Japanese washi paper white
let HN_ORANGE: UInt32 = 0xFF6600 // Classic Hacker News orange

func rgb(_ hex: UInt32, _ a: CGFloat = 1) -> CGColor {
    CGColor(
        srgbRed: CGFloat((hex >> 16) & 0xFF) / 255,
        green: CGFloat((hex >> 8) & 0xFF) / 255,
        blue: CGFloat(hex & 0xFF) / 255,
        alpha: a
    )
}

func shade(_ hex: UInt32, _ f: CGFloat) -> CGColor {
    let r = CGFloat((hex >> 16) & 0xFF) / 255
    let g = CGFloat((hex >> 8) & 0xFF) / 255
    let b = CGFloat(hex & 0xFF) / 255
    return CGColor(srgbRed: min(1, r * f), green: min(1, g * f), blue: min(1, b * f), alpha: 1)
}

struct RNG {
    var s: UInt64
    mutating func next() -> CGFloat {
        s ^= s << 13
        s ^= s >> 7
        s ^= s << 17
        return CGFloat(s % 1_000_000) / 1_000_000
    }
}

/// Maps normalized 0..100 tile coordinates (y-down) into CoreGraphics tile bounds (y-up),
/// with subtle seeded hand-cut jitter for woodblock character.
func pt(_ nx: CGFloat, _ ny: CGFloat, in body: CGRect, jitter: CGFloat = 3.2, rng: inout RNG) -> CGPoint {
    let x = body.minX + (nx / 100.0) * body.width + (rng.next() - 0.5) * jitter
    let y = body.maxY - (ny / 100.0) * body.height + (rng.next() - 0.5) * jitter
    return CGPoint(x: x, y: y)
}

/// Bold geometric inverted-YC "Y" mark with gentle organic hand-cut curves.
/// Centered cleanly in the tile, balanced for both 1024px showcase and 16px toolbar legibility.
func yMark(in body: CGRect, jitterScale: CGFloat = 1.0, rng: inout RNG) -> CGPath {
    let p = CGMutablePath()
    let j = jitterScale

    // Clean, confident uppercase Y proportions (0..100 tile coordinates, y-down):
    // Top arms: x = 22..35 (left) and 65..78 (right), y = 21
    // Inner V valley: (50, 48.5)
    // Outer junction shoulders: (43.2, 55.5) and (56.8, 55.5)
    // Stem bottom: x = 43.2..56.8, y = 80
    let pts: [(CGFloat, CGFloat)] = [
        (21.5, 21.0), // 0: left arm outer top
        (35.5, 21.0), // 1: left arm inner top
        (50.0, 45.8), // 2: inner V crotch
        (64.5, 21.0), // 3: right arm inner top
        (78.5, 21.0), // 4: right arm outer top
        (56.8, 55.5), // 5: right stem shoulder
        (56.8, 80.5), // 6: stem bottom right
        (43.2, 80.5), // 7: stem bottom left
        (43.2, 55.5), // 8: left stem shoulder
    ]

    let c = pts.map { pt($0.0, $0.1, in: body, jitter: 3.0 * j, rng: &rng) }

    // Slightly soften corners with tiny quad rounding for authentic woodblock stamp feel
    let cornerBlend: CGFloat = 0.05
    func lerp(_ a: CGPoint, _ b: CGPoint, _ t: CGFloat) -> CGPoint {
        CGPoint(x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t)
    }

    let n = c.count
    for i in 0..<n {
        let prev = c[(i - 1 + n) % n]
        let curr = c[i]
        let next = c[(i + 1) % n]
        let start = lerp(curr, prev, cornerBlend)
        let end = lerp(curr, next, cornerBlend)
        if i == 0 {
            p.move(to: start)
        } else {
            p.addLine(to: start)
        }
        p.addQuadCurve(to: end, control: curr)
    }
    p.closeSubpath()
    return p
}

func renderMaster(inset: CGFloat, strokeOutline: Bool) -> CGImage {
    let size: CGFloat = 1024
    let body = CGRect(x: inset, y: inset, width: size - inset * 2, height: size - inset * 2)
    let radius = body.width * 0.225
    var rng = RNG(s: 0x5EED_4E52)

    let ctx = CGContext(
        data: nil,
        width: Int(size),
        height: Int(size),
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!

    let tile = inset == 0
        ? CGPath(rect: body, transform: nil)
        : CGPath(roundedRect: body, cornerWidth: radius, cornerHeight: radius, transform: nil)

    // Soft drop shadow (matching capture-launcher)
    if inset >= 80 {
        ctx.saveGState()
        ctx.setShadow(offset: CGSize(width: 0, height: -10), blur: 24, color: rgb(0x000000, 0.24))
        ctx.addPath(tile)
        ctx.setFillColor(rgb(SHIRONERI))
        ctx.fillPath()
        ctx.restoreGState()
    }

    // Clip to squircle tile
    ctx.saveGState()
    ctx.addPath(tile)
    ctx.clip()

    // Subtle vertical warm paper gradient
    let grad = CGGradient(
        colorsSpace: CGColorSpace(name: CGColorSpace.sRGB),
        colors: [shade(SHIRONERI, 0.96), shade(SHIRONERI, 1.02)] as CFArray,
        locations: [0, 1]
    )!
    ctx.drawLinearGradient(
        grad,
        start: CGPoint(x: 0, y: body.minY),
        end: CGPoint(x: 0, y: body.maxY),
        options: []
    )

    // Fine washi paper grain (~65,000 tiny 1-3px specks)
    for _ in 0..<65_000 {
        let x = body.minX + rng.next() * body.width
        let y = body.minY + rng.next() * body.height
        let s = 1 + rng.next() * 2.2
        let light = rng.next() > 0.5
        ctx.setFillColor(
            light
                ? rgb(0xFFFFFF, 0.05 + rng.next() * 0.05)
                : rgb(0x6B5238, 0.032 + rng.next() * 0.036)
        )
        ctx.fill(CGRect(x: x, y: y, width: s, height: s))
    }

    // Long kozo fibres (~65 curved strokes)
    ctx.setLineCap(.round)
    for _ in 0..<65 {
        let x = body.minX + rng.next() * body.width
        let y = body.minY + rng.next() * body.height
        let len = 60 + rng.next() * 170
        let ang = rng.next() * .pi
        let bend = (rng.next() - 0.5) * 50
        ctx.move(to: CGPoint(x: x, y: y))
        ctx.addQuadCurve(
            to: CGPoint(x: x + cos(ang) * len, y: y + sin(ang) * len),
            control: CGPoint(
                x: x + cos(ang) * len / 2 + bend,
                y: y + sin(ang) * len / 2 - bend
            )
        )
        ctx.setStrokeColor(rgb(0x7A5F3E, 0.065 + rng.next() * 0.045))
        ctx.setLineWidth(1.2 + rng.next() * 1.4)
        ctx.strokePath()
    }

    // Woodblock-printed HN orange Y mark
    let shape = yMark(in: body, jitterScale: 1.0, rng: &rng)
    ctx.saveGState()
    ctx.addPath(shape)
    ctx.clip()
    ctx.setFillColor(rgb(HN_ORANGE))
    ctx.fill(body)

    // Soft pigment mottling (~240 blotches inside the Y)
    for _ in 0..<240 {
        let x = body.minX + 0.14 * body.width + rng.next() * 0.72 * body.width
        let y = body.minY + 0.14 * body.height + rng.next() * 0.72 * body.height
        let r = 26 + rng.next() * 82
        ctx.setFillColor(
            rng.next() > 0.5 ? rgb(0xFFE0B2, 0.045) : rgb(0x8C2D00, 0.04)
        )
        ctx.fillEllipse(in: CGRect(x: x - r, y: y - r, width: r * 2, height: r * 2))
    }

    // Paper show-through specks (~20,000 tiny specks inside the Y)
    for _ in 0..<20_000 {
        let x = body.minX + 0.14 * body.width + rng.next() * 0.72 * body.width
        let y = body.minY + 0.14 * body.height + rng.next() * 0.72 * body.height
        let s = 1 + rng.next() * 2.4
        ctx.setFillColor(rgb(SHIRONERI, 0.08 + rng.next() * 0.18))
        ctx.fill(CGRect(x: x, y: y, width: s, height: s))
    }
    ctx.restoreGState()

    // Pooled ink rim around the Y (3px darker vermilion edge)
    ctx.addPath(shape)
    ctx.setStrokeColor(rgb(0x9E3600, 0.18))
    ctx.setLineWidth(3)
    ctx.strokePath()

    // Subtle orange-tinted paper border for toolbar legibility on light chrome
    if strokeOutline {
        let borderRect = body.insetBy(dx: 8, dy: 8)
        let borderPath = CGPath(
            roundedRect: borderRect,
            cornerWidth: max(0, radius - 6),
            cornerHeight: max(0, radius - 6),
            transform: nil
        )
        ctx.addPath(borderPath)
        ctx.setStrokeColor(rgb(0xD96B27, 0.28))
        ctx.setLineWidth(16)
        ctx.strokePath()
    }

    ctx.restoreGState()
    return ctx.makeImage()!
}

func resize(_ image: CGImage, to px: Int) -> CGImage {
    let ctx = CGContext(
        data: nil,
        width: px,
        height: px,
        bitsPerComponent: 8,
        bytesPerRow: 0,
        space: CGColorSpace(name: CGColorSpace.sRGB)!,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue
    )!
    ctx.interpolationQuality = .high
    ctx.draw(image, in: CGRect(x: 0, y: 0, width: px, height: px))
    return ctx.makeImage()!
}

func savePng(_ image: CGImage, to path: String) throws {
    let url = URL(fileURLWithPath: path)
    try FileManager.default.createDirectory(
        at: url.deletingLastPathComponent(),
        withIntermediateDirectories: true
    )
    let data = NSBitmapImageRep(cgImage: image).representation(using: .png, properties: [:])!
    try data.write(to: url)
    print("wrote \(path) (\(image.width)x\(image.height))")
}

// 1. Showcase 1024x1024 icon (with macOS squircle padding + shadow) for README & Web Store
let showcase = renderMaster(inset: 100, strokeOutline: false)
try savePng(showcase, to: "docs/icon.png")

// 2. Chrome Extension icons (tighter inset + subtle warm edge so it stays crisp at 16px/32px)
let toolbarMaster = renderMaster(inset: 36, strokeOutline: true)
for sz in [16, 32, 48, 128] {
    try savePng(resize(toolbarMaster, to: sz), to: "public/icon/\(sz).png")
}

// 3. iOS & macOS Safari app icons (if safari/ Xcode project exists)
let safariAppIconDir = "safari/HN Reader/Shared (App)/Assets.xcassets/AppIcon.appiconset"
if FileManager.default.fileExists(atPath: safariAppIconDir) {
    // iOS applies its own squircle mask — full-bleed 1024x1024 avoids double-inset or dark corners
    let iosFullBleed = renderMaster(inset: 0, strokeOutline: false)
    try savePng(iosFullBleed, to: "\(safariAppIconDir)/universal-icon-1024@1x.png")

    let macSizes: [(String, Int)] = [
        ("mac-icon-16@1x.png", 16),
        ("mac-icon-16@2x.png", 32),
        ("mac-icon-32@1x.png", 32),
        ("mac-icon-32@2x.png", 64),
        ("mac-icon-128@1x.png", 128),
        ("mac-icon-128@2x.png", 256),
        ("mac-icon-256@1x.png", 256),
        ("mac-icon-256@2x.png", 512),
        ("mac-icon-512@1x.png", 512),
        ("mac-icon-512@2x.png", 1024),
    ]
    for (name, px) in macSizes {
        try savePng(resize(showcase, to: px), to: "\(safariAppIconDir)/\(name)")
    }
    try savePng(resize(showcase, to: 256), to: "safari/HN Reader/Shared (App)/Resources/Icon.png")
    try savePng(resize(showcase, to: 128), to: "safari/HN Reader/Shared (App)/Assets.xcassets/LargeIcon.imageset/128.png")
}
