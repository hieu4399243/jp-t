// Cắt vài trang của một file PDF thành ảnh xem trước cho trang Tài liệu. Chỉ chạy trên macOS (dùng PDFKit có sẵn).
// Thường không gọi trực tiếp mà qua `npm run tai-lieu` (scripts/tai-lieu.mjs).
//
//   swift scripts/pdf-preview.swift <file.pdf> <thư mục ảnh> [trang...]
//
// Ghi vào thư mục ảnh:
//   bia.avif, bia.jpg         trang 1, rộng 480px, làm ảnh bìa ở danh sách
//   <trang>.avif, <trang>.jpg  mỗi trang xem thử, rộng 1000px (AVIF) và 800px (JPEG cho trình duyệt cũ)
// Không ghi trang nào thì tự chọn: bìa, trang 2 và hai trang ở khoảng 1/3, 2/3 file.
// In ra JSON: {"pages":56,"preview":[1,3,11,31],"ratio":1.4142}
import AppKit
import Foundation
import PDFKit

func fail(_ message: String) -> Never {
  FileHandle.standardError.write((message + "\n").data(using: .utf8)!)
  exit(1)
}

let args = CommandLine.arguments
guard args.count >= 3 else { fail("Cách dùng: swift scripts/pdf-preview.swift <file.pdf> <thư mục ảnh> [trang...]") }
guard let doc = PDFDocument(url: URL(fileURLWithPath: args[1])) else { fail("Không mở được PDF: \(args[1])") }
let outDir = URL(fileURLWithPath: args[2])
try? FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

let count = doc.pageCount
var pages = args.dropFirst(3).map { Int($0) ?? 0 }
if pages.isEmpty {
  pages = Array(Set([1, 2, count / 3, count * 2 / 3].filter { $0 >= 1 && $0 <= count })).sorted()
}
for p in pages where p < 1 || p > count { fail("Trang \(p) không có trong file (file có \(count) trang)") }

/// Vẽ một trang lên nền trắng, rộng `width` px.
func render(_ number: Int, width: CGFloat) -> CGImage {
  let page = doc.page(at: number - 1)!
  let box = page.bounds(for: .cropBox)
  // Trang xoay 90° thì đổi chiều rộng, cao.
  let rotated = page.rotation % 180 != 0
  let (w, h) = rotated ? (box.height, box.width) : (box.width, box.height)
  let height = (width * h / w).rounded()
  let ctx = CGContext(data: nil, width: Int(width), height: Int(height), bitsPerComponent: 8, bytesPerRow: 0,
                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.setFillColor(.white)
  ctx.fill(CGRect(x: 0, y: 0, width: width, height: height))
  ctx.interpolationQuality = .high
  ctx.scaleBy(x: width / w, y: height / h)
  page.transform(ctx, for: .cropBox)
  page.draw(with: .cropBox, to: ctx)
  return ctx.makeImage()!
}

func scaled(_ image: CGImage, width: Int) -> CGImage {
  let height = Int((CGFloat(width) * CGFloat(image.height) / CGFloat(image.width)).rounded())
  let ctx = CGContext(data: nil, width: width, height: height, bitsPerComponent: 8, bytesPerRow: 0,
                      space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
  ctx.interpolationQuality = .high
  ctx.draw(image, in: CGRect(x: 0, y: 0, width: width, height: height))
  return ctx.makeImage()!
}

func write(_ image: CGImage, _ name: String, type: String, quality: Double) {
  let url = outDir.appendingPathComponent(name)
  guard let dest = CGImageDestinationCreateWithURL(url as CFURL, type as CFString, 1, nil) else { fail("Không ghi được \(name)") }
  CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: quality] as CFDictionary)
  guard CGImageDestinationFinalize(dest) else { fail("Không ghi được \(name)") }
}

let cover = render(1, width: 480)
write(cover, "bia.avif", type: "public.avif", quality: 0.55)
write(cover, "bia.jpg", type: "public.jpeg", quality: 0.7)
for p in pages {
  let image = render(p, width: 1000)
  write(image, "\(p).avif", type: "public.avif", quality: 0.5)
  write(scaled(image, width: 800), "\(p).jpg", type: "public.jpeg", quality: 0.6)
}

let ratio = (Double(cover.height) / Double(cover.width) * 10000).rounded() / 10000
print("{\"pages\":\(count),\"preview\":[\(pages.map(String.init).joined(separator: ","))],\"ratio\":\(ratio)}")
