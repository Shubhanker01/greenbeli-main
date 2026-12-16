const mongoose = require("mongoose");
const Product = require("../models/Productsmodel");
const Category = require("../models/Categories");
const asyncHandler = require("../utils/asyncHandler");
const { escapeRegex } = require("../utils/sanitize");
const {
  uploadImages,
  deleteImages,
  pathFromPublicUrl,
  ImageUploadError
} = require("../utils/supabaseStorage.js")

const pickDefined = (obj) => {
  const out = {};
  Object.keys(obj).forEach((k) => {
    if (obj[k] !== undefined) out[k] = obj[k];
  });
  return out;
};

// Normalise the `images` field which can arrive as a single string, an array,
// or a JSON-stringified array (happens when multipart form data is sent).
function normalizeImages(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter(Boolean);
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch (_) {}
    return val ? [val] : [];
  }
  return [];
}

function normalizeSku(v) {
  if (v === undefined || v === null) return undefined;
  return String(v).trim().toUpperCase();
}



function syncDescriptions(body) {
  const shortDescription =
    body.shortDescription !== undefined
      ? String(body.shortDescription).trim()
      : undefined;
  let detailed =
    body.detailedDescription !== undefined
      ? String(body.detailedDescription).trim()
      : undefined;
  let legacy =
    body.description !== undefined ? String(body.description).trim() : undefined;

  if (detailed === undefined && legacy !== undefined) detailed = legacy;
  if (legacy === undefined && detailed !== undefined) legacy = detailed;

  return { shortDescription, detailedDescription: detailed, description: legacy };
}

function parseSubcategoriesText(input) {
  if (input === undefined || input === null) return undefined;
  const raw = typeof input === "string" ? input : Array.isArray(input) ? input.join("\n") : String(input);
  const lines = raw
    .split(/\r?\n|,/g)
    .map((s) => String(s).trim())
    .filter(Boolean);
  // Deduplicate while preserving order
  const seen = new Set();
  const out = [];
  for (const name of lines) {
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(name);
    }
  }
  return out;
}

const generateSlug = (text) => {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')     // Replace spaces with -
    .replace(/[^\w\-]+/g, '') // Remove all non-word chars
    .replace(/\-\-+/g, '-');  // Replace multiple - with single -
};

async function resolveOrCreateCategoryId(categoryId, categoryName) {
  if (categoryId && mongoose.Types.ObjectId.isValid(String(categoryId))) {
    const existing = await Category.findById(categoryId).select("_id").lean();
    if (existing) return existing._id;
  }

  const rawName = typeof categoryName === "string" ? categoryName.trim() : "";
  if (!rawName) return undefined;

  const escapedName = escapeRegex(rawName);
  const existingCategory = await Category.findOne({
    $or: [
      { name: { $regex: `^${escapedName}$`, $options: "i" } },
      { slug: generateSlug(rawName) },
    ],
  }).select("_id");

  if (existingCategory) {
    return existingCategory._id;
  }

  const newSlug = generateSlug(rawName) || `cat-${Date.now()}`;
  const createdCategory = await Category.create({
    name: rawName,
    slug: newSlug,
    kind: "Plants",
    isActive: true,
  });

  return createdCategory._id;
}
// const productadd = asyncHandler(async (req, res) => {
//   const body = req.body || {};

//   const {
//     name,
//     sku,
//     price,
//     discount,
//     discountType,
//     soldBy,
//     responseRate,
//     categoryId,
//     subcategoriesText,
//     highlights,
//     plantType,
//     botanicalName,
//     commonName,
//     heightValue,
//     heightUnit,
//     heightLabel,
//     plantAge,
//     mrp,
//     gstPercent,
//     stock,
//     stockStatus,
//     minOrderQty,
//     growthType,
//     sunlightRequirement,
//     wateringSchedule,
//     soilType,
//     maintenanceLevel,
//     airPurifying,
//     floweringType,
//     seasonalAvailability,
//     videoUrl,
//     seoTitle,
//     metaTitle,
//     metaDescription,
//     metaKeywords,
//     slug,
//     reviewsEnabled,
//     isActive,
//     images,
//     image, // backward-compat
//   } = body;

