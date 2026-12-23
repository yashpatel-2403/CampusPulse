const Complaint = require('../models/Complaint');
const Notification = require('../models/Notification');
const images = require('../config/cloudinary');

// These operations are idempotent. Retry once without failing a committed request.
async function cleanup(label, action) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await action();
      return;
    } catch (err) {
      if (attempt === 2) console.error(label, err.message);
    }
  }
}

async function removeImage(publicId) {
  if (publicId) await cleanup('Image cleanup failed: ' + publicId, () => images.destroyImage(publicId));
}

async function writeWithImage(file, write) {
  if (!file) return write({});

  const { public_id: imagePublicId, secure_url: imageUrl } = await images.uploadBuffer(file.buffer);
  let saved;
  try {
    saved = await write({ imagePublicId, imageUrl });
  } catch (err) {
    // If a write lost its acknowledgement, keep the image unless MongoDB
    // confirms that it is unreferenced.
    await cleanup('Could not verify image ownership: ' + imagePublicId, async () => {
      if (!await Complaint.exists({ imagePublicId })) await removeImage(imagePublicId);
    });
    throw err;
  }
  if (!saved) await removeImage(imagePublicId);
  return saved;
}

async function deleteComplaint(filter) {
  const deleted = await Complaint.findOneAndDelete(filter);
  if (!deleted) return null;

  await Promise.all([
    removeImage(deleted.imagePublicId),
    cleanup('Notification cleanup failed for ' + deleted._id,
      () => Notification.deleteMany({ complaintId: deleted._id })),
  ]);
  return deleted;
}

module.exports = { writeWithImage, removeImage, deleteComplaint };
