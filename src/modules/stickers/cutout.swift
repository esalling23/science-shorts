// Cuts the subject out of a photo with Apple Vision and writes a PNG with transparency.
// Usage: cutout <input image> <output png> [--all]
// Without --all, only the largest subject is kept. Prints one JSON object on success.
import AppKit
import CoreImage
import Vision

struct Output: Encodable {
    let instances: Int
    let kept: [Int]
    let width: Int
    let height: Int
    let sourceWidth: Int
    let sourceHeight: Int
    // The box of the cutout in the source image, as fractions, with y measured from the top.
    let box: [String: Double]
}

func fail(_ message: String, _ code: Int32) -> Never {
    FileHandle.standardError.write("\(message)\n".data(using: .utf8)!)
    exit(code)
}

let args = CommandLine.arguments
guard args.count >= 3 else { fail("usage: cutout <input> <output.png> [--all]", 64) }
let input = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2])
let keepAll = args.contains("--all")

guard let source = CIImage(contentsOf: input, options: [.applyOrientationProperty: true]) else { fail("cannot read \(input.path)", 66) }
let handler = VNImageRequestHandler(ciImage: source)
let request = VNGenerateForegroundInstanceMaskRequest()
do { try handler.perform([request]) } catch { fail("vision failed: \(error)", 70) }
guard let result = request.results?.first, !result.allInstances.isEmpty else { fail("no subject found", 2) }

// Counts the pixels of each instance in the low-resolution label mask, to find the largest subject.
let labels = result.instanceMask
CVPixelBufferLockBaseAddress(labels, .readOnly)
var counts = [Int: Int]()
let lw = CVPixelBufferGetWidth(labels), lh = CVPixelBufferGetHeight(labels), lstride = CVPixelBufferGetBytesPerRow(labels)
let lbase = CVPixelBufferGetBaseAddress(labels)!.assumingMemoryBound(to: UInt8.self)
for y in 0..<lh { for x in 0..<lw { let v = Int(lbase[y * lstride + x]); if v > 0 { counts[v, default: 0] += 1 } } }
CVPixelBufferUnlockBaseAddress(labels, .readOnly)

let chosen: IndexSet = keepAll ? result.allInstances : IndexSet(integer: counts.max { $0.value < $1.value }?.key ?? result.allInstances.first!)

let mask: CVPixelBuffer
let masked: CVPixelBuffer
do {
    mask = try result.generateScaledMaskForImage(forInstances: chosen, from: handler)
    masked = try result.generateMaskedImage(ofInstances: chosen, from: handler, croppedToInstancesExtent: false)
} catch { fail("mask failed: \(error)", 70) }

// Finds the box of the mask, so the PNG has no empty border and the caller knows where the subject was.
CVPixelBufferLockBaseAddress(mask, .readOnly)
let mw = CVPixelBufferGetWidth(mask), mh = CVPixelBufferGetHeight(mask), mstride = CVPixelBufferGetBytesPerRow(mask)
let mbase = CVPixelBufferGetBaseAddress(mask)!
var minX = mw, minY = mh, maxX = -1, maxY = -1
for y in 0..<mh {
    let row = (mbase + y * mstride).assumingMemoryBound(to: Float32.self)
    for x in 0..<mw where row[x] > 0.5 {
        if x < minX { minX = x }; if x > maxX { maxX = x }
        if y < minY { minY = y }; if y > maxY { maxY = y }
    }
}
CVPixelBufferUnlockBaseAddress(mask, .readOnly)
guard maxX >= minX, maxY >= minY else { fail("empty mask", 2) }

let full = CIImage(cvPixelBuffer: masked)
let bw = maxX - minX + 1, bh = maxY - minY + 1
// Core Image measures y from the bottom, and the mask rows are measured from the top.
let crop = CGRect(x: minX, y: mh - maxY - 1, width: bw, height: bh)
let image = full.cropped(to: crop).transformed(by: CGAffineTransform(translationX: -crop.minX, y: -crop.minY))
do {
    try CIContext().writePNGRepresentation(of: image, to: output, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)
} catch { fail("write failed: \(error)", 73) }

let info = Output(
    instances: result.allInstances.count, kept: chosen.map { $0 }, width: bw, height: bh, sourceWidth: mw, sourceHeight: mh,
    box: ["x": Double(minX) / Double(mw), "y": Double(minY) / Double(mh), "w": Double(bw) / Double(mw), "h": Double(bh) / Double(mh)])
print(String(data: try! JSONEncoder().encode(info), encoding: .utf8)!)