//   // ✅ REQUIRED VALIDATION
//   if (!name) {
//     throw new Error("name is required");
//   }

//   if (!sku) {
//     throw new Error("sku is required");
//   }

//   if (price === undefined) {
//     throw new Error("price is required");
//   }

//   if (stock === undefined) {
//     throw new Error("stock is required");
//   }

//   // ✅ SKU UNIQUE CHECK
//   const exist = await Product.findOne({ sku: sku.toUpperCase() });
//   if (exist) {
//     const err = new Error("SKU already exists");
//     err.statusCode = 409;
//     throw err;
//   }

//   // ✅ CATEGORY VALIDATION
//   if (categoryId && !mongoose.Types.ObjectId.isValid(categoryId)) {
//     throw new Error("Invalid categoryId");
//   }


//   // ✅ CREATE OBJECT
//   const product = await Product.create({
//     user: req.user?.id,

//     name: name.trim(),
//     sku: sku.toUpperCase(),
//     slug: slug ? slug.toLowerCase() : undefined,

//     categoryId,
//     subcategoriesText: subcategoriesText || [],

//     shortDescription: body.shortDescription || "",
//     detailedDescription: body.detailedDescription || "",
//     description: body.description || "",

//     highlights: highlights || [],

//     plantType: plantType || "",
//     botanicalName: botanicalName || "",
//     commonName: commonName || "",

//     heightValue,
//     heightUnit: heightUnit || "cm",
//     heightLabel: heightLabel || "",
//     plantAge: plantAge || "",

//     mrp: mrp || price,
//     price: Number(price),
//     discount: discount || 0,
//     discountType: discountType || "amount",
//     gstPercent: gstPercent || 0,

//     stock: Number(stock),
//     stockStatus: stockStatus || "in_stock",
//     minOrderQty: minOrderQty || 1,

//     growthType: growthType || "",
//     sunlightRequirement: sunlightRequirement || "",
//     wateringSchedule: wateringSchedule || "",
//     soilType: soilType || "",
//     maintenanceLevel: maintenanceLevel || "",
//     airPurifying: Boolean(airPurifying),
//     floweringType: floweringType || "NA",
//     seasonalAvailability: seasonalAvailability || "",

//     videoUrl: videoUrl || "",
//     images,

//     seoTitle: seoTitle || "",
//     metaTitle: metaTitle || "",
//     metaDescription: metaDescription || "",
//     metaKeywords: metaKeywords || [],

//     reviewsEnabled: reviewsEnabled ?? true,

//     soldBy: soldBy || "Nursery",
//     responseRate,
//     isActive: isActive ?? true
//   });

//   res.status(201).json({
//     success: true,
//     message: "Product created successfully",
//     data: product
//   });
// });


