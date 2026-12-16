const express = require("express");
const { requireAuth } = require("../middleware/authMiddleware");
const {
  listBanners,
  getBannerById,
  createBanner,
  updateBanner,
  deleteBanner,
} = require("../controllers/bannerController");

const router = express.Router();

router.get("/", listBanners);
router.get("/:id", getBannerById);

router.post("/", requireAuth, createBanner);
router.put("/:id", requireAuth, updateBanner);
router.patch("/:id", requireAuth, updateBanner);
router.delete("/:id", requireAuth, deleteBanner);

module.exports = router;
