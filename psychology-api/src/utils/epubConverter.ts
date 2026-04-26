import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';

/**
 * 将纯文本内容转换为EPUB格式
 * 这是最简单的EPUB生成方式，适合TXT转换
 */
export async function convertTextToEpub(
  title: string,
  author: string,
  content: string,
  outputPath: string
): Promise<string> {
  const zip = new JSZip();

  // mimetype 必须是第一个文件，且不能压缩
  zip.file('mimetype', 'application/epub+zip', { compression: 'STORE' });

  // META-INF/container.xml
  zip.folder('META-INF')!.file('container.xml', `<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>`);

  // 处理内容：按段落分割
  const paragraphs = content
    .split('\n')
    .filter(p => p.trim().length > 0)
    .map(p => {
      // 检测是否是标题
      const isHeading = /^[一二三四五六七八九十]+、|^\d+\.\s|^第[一二三四五六七八九十\d]+章|^\[.*\]|^【.*】/.test(p.trim());
      if (isHeading) {
        return `<h2>${escapeXml(p.trim())}</h2>`;
      }
      return `<p>${escapeXml(p.trim())}</p>`;
    })
    .join('\n');

  const htmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8"/>
  <title>${escapeXml(title)}</title>
  <style>
    body { font-family: "Noto Serif CJK SC", "PingFang SC", "Microsoft YaHei", serif; line-height: 1.8; padding: 2em; max-width: 800px; margin: 0 auto; color: #333; }
    h1 { text-align: center; font-size: 2em; margin-bottom: 0.5em; }
    h2 { font-size: 1.5em; margin-top: 1.5em; margin-bottom: 0.8em; border-bottom: 1px solid #ddd; padding-bottom: 0.3em; }
    p { text-indent: 2em; margin: 0.5em 0; }
    .author { text-align: center; color: #666; margin-bottom: 2em; }
  </style>
</head>
<body>
  <h1>${escapeXml(title)}</h1>
  <p class="author">${escapeXml(author)}</p>
  ${paragraphs}
</body>
</html>`;

  // OEBPS 目录
  const oebps = zip.folder('OEBPS')!;

  // content.opf
  const uuid = `urn:uuid:${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  const now = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

  oebps.file('content.opf', `<?xml version="1.0" encoding="UTF-8"?>
<package version="3.0" xmlns="http://www.idpf.org/2007/opf" xml:lang="zh-CN" unique-identifier="pub-id">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="pub-id">${uuid}</dc:identifier>
    <dc:title>${escapeXml(title)}</dc:title>
    <dc:creator>${escapeXml(author)}</dc:creator>
    <dc:language>zh-CN</dc:language>
    <dc:date>${now}</dc:date>
    <meta property="dcterms:modified">${now}</meta>
  </metadata>
  <manifest>
    <item id="toc" href="toc.ncx" media-type="application/x-dtbncx+xml"/>
    <item id="page1" href="page1.xhtml" media-type="application/xhtml+xml"/>
  </manifest>
  <spine toc="toc">
    <itemref idref="page1"/>
  </spine>
</package>`);

  // toc.ncx
  oebps.file('toc.ncx', `<?xml version="1.0" encoding="UTF-8"?>
<ncx version="2005-1" xmlns="http://www.daisy.org/z3986/2005/ncx/">
  <head>
    <meta name="dtb:uid" content="${uuid}"/>
    <meta name="dtb:depth" content="1"/>
    <meta name="dtb:totalPageCount" content="0"/>
    <meta name="dtb:maxPageNumber" content="0"/>
  </head>
  <docTitle><text>${escapeXml(title)}</text></docTitle>
  <navMap>
    <navPoint id="navpoint-1" playOrder="1">
      <navLabel><text>正文</text></navLabel>
      <content src="page1.xhtml"/>
    </navPoint>
  </navMap>
</ncx>`);

  // 页面内容
  oebps.file('page1.xhtml', htmlContent);

  // 生成EPUB文件
  const buffer = await zip.generateAsync({ type: 'nodebuffer' });
  fs.writeFileSync(outputPath, buffer);

  return outputPath;
}

/**
 * 将数据库中的书籍内容转换为EPUB文件
 */
export async function generateEpubFromBook(
  bookId: string,
  title: string,
  author: string,
  content: string,
  uploadDir: string
): Promise<{ epubPath: string; epubUrl: string } | null> {
  try {
    const epubDir = path.join(uploadDir, 'epub');
    if (!fs.existsSync(epubDir)) {
      fs.mkdirSync(epubDir, { recursive: true });
    }

    const fileName = `${bookId}.epub`;
    const outputPath = path.join(epubDir, fileName);

    await convertTextToEpub(title, author, content, outputPath);

    return {
      epubPath: outputPath,
      epubUrl: `/uploads/epub/${fileName}`,
    };
  } catch (error) {
    console.error('Generate EPUB error:', error);
    return null;
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}
