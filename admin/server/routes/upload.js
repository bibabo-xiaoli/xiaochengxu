const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const Response = require('../utils/response');
const { protect } = require('../middleware/auth');

// 配置文件存储
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = './uploads';
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

// 文件过滤
const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);

  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('只允许上传图片文件'));
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE) || 5 * 1024 * 1024 } // 5MB
});

// 上传单个图片
router.post('/image', protect, upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return Response.error(res, '请选择要上传的文件', 400);
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    Response.success(res, {
      filename: req.file.filename,
      url: fileUrl,
      size: req.file.size
    }, '文件上传成功');
  } catch (error) {
    console.error(error);
    Response.error(res, '文件上传失败', 500);
  }
});

// 上传多个图片
router.post('/images', protect, upload.array('files', 10), (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return Response.error(res, '请选择要上传的文件', 400);
    }

    const files = req.files.map(file => ({
      filename: file.filename,
      url: `/uploads/${file.filename}`,
      size: file.size
    }));

    Response.success(res, files, '文件上传成功');
  } catch (error) {
    console.error(error);
    Response.error(res, '文件上传失败', 500);
  }
});

// 删除文件
router.delete('/:filename', protect, (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(__dirname, '../uploads', filename);

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      Response.success(res, null, '文件删除成功');
    } else {
      Response.error(res, '文件不存在', 404);
    }
  } catch (error) {
    console.error(error);
    Response.error(res, '文件删除失败', 500);
  }
});

module.exports = router;

