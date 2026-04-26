import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import { successResponse, errorResponse } from '../utils/response';
import { UPLOAD_PATH } from '../config';
import { convertTextToEpub } from '../utils/epubConverter';

const router = Router();

// 确保上传目录存在
const BOOKS_DIR = path.join(UPLOAD_PATH, 'books');
const EPUB_DIR = path.join(UPLOAD_PATH, 'epub');
const IMAGES_DIR = path.join(UPLOAD_PATH, 'images');

[BOOKS_DIR, EPUB_DIR, IMAGES_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const reqPath = req.path || '';
    let destPath = UPLOAD_PATH;
    if (reqPath.includes('/books')) {
      destPath = BOOKS_DIR;
    } else if (reqPath.includes('/images')) {
      destPath = IMAGES_DIR;
    }
    cb(null, destPath);
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}${path.extname(file.originalname)}`;
    cb(null, uniqueName);
  },
});

const fileFilter = (req: any, file: any, cb: any) => {
  const allowedTypes = ['.pdf', '.epub', '.mobi', '.txt', '.doc', '.docx'];
  const ext = path.extname(file.originalname).toLowerCase();
  if (allowedTypes.includes(ext)) {
    cb(null, true);
  } else {
    cb(new Error('不支持的文件类型，仅支持: PDF, EPUB, MOBI, TXT, DOC, DOCX'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024,
  },
});

// 上传书籍文件接口
router.post('/books', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  if (!req.file) {
    errorResponse(res, '未上传文件', 400);
    return;
  }

  try {
    const ext = path.extname(req.file.originalname).toLowerCase();
    const fileUrl = `/uploads/books/${req.file.filename}`;
    const fileName = req.file.filename;

    let convertedUrl: string | undefined;
    let convertedType: string | undefined;
    let convertedPath: string | undefined;

    // TXT文件自动转换为EPUB
    if (ext === '.txt') {
      try {
        const txtContent = fs.readFileSync(req.file.path, 'utf-8');
        const epubFileName = `${path.basename(req.file.filename, '.txt')}.epub`;
        const epubPath = path.join(EPUB_DIR, epubFileName);
        const title = req.body.title || req.file.originalname.replace('.txt', '');
        const author = req.body.author || '未知作者';

        await convertTextToEpub(title, author, txtContent, epubPath);

        convertedUrl = `/uploads/epub/${epubFileName}`;
        convertedType = 'epub';
        convertedPath = epubPath;
      } catch (convertError) {
        console.error('TXT to EPUB conversion error:', convertError);
      }
    }

    successResponse(res, {
      filename: fileName,
      originalName: req.file.originalname,
      size: req.file.size,
      mimeType: req.file.mimetype,
      url: fileUrl,
      path: req.file.path,
      ext: ext,
      convertedUrl,
      convertedType,
      convertedPath,
    }, '文件上传成功');
  } catch (error) {
    console.error('Upload error:', error);
    errorResponse(res, '文件上传失败', 500);
  }
});

// 批量上传书籍文件接口（用于多文件上传场景）
router.post('/books/batch', authenticateToken, requireAdmin, upload.array('files', 10), async (req, res) => {
  const files = req.files as Express.Multer.File[];
  if (!files || files.length === 0) {
    errorResponse(res, '未上传文件', 400);
    return;
  }

  try {
    const results = await Promise.all(files.map(async (file) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const fileUrl = `/uploads/books/${file.filename}`;

      let convertedUrl: string | undefined;
      let convertedType: string | undefined;

      if (ext === '.txt') {
        try {
          const txtContent = fs.readFileSync(file.path, 'utf-8');
          const epubFileName = `${path.basename(file.filename, '.txt')}.epub`;
          const epubPath = path.join(EPUB_DIR, epubFileName);
          const title = req.body.title || file.originalname.replace('.txt', '');
          const author = req.body.author || '未知作者';

          await convertTextToEpub(title, author, txtContent, epubPath);

          convertedUrl = `/uploads/epub/${epubFileName}`;
          convertedType = 'epub';
        } catch (convertError) {
          console.error('TXT to EPUB conversion error:', convertError);
        }
      }

      return {
        filename: file.filename,
        originalName: file.originalname,
        size: file.size,
        mimeType: file.mimetype,
        url: fileUrl,
        path: file.path,
        ext,
        convertedUrl,
        convertedType,
      };
    }));

    successResponse(res, results, '批量上传成功');
  } catch (error) {
    console.error('Batch upload error:', error);
    errorResponse(res, '批量上传失败', 500);
  }
});

// 删除上传的文件
router.delete('/books/:filename', authenticateToken, requireAdmin, (req, res) => {
  const { filename } = req.params;
  // 防止路径遍历攻击
  const safeFilename = path.basename(filename);
  const filePath = path.join(BOOKS_DIR, safeFilename);
  const epubPath = path.join(EPUB_DIR, safeFilename.replace(path.extname(safeFilename), '.epub'));

  // 确保解析后的路径仍在允许的目录内
  if (!filePath.startsWith(BOOKS_DIR) || !epubPath.startsWith(EPUB_DIR)) {
    errorResponse(res, '非法的文件路径', 400);
    return;
  }

  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    if (fs.existsSync(epubPath)) {
      fs.unlinkSync(epubPath);
    }
    successResponse(res, null, '文件删除成功');
  } catch (error) {
    console.error('Delete file error:', error);
    errorResponse(res, '文件删除失败', 500);
  }
});

// 图片上传接口
router.post('/images', authenticateToken, upload.single('image'), (req, res) => {
  if (!req.file) {
    errorResponse(res, '未上传图片', 400);
    return;
  }

  const imageUrl = `/uploads/images/${req.file.filename}`;
  successResponse(res, {
    filename: req.file.filename,
    originalName: req.file.originalname,
    size: req.file.size,
    url: imageUrl,
  }, '图片上传成功');
});

export default router;
