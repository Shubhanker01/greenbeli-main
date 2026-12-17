import React, { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { ArrowLeft, Leaf } from "lucide-react";
import PlantCard from "../components/PlantCard";
import { Reveal, RevealGroup } from "../components/Reveal"; // adjust path if needed
import { getCategories, getProductsPaginated, resolveImageUrl } from "../utils/api";

const PAGE_SIZE = 100;
const GREEN = "#1f4a34";
const FALLBACK_CATEGORY_IMAGE =
  "https://images.unsplash.com/photo-1545241047-6083a3684587?auto=format&fit=crop&w=800&q=80";

const GRID =
  "grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 sm:gap-y-10 lg:grid-cols-4";

function getCategoryTitle(category, slug) {
  return (
    category?.name ||
    slug
      ?.split("-")
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ") ||
    "Plant Collection"
  );
}

export default function ProductCategoryPage({ category }) {
  const { slug, categoryName } = useParams();
  const targetCategory = slug || category?.slug || categoryName;

  const [products, setProducts] = useState([]);
  const [categoryInfo, setCategoryInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setDescriptionExpanded(false);

    async function loadCategoryData() {
      setLoading(true);
      setLoadError("");
      try {
        const categories = await getCategories();
        const normalizedTarget = targetCategory?.trim().toLowerCase();
        const foundCategory = categories.find(
          (item) =>
            item.slug?.toLowerCase() === normalizedTarget ||
            item.name?.trim().toLowerCase() === normalizedTarget ||
            item._id === targetCategory
        );
        const resolvedCategory = foundCategory || null;

        if (cancelled) return;
        setCategoryInfo(resolvedCategory);

        if (!foundCategory?._id) {
          setProducts([]);
          return;
        }

        const firstPage = await getProductsPaginated({
          categoryId: foundCategory._id,
          page: 1,
          limit: PAGE_SIZE,
        });
        const pageCount = Math.ceil(firstPage.total / (firstPage.limit || PAGE_SIZE));
        const remainingPages = await Promise.all(
          Array.from({ length: Math.max(0, pageCount - 1) }, (_, index) =>
            getProductsPaginated({
              categoryId: foundCategory._id,
              page: index + 2,
              limit: PAGE_SIZE,
            })
          )
        );

        if (cancelled) return;
        setProducts([
          ...firstPage.items,
          ...remainingPages.flatMap((page) => page.items),
        ]);
      } catch (error) {
        if (cancelled) return;
        setLoadError(error.message || "Unable to load this category. Please try again.");
        setProducts([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCategoryData();
    return () => {
      cancelled = true;
    };
  }, [targetCategory, category]);

  const info = categoryInfo || category;
  const categoryTitle = getCategoryTitle(info, targetCategory);
  // `image` is the field the homepage category cards use, so it is checked as well
  const categoryImage = info?.imageUrl || info?.coverImage || info?.image;
  const heroImage = categoryImage || FALLBACK_CATEGORY_IMAGE;
  const description =
    info?.description ||
    `Explore our ${categoryTitle.toLowerCase()} collection, selected to bring more life and greenery into your space.`;
  const descriptionWords = description.trim().split(/\s+/).filter(Boolean);
  const hasLongDescription = descriptionWords.length > 50;
  const visibleDescription =
    hasLongDescription && !descriptionExpanded
      ? `${descriptionWords.slice(0, 50).join(" ")}…`
      : description;
  const configuredGalleryImages = Array.isArray(info?.galleryUrls)
    ? info.galleryUrls.filter((url) => typeof url === "string" && url.trim())
    : [];
  const galleryImages = configuredGalleryImages.length
    ? configuredGalleryImages
    : [categoryImage || FALLBACK_CATEGORY_IMAGE];
  const countLabel = `${products.length} ${products.length === 1 ? "plant" : "plants"}`;
  console.log(products)
  return (
    <div className="min-h-screen overflow-hidden bg-cream pb-20 text-slate-800 sm:pb-28">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-8 sm:py-12">
        <Link
          to="/products"
          className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-[#1f4a34] transition hover:gap-3"
        >
          <ArrowLeft className="h-4 w-4" /> All plants
        </Link>

        <Reveal className="space-y-6 sm:space-y-8">
          <div className="space-y-3 sm:space-y-4">
            <p
              style={{ color: GREEN }}
              className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] sm:text-sm"
            >
              <Leaf className="h-4 w-4" />
              Botanical collection
            </p>
            <h1
              style={{ color: GREEN }}
              className="serif-font text-4xl font-medium leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl"
            >
              {categoryTitle}
            </h1>
            {products.length > 0 && (
              <span className="inline-block rounded-full bg-emerald-100 px-4 py-1.5 text-sm font-semibold text-[#1f4a34]">
                {countLabel} in this collection
              </span>
            )}
          </div>

          <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-emerald-100/60 shadow-lg shadow-emerald-950/10 sm:aspect-[2/1] lg:aspect-[2.4/1]">
            <img
              src={resolveImageUrl(heroImage)}
              alt={`${categoryTitle} collection`}
              fetchPriority="high"
              className="h-full w-full object-cover transition-transform duration-[1400ms] ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/25 to-transparent"
            />
          </div>

          <div className="mx-auto max-w-5xl text-center">
            <p className="text-base leading-relaxed text-stone-600 sm:text-lg">
              {visibleDescription}
            </p>
            {hasLongDescription && (
              <button
                type="button"
                aria-expanded={descriptionExpanded}
                onClick={() => setDescriptionExpanded((expanded) => !expanded)}
                className="mt-2 text-sm font-semibold text-[#1f4a34] underline underline-offset-4 hover:text-emerald-700"
              >
                {descriptionExpanded ? "Read less" : "Read more"}
              </button>
            )}
          </div>
        </Reveal>

        <section className="mt-12 sm:mt-16" aria-label={`${categoryTitle} gallery`}>
          <div className="mb-5 border-b border-stone-300/80 pb-4">
            <h2
              style={{ color: GREEN }}
              className="serif-font text-2xl font-semibold sm:text-3xl"
            >
              {categoryTitle} Gallery
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {galleryImages.map((url, index) => (
              <div
                key={`${url}-${index}`}
                className="aspect-square overflow-hidden rounded-xl bg-emerald-100/60"
              >
                <img
                  src={resolveImageUrl(url)}
                  alt={`${categoryTitle} gallery ${index + 1}`}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
            ))}
          </div>
        </section>

        {/* Products */}
        <div className="mt-12 sm:mt-16">
          {loading ? (
            <div className={GRID}>
              {[1, 2, 3, 4].map((item) => (
                <div key={item} className="animate-pulse">
                  <div className="aspect-[8/9] rounded-md bg-stone-200/60" />
                  <div className="mt-4 h-5 w-3/4 rounded bg-stone-200/60" />
                  <div className="mt-2 h-4 w-1/2 rounded bg-stone-200/60" />
                </div>
              ))}
            </div>
          ) : loadError ? (
            <div
              role="alert"
              className="border-y border-rose-200 py-8 text-center text-sm text-rose-700"
            >
              {loadError}
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="mb-6 flex items-end justify-between gap-4 border-b border-stone-300/80 pb-4 sm:mb-8">
                <h2
                  style={{ color: GREEN }}
                  className="serif-font text-2xl font-semibold sm:text-3xl"
                >
                  Shop the collection
                </h2>
                <span className="text-sm text-stone-500">{countLabel}</span>
              </div>

              <RevealGroup stagger={0.07} className={GRID}>
                {products.map((product) => (
                  <Reveal key={product._id} effect="card" className="h-full">
                    <PlantCard product={product} variant="minimal" />
                  </Reveal>
                ))}
              </RevealGroup>
            </>
          ) : (
            <div className="border-y border-stone-300/80 py-12 text-center">
              <p className="serif-font text-2xl font-semibold text-[#1f4a34]">
                {categoryInfo
                  ? "This collection is growing."
                  : "We couldn't find this collection."}
              </p>
              <p className="mt-2 text-sm text-stone-600">
                {categoryInfo
                  ? "There are no products in this category just yet. Check back soon or browse all plants."
                  : "Browse all plants to discover the full collection."}
              </p>
              <Link
                to="/products"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#1f4a34] underline underline-offset-4"
              >
                Browse all plants <ArrowLeft className="h-4 w-4 rotate-180" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}