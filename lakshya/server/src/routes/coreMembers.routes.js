import express from 'express';
import multer from 'multer';
import path from 'path';
import authenticate, { requireAdmin } from '../middlewares/auth.js';
import {
  importMembers,
  getAllMembers,
  getMembersByTeam,
  updateMember,
  deleteMember,
} from '../controllers/coreMember.controller.js';

const router = express.Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (['.xlsx', '.xls', '.csv'].includes(ext)) {
      return cb(null, true);
    }
    const err = new Error('Only .xlsx, .xls, and .csv files are allowed');
    err.code = 'UNSUPPORTED_FILE_TYPE';
    return cb(err);
  },
});

const handleUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ success: false, message: 'File size exceeds 2 MB limit' });
    }
    if (err.code === 'UNSUPPORTED_FILE_TYPE' || err instanceof multer.MulterError) {
      return res.status(400).json({ success: false, message: err.message });
    }
    return next(err);
  });
};

router.post('/import', authenticate, requireAdmin, handleUpload, importMembers);
router.get('/', getAllMembers);
router.get('/team/:team', getMembersByTeam);
router.put('/:id', authenticate, requireAdmin, updateMember);
router.delete('/:id', authenticate, requireAdmin, deleteMember);

export default router;