const productadd = async (req, res) => {
  let uploaded = [];
  try {
    const { name,
      sku,
      slug,
      categoryId,
      category,
      subcategoriesText,

      shortDescription,
      detailedDescription,
      description,
      highlights,

      plantType,
      botanicalName,
      commonName,

      heightValue,
      heightUnit,
      heightLabel,
      plantAge,

      mrp,
      price,
      discount,
      discountType,
      gstPercent,

      stock,
      stockStatus,
      minOrderQty,

      growthType,
      sunlightRequirement,
      lightRequirement,
      wateringSchedule,
      waterRequirement,
      wateringAdvice,
      placementGuidelines,
      placementGuides,
      soilType,
      maintenanceLevel,
      airPurifying,
      floweringType,
      seasonalAvailability,

      videoUrl,

      seoTitle,
      metaTitle,
      metaDescription,
      metaKeywords,

      soldBy,
      responseRate,
      isActive

    } = req.body;

    if (!name || !price || !stock) {
      return res.status(400).json({ success: false, message: "Name, price and stock are required" });
    }
    const files = req.files?.length ? req.files : req.file ? [req.file] : [];
    uploaded = await uploadImages(files, { folder: "products" });
    const images = uploaded.map((u) => u.url);
    const autoGeneratedSlug = generateSlug(name);
    const resolvedCategoryId = await resolveOrCreateCategoryId(categoryId, category);
    const product = await Product.create({
      name,
      sku,
      slug: autoGeneratedSlug,

      categoryId: resolvedCategoryId,
      subcategoriesText,

      shortDescription,
      detailedDescription,
      description,
      highlights,

      plantType,
      botanicalName,
      commonName,

      heightValue,
      heightUnit,
      heightLabel,
      plantAge,

      mrp,
      price,
      discount,
      discountType,
      gstPercent,

      stock,
      stockStatus,
      minOrderQty,

      growthType,
      sunlightRequirement: sunlightRequirement ?? lightRequirement,
      wateringSchedule: wateringSchedule ?? waterRequirement,
      wateringAdvice,
      placementGuidelines: placementGuidelines ?? placementGuides,
      soilType,
      maintenanceLevel,
      airPurifying,
      floweringType,
      seasonalAvailability,

      videoUrl,

      seoTitle,
      metaTitle,
      metaDescription,
      metaKeywords,

      soldBy,
      responseRate,
      isActive,
      images,
      // optional: imagePaths: uploaded.map((u) => u.path),  // makes deleting later easier
    });

    return res.status(201).json({ success: true, data: product });
  } catch (err) {
    // The product was not saved, so don't leave orphan files in the bucket
    await deleteImages(uploaded.map((u) => u.path));

    if (err instanceof ImageUploadError) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    if (err?.name === "MulterError") {
      return res.status(400).json({ success: false, message: err.message });
    }
    console.error("productadd:", err);
    return res.status(500).json({ success: false, message: "Could not add the product" });
  }
};

const listProducts = asyncHandler(async (req, res) => {
  const {
    search,
    categoryId,
    active,
    minPrice,
    maxPrice,
    stockStatus,
    slug,
    page = "1",
    limit = "20",
  } = req.query || {};

  const filter = {};

  if (slug) {
    filter.slug = String(slug).toLowerCase();
  }
  if (search) {
    const q = escapeRegex(String(search).trim());
    filter.$or = [
      { name: { $regex: q, $options: "i" } },
      { sku: { $regex: q, $options: "i" } },
      { commonName: { $regex: q, $options: "i" } },
      { botanicalName: { $regex: q, $options: "i" } },
    ];
  }
  if (categoryId) {
    if (!mongoose.Types.ObjectId.isValid(String(categoryId))) {
      const err = new Error("categoryId is invalid");
      err.statusCode = 400;
      throw err;
    }
    filter.categoryId = String(categoryId);
  }
  if (active !== undefined) {
    const v = String(active).toLowerCase();
    if (v === "true" || v === "1") filter.isActive = true;
    else if (v === "false" || v === "0") filter.isActive = false;
  }
  if (stockStatus) {
    filter.stockStatus = String(stockStatus);
  }
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && !Number.isNaN(Number(minPrice))) {
      filter.price.$gte = Number(minPrice);
    }
    if (maxPrice !== undefined && !Number.isNaN(Number(maxPrice))) {
      filter.price.$lte = Number(maxPrice);
    }
    if (Object.keys(filter.price).length === 0) delete filter.price;
  }

  const pageNum = Math.max(1, parseInt(String(page), 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(String(limit), 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Product.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .populate("categoryId", "name slug kind plantSegment coverImage description isActive"),
    Product.countDocuments(filter),
  ]);

  res.json({
    items,
    page: pageNum,
    limit: limitNum,
    total,
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const { id } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid product id");
    err.statusCode = 400;
    throw err;
  }

  const product = await Product.findById(id).populate(
    "categoryId",
    "name slug kind plantSegment description coverImage"
  );
  if (!product) {
    const err = new Error("Product not found");
    err.statusCode = 404;
    throw err;
  }

  res.json(product);
});

