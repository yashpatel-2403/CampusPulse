const router = require('express').Router();
const ctrl   = require('../controllers/complaint.controller');
const { protect } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const validateObjectId = require('../middleware/validateObjectId');
const { badRequest } = require('../utils/http');

const singleImage = upload.single('image');
const handleUpload = (req, res, next) => {
  singleImage(req, res, (err) => {
    if (err) return next(err.name === 'MulterError' || err.status ? err : badRequest('Invalid multipart upload'));
    if (req.file) {
      const { buffer, mimetype } = req.file;
      const signatures = {
        'image/jpeg': buffer.subarray(0, 3).toString('hex') === 'ffd8ff',
        'image/png': buffer.subarray(0, 8).toString('hex') === '89504e470d0a1a0a',
        'image/webp': buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP',
      };
      if (!signatures[mimetype === 'image/jpg' ? 'image/jpeg' : mimetype]) {
        return next(badRequest('Image content does not match its file type'));
      }
    }
    next();
  });
};

router.use(protect);
router.post('/',     handleUpload, ctrl.createComplaint);
router.get('/',      ctrl.getMyComplaints);
router.get('/:id',   validateObjectId(), ctrl.getComplaintById);
router.put('/:id',   validateObjectId(), handleUpload, ctrl.updateComplaint);
router.delete('/:id',validateObjectId(), ctrl.deleteComplaint);
router.post('/:id/comments', validateObjectId(), ctrl.addComment);

module.exports = router;
