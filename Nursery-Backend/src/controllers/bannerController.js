const mongoose = require("mongoose");
const Banner = require("../models/Banner");
const asyncHandler = require("../utils/asyncHandler");

function normalizeImageUrls(input) {
  if (Array.isArray(input)) {
    return input
      .map((item) => (typeof item === "string" ? item.trim() : ""))
      .filter(Boolean);
  }
  if (typeof input === "string") {
    const trimmed = input.trim();
    return trimmed ? [trimmed] : [];
  }
  return [];
}

const listBanners = asyncHandler(async (_req, res) => {
  const items = await Banner.find({}).sort({ createdAt: -1 }).lean();
  res.json({ items });
});

const getBannerById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid banner id");
    err.statusCode = 400;
    throw err;
  }

  const banner = await Banner.findById(id).lean();
  if (!banner) {
    const err = new Error("Banner not found");
    err.statusCode = 404;
    throw err;
  }

  res.json(banner);
});

const createBanner = asyncHandler(async (req, res) => {
  const body = req.body || {};
  const altTitle = String(body.altTitle ?? body.alternateTitle ?? "").trim();

  if (!altTitle) {
    const err = new Error("altTitle is required");
    err.statusCode = 400;
    throw err;
  }

  const rawUrls = body.imageSrc ?? body.imageUrls ?? body.urls ?? body.images;
  const imageSrc = normalizeImageUrls(rawUrls);

  if (imageSrc.length === 0) {
    const err = new Error("At least one imageSrc URL is required");
    err.statusCode = 400;
    throw err;
  }

  const created = await Banner.create({
    imageSrc,
    altTitle,
  });

  res.status(201).json(created);
});

const updateBanner = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid banner id");
    err.statusCode = 400;
    throw err;
  }

  const banner = await Banner.findById(id);
  if (!banner) {
    const err = new Error("Banner not found");
    err.statusCode = 404;
    throw err;
  }

  const body = req.body || {};
  const rawUrls = body.imageSrc ?? body.imageUrls ?? body.urls ?? body.images;

  if (rawUrls !== undefined) {
    const nextUrls = normalizeImageUrls(rawUrls);
    if (nextUrls.length === 0) {
      const err = new Error("At least one imageSrc URL is required");
      err.statusCode = 400;
      throw err;
    }
    banner.imageSrc = nextUrls;
  }

  const rawAltTitle = body.altTitle ?? body.alternateTitle;
  if (rawAltTitle !== undefined) {
    const nextAltTitle = String(rawAltTitle).trim();
    if (!nextAltTitle) {
      const err = new Error("altTitle cannot be empty");
      err.statusCode = 400;
      throw err;
    }
    banner.altTitle = nextAltTitle;
  }

  await banner.save();
  res.json(banner);
});

const deleteBanner = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid banner id");
    err.statusCode = 400;
    throw err;
  }

  const deleted = await Banner.findByIdAndDelete(id);
  if (!deleted) {
    const err = new Error("Banner not found");
    err.statusCode = 404;
    throw err;
  }

  res.json({ success: true, message: "Banner deleted" });
});

module.exports = {
  listBanners,
  getBannerById,
  createBanner,
  updateBanner,
  deleteBanner,
};