const getProductBySlug = asyncHandler(async (req, res) => {
  const slug = String(req.params.slug || "").toLowerCase().trim();
  if (!slug) {
    const err = new Error("Slug required");
    err.statusCode = 400;
    throw err;
  }
  const product = await Product.findOne({ slug }).populate(
    "categoryId",
    "name slug kind plantSegment description coverImage"
  );
  if (!product) {
    const err = new Error("Product not found");
    err.statusCode = 404;
    throw err;
  }
  res.json(product);
});

const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid product id");
    err.statusCode = 400;
    throw err;
  }

  const body = req.body || {};
  const {
    name,
    sku,
    price,
    discount,
    discountType,
    soldBy,
    responseRate,
    categoryId,
    category,
    subcategoriesText,
    highlights,
    plantType,
    botanicalName,
    commonName,
    heightValue,
    heightUnit,
    heightLabel,
    plantAge,
    mrp,
    gstPercent,
    stock,
    stockStatus,
    minOrderQty,
    growthType,
    sunlightRequirement,
    lightRequirement,
    wateringSchedule,
    waterRequirement,
    wateringAdvice,
    placementGuidelines,
    placementGuides,
    soilType,
    maintenanceLevel,
    airPurifying,
    floweringType,
    seasonalAvailability,
    videoUrl,
    seoTitle,
    metaTitle,
    metaDescription,
    metaKeywords,
    slug,
    reviewsEnabled,
    isActive,
    images,
    image, // backward-compat
  } = body;

  let skuNorm;
  if (sku !== undefined) {
    skuNorm = normalizeSku(sku);
    if (skuNorm) {
      const dup = await Product.findOne({ sku: skuNorm, _id: { $ne: id } });
      if (dup) {
        const err = new Error("SKU already in use");
        err.statusCode = 409;
        throw err;
      }
    }
  }

  const desc = syncDescriptions(body);

  const product = await Product.findById(id);
  if (!product) {
    const err = new Error("Product not found");
    err.statusCode = 404;
    throw err;
  }

  let resolvedCategoryId;
  if (categoryId !== undefined && categoryId !== null && categoryId !== "") {
    resolvedCategoryId = await resolveOrCreateCategoryId(categoryId, category);
  } else if (category !== undefined && category !== null && category !== "") {
    resolvedCategoryId = await resolveOrCreateCategoryId(product.categoryId, category);
  } else if (!product.categoryId) {
    resolvedCategoryId = await resolveOrCreateCategoryId(undefined, category || product.plantType || product.name);
  }

  // Upload any new files sent as multipart, then merge with existing image URLs
  let nextImages;
  const incomingFiles = req.files?.length ? req.files : req.file ? [req.file] : [];
  if (incomingFiles.length > 0) {
    let uploaded = [];
    try {
      uploaded = await uploadImages(incomingFiles, { folder: "products" });
    } catch (uploadErr) {
      if (uploadErr instanceof ImageUploadError) {
        return res.status(uploadErr.status).json({ success: false, message: uploadErr.message });
      }
      throw uploadErr;
    }
    const newUrls = uploaded.map((u) => u.url);
    // Keep existing URLs from body (admin may have preserved them) and append new ones
    const existingUrls = images !== undefined ? normalizeImages(images) : (product.images || []);
    nextImages = [...existingUrls, ...newUrls];
  } else if (images !== undefined || image !== undefined) {
    // No new files — just update which existing URLs to keep (e.g. after deletion)
    nextImages = normalizeImages(images ?? image);
  }

  const resolvedSunlight = sunlightRequirement ?? lightRequirement;
  const resolvedWatering = wateringSchedule ?? waterRequirement;
  const resolvedPlacement = placementGuidelines ?? placementGuides;

  const update = pickDefined({
    name: name === undefined ? undefined : String(name).trim(),
    sku: skuNorm,
    slug: generateSlug(name),
    price: price === undefined ? undefined : Number(price),
    discount: discount === undefined ? undefined : Number(discount),
    discountType: discountType === undefined ? undefined : discountType,
    soldBy: soldBy === undefined ? undefined : String(soldBy).trim(),
    responseRate: responseRate === undefined ? undefined : Number(responseRate),
    categoryId:
      resolvedCategoryId !== undefined
        ? String(resolvedCategoryId)
        : categoryId === null || categoryId === ""
        ? null
        : undefined,
    subcategoriesText:
      subcategoriesText === undefined
        ? undefined
        : parseSubcategoriesText(subcategoriesText) || [],
    shortDescription: desc.shortDescription,
    detailedDescription: desc.detailedDescription,
    description: desc.description,
    highlights: highlights === undefined ? undefined : highlights,
    plantType: plantType === undefined ? undefined : String(plantType).trim(),
    botanicalName:
      botanicalName === undefined ? undefined : String(botanicalName).trim(),
    commonName: commonName === undefined ? undefined : String(commonName).trim(),
    heightValue: heightValue === undefined ? undefined : Number(heightValue),
    heightUnit: heightUnit === undefined ? undefined : heightUnit,
    heightLabel: heightLabel === undefined ? undefined : String(heightLabel).trim(),
    plantAge: plantAge === undefined ? undefined : String(plantAge).trim(),
    mrp: mrp === undefined ? undefined : Number(mrp),
    gstPercent: gstPercent === undefined ? undefined : Number(gstPercent),
    stock: stock === undefined ? undefined : Number(stock),
    stockStatus: stockStatus === undefined ? undefined : stockStatus,
    minOrderQty: minOrderQty === undefined ? undefined : Math.max(1, Number(minOrderQty)),
    growthType: growthType === undefined ? undefined : String(growthType).trim(),
    sunlightRequirement:
      resolvedSunlight === undefined
        ? undefined
        : String(resolvedSunlight).trim(),
    wateringSchedule:
      resolvedWatering === undefined ? undefined : String(resolvedWatering).trim(),
    wateringAdvice:
      wateringAdvice === undefined ? undefined : String(wateringAdvice).trim(),
    placementGuidelines:
      resolvedPlacement === undefined ? undefined : String(resolvedPlacement).trim(),
    soilType: soilType === undefined ? undefined : String(soilType).trim(),
    maintenanceLevel:
      maintenanceLevel === undefined ? undefined : String(maintenanceLevel).trim(),
    airPurifying: airPurifying === undefined ? undefined : Boolean(airPurifying),
    floweringType: floweringType === undefined ? undefined : floweringType,
    seasonalAvailability:
      seasonalAvailability === undefined
        ? undefined
        : String(seasonalAvailability).trim(),
    videoUrl: videoUrl === undefined ? undefined : String(videoUrl).trim(),
    images: nextImages,
    seoTitle: seoTitle === undefined ? undefined : String(seoTitle).trim(),
    metaTitle: metaTitle === undefined ? undefined : String(metaTitle).trim(),
    metaDescription:
      metaDescription === undefined ? undefined : String(metaDescription).trim(),
    metaKeywords,
    reviewsEnabled:
      reviewsEnabled === undefined ? undefined : Boolean(reviewsEnabled),
    isActive: isActive === undefined ? undefined : Boolean(isActive),
  });

  Object.assign(product, update);
  await product.save();

  const fresh = await Product.findById(id).populate(
    "categoryId",
    "name slug kind plantSegment description coverImage"
  );
  res.json(fresh);
});

