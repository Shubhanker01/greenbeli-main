import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getBannersApi, resolveImageUrl } from "../utils/api";

const AUTO_SCROLL_INTERVAL_MS = 4500;

export default function BannerScroller() {
  const [banners, setBanners] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBanners() {
      try {
        const data = await getBannersApi(controller.signal);
        const list = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
            ? data.items
            : [];
        const slides = list.flatMap((item) => {
          if (!item) return [];
          const urls = Array.isArray(item.imageSrc)
            ? item.imageSrc
            : item.imageSrc
              ? [item.imageSrc]
              : [];
          return urls
            .map((url) => (typeof url === "string" ? url.trim() : ""))
            .filter(Boolean)
            .map((url, idx) => ({
              _id: item._id ? `${item._id}-${idx}` : undefined,
              imageSrc: url,
              altTitle: item.altTitle || "Nursery banner",
            }));
        });
        setBanners(slides);
      } catch (err) {
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          console.error("Failed to fetch banners:", err);
        }
      }
    }

    loadBanners();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (banners.length <= 1 || isPaused) return undefined;

    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % banners.length);
    }, AUTO_SCROLL_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [banners.length, isPaused]);

  if (banners.length === 0) {
    return <div />;
  }

  const safeIndex = activeIndex % banners.length;

  const goToPrevious = () => {
    setActiveIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  const goToNext = () => {
    setActiveIndex((prev) => (prev + 1) % banners.length);
  };

  return (
    <section
      aria-label="Promotional banners"
      className="relative mx-auto w-full max-w-7xl px-4 pt-4 sm:px-8 sm:pt-6"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
    >
      <div className="relative overflow-hidden rounded-xl shadow-md shadow-stone-900/10">
        <div
          className="flex transition-transform duration-700 ease-in-out motion-reduce:transition-none"
          style={{ transform: `translateX(-${safeIndex * 100}%)` }}
        >
          {banners.map((banner, index) => (
            <div
              key={banner._id || `${banner.imageSrc}-${index}`}
              className="w-full shrink-0"
            >
              <img
                src={resolveImageUrl(banner.imageSrc)}
                alt={banner.altTitle || "Nursery banner"}
                loading={index === 0 ? "eager" : "lazy"}
                className="h-44 w-full object-cover sm:h-64 md:h-80 lg:h-96"
              />
            </div>
          ))}
        </div>

        {banners.length > 1 && (
          <>
            <button
              type="button"
              onClick={goToPrevious}
              aria-label="Previous banner"
              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-stone-800 shadow-sm backdrop-blur-sm transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={goToNext}
              aria-label="Next banner"
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/80 p-2 text-stone-800 shadow-sm backdrop-blur-sm transition hover:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 backdrop-blur-sm">
              {banners.map((banner, index) => (
                <button
                  key={banner._id || index}
                  type="button"
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Go to banner ${index + 1}`}
                  aria-current={index === safeIndex ? "true" : undefined}
                  className={`h-2 rounded-full transition-all ${
                    index === safeIndex
                      ? "w-6 bg-white"
                      : "w-2 bg-white/60 hover:bg-white/85"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
