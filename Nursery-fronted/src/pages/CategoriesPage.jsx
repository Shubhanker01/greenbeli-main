import { useEffect, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";
import { getCategories, resolveImageUrl } from "../utils/api";
import { Reveal, RevealGroup } from "../components/Reveal";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      try {
        const items = await getCategories();
        if (!cancelled) setCategories(items);
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError.message || "Unable to load categories. Please try again.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCategories();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-cream px-4 py-10 sm:px-8 sm:py-14">
      <div className="mx-auto max-w-7xl">
        <Reveal className="mb-8 max-w-3xl space-y-3 sm:mb-12">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-emerald-800 sm:text-sm">
            <Sparkles className="h-4 w-4" /> Nursery collections
          </p>
          <h1 className="serif-font text-3xl font-bold leading-tight text-[#1f4a34] sm:text-5xl">
            Explore Categories
          </h1>
          <p className="text-base leading-relaxed text-stone-600 sm:text-lg">
            Browse our collections and find the right plants and essentials for your space.
          </p>
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="animate-pulse">
                <div className="aspect-square rounded-xl bg-emerald-100/70" />
                <div className="mt-3 h-5 w-2/3 rounded bg-emerald-100/70" />
                <div className="mt-2 h-4 w-full rounded bg-emerald-100/70" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-center text-sm text-rose-700">
            {error}
          </div>
        ) : categories.length === 0 ? (
          <p className="py-12 text-center text-stone-600">No categories are available right now.</p>
        ) : (
          <RevealGroup className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {categories.map((category) => (
              <Reveal key={category._id || category.slug} effect="card" className="h-full">
                <Link
                  to={`/category/${category.slug || category._id}`}
                  className="group block h-full overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="aspect-square overflow-hidden bg-emerald-100/60">
                    <img
                      src={resolveImageUrl(category.imageUrl || category.image)}
                      alt={category.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-3 sm:p-5">
                    <h2 className="serif-font text-lg font-bold text-[#1f4a34] sm:text-xl">
                      {category.name}
                    </h2>
                    {category.description && (
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-600">
                        {category.description}
                      </p>
                    )}
                    <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                      Explore category
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </RevealGroup>
        )}
      </div>
    </div>
  );
}