const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid product id");
    err.statusCode = 400;
    throw err;
  }
  const deleted = await Product.findByIdAndDelete(id);
  if (!deleted) {
    const err = new Error("Product not found");
    err.statusCode = 404;
    throw err;
  }

  const imagePaths = (deleted.images || [])
    .map(pathFromPublicUrl)
    .filter(Boolean);
  await deleteImages(imagePaths);

  res.json({ success: true, message: "Product deleted" });
});

const addOrUpdateMyReview = asyncHandler(async (req, res) => {
  const { id } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid product id");
    err.statusCode = 400;
    throw err;
  }

  const { name, rating, comment } = req.body || {};
  const score = Number(rating);
  if (!name || !comment || !Number.isFinite(score) || score < 1 || score > 5) {
    const err = new Error("name, rating (1-5), and comment are required");
    err.statusCode = 400;
    throw err;
  }

  const product = await Product.findById(id);
  if (!product) {
    const err = new Error("Product not found");
    err.statusCode = 404;
    throw err;
  }
  if (product.reviewsEnabled === false) {
    const err = new Error("Reviews are disabled for this product");
    err.statusCode = 400;
    throw err;
  }

  const principalId = req.user?.id ? String(req.user.id) : null;
  const principalType = req.user?.type === "admin" ? "Admin" : "User";

  const existing = Array.isArray(product.reviews)
    ? product.reviews.find((r) => r.userId && String(r.userId) === principalId)
    : null;

  if (existing) {
    existing.name = String(name).trim();
    existing.rating = score;
    existing.comment = String(comment).trim();
    existing.createdAt = new Date();
  } else {
    product.reviews.push({
      userId: principalId,
      userModel: principalType,
      name: String(name).trim(),
      rating: score,
      comment: String(comment).trim(),
      createdAt: new Date(),
    });
  }

  await product.save();
  const fresh = await Product.findById(id).populate(
    "categoryId",
    "name slug kind plantSegment description coverImage"
  );
  res.status(existing ? 200 : 201).json(fresh);
});

const fetchProductReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid product id");
    err.statusCode = 400;
    throw err;
  }

  const product = await Product.findById(id);
  if(!product){
    const err = new Error("Error fetching product");
    err.statusCode = 404;
    throw err;
  }
  return res.status(200).json({
    reviews: product.reviews
  })
})


const updateReview = asyncHandler(async (req, res) => {
  const { id, reviewId } = req.params || {};
  if (!id || !mongoose.Types.ObjectId.isValid(id)) {
    const err = new Error("Invalid product id");
    err.statusCode = 400;
    throw err;
  }
  if (!reviewId || !mongoose.Types.ObjectId.isValid(reviewId)) {
    const err = new Error("Invalid review id");
    err.statusCode = 400;
    throw err;
  }

  const { name, rating, comment } = req.body || {};
  const score = Number(rating);
  if (!name || !comment || !Number.isFinite(score) || score < 1 || score > 5) {
    const err = new Error("name, rating (1-5), and comment are required");
    err.statusCode = 400;
    throw err;
  }

  const product = await Product.findById(id);
  if (!product) {
    const err = new Error("Product not found");
    err.statusCode = 404;
    throw err;
  }
  const review = product.reviews?.id(reviewId);
  if (!review) {
    const err = new Error("Review not found");
    err.statusCode = 404;
    throw err;
  }

  const principalId = String(req.user?.id || "");
  const isAdmin = req.user?.type === "admin";
  if (!isAdmin && (!review.userId || String(review.userId) !== principalId)) {
    const err = new Error("You can only update your own review");
    err.statusCode = 403;
    throw err;
  }

  review.name = String(name).trim();
  review.rating = score;
  review.comment = String(comment).trim();
  review.createdAt = new Date();

  await product.save();
  const fresh = await Product.findById(id).populate(
    "categoryId",
    "name slug kind plantSegment description coverImage"
  );
  res.json(fresh);
});

module.exports = {
  productadd,
  listProducts,
  getProduct,
  getProductBySlug,
  updateProduct,
  deleteProduct,
  addOrUpdateMyReview,
  updateReview,
  fetchProductReviews
};
