import React, { useState, useEffect } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import { ArrowLeft, Plus, Save, Trash2 } from "lucide-react";
import { createCategoryApi, updateCategoryApi, getAdminCategoriesApi } from "../utils/adminApi";

export default function CategoryForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [galleryUrls, setGalleryUrls] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setImage(null);
    if (isEdit) {
      getAdminCategoriesApi().then((cats) => {
        const found = cats.find((c) => c._id === id);
        if (found) {
          setName(found.name || "");
          setDescription(found.description || "");
          setImagePreview(found.imageUrl || found.image || "");
          setGalleryUrls(Array.isArray(found.galleryUrls) ? found.galleryUrls : []);
        }
      });
    }
  }, [id, isEdit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      if (isEdit) {
        if (image) {
          const payload = new FormData();
          payload.append("name", name);
          payload.append("description", description);
          payload.append("galleryUrls", JSON.stringify(galleryUrls));
          payload.append("image", image);
          await updateCategoryApi(id, payload);
        } else {
          await updateCategoryApi(id, { name, description, galleryUrls });
        }
      } else {
        const payload = new FormData();
        payload.append("name", name);
        payload.append("description", description);
        payload.append("galleryUrls", JSON.stringify(galleryUrls));
        if (image) payload.append("image", image);
        await createCategoryApi(payload);
      }
      setSubmitting(false);
      navigate("/categories");
    } catch (e) {
      setSubmitting(false);
      setError(e.message || "Unable to save the category.");
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link to="/categories" className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline">
        <ArrowLeft className="w-4 h-4" /> Back to Categories
      </Link>

      <h1 className="serif-font text-2xl font-bold text-slate-900">
        {isEdit ? "Edit Category" : "Add New Category"}
      </h1>

      {error && (
        <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-800 text-xs p-4 rounded-2xl">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-3xl p-8 border border-slate-200/80 shadow-sm space-y-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Category Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Terracotta Planters"
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Category Image</label>
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0] || null;
              setImage(file);
              if (file) setImagePreview(URL.createObjectURL(file));
            }}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
          />
          {imagePreview && (
            <img src={imagePreview} alt="Category preview" className="mt-3 h-24 w-24 rounded-xl object-cover" />
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Category overview and features..."
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-800 focus:outline-none focus:border-emerald-600"
          />
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <label className="block text-xs font-bold text-slate-700">Category Gallery URLs</label>
            <button
              type="button"
              onClick={() => setGalleryUrls((urls) => [...urls, ""])}
              className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50"
            >
              <Plus className="h-3.5 w-3.5" /> Add URL
            </button>
          </div>
          {galleryUrls.length === 0 ? (
            <p className="text-xs text-slate-500">No gallery images added. The storefront will use the category image as a fallback.</p>
          ) : (
            <div className="space-y-2">
              {galleryUrls.map((url, index) => (
                <div key={index} className="flex gap-2">
                  <input
                    type="url"
                    value={url}
                    onChange={(e) =>
                      setGalleryUrls((urls) =>
                        urls.map((current, currentIndex) =>
                          currentIndex === index ? e.target.value : current
                        )
                      )
                    }
                    placeholder="https://example.com/category-image.jpg"
                    className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 focus:border-emerald-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`Remove gallery URL ${index + 1}`}
                    onClick={() =>
                      setGalleryUrls((urls) => urls.filter((_, currentIndex) => currentIndex !== index))
                    }
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
          {galleryUrls.some((url) => url.trim()) && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {galleryUrls.filter((url) => url.trim()).map((url, index) => (
                <img
                  key={`${url}-${index}`}
                  src={url}
                  alt={`Gallery preview ${index + 1}`}
                  className="aspect-square w-full rounded-xl bg-slate-100 object-cover"
                />
              ))}
            </div>
          )}
        </div>

        <div className="pt-2 flex justify-end gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="bg-emerald-800 text-white font-bold text-xs px-6 py-2.5 rounded-xl hover:bg-emerald-900 flex items-center gap-2"
          >
            <Save className="w-4 h-4" /> {submitting ? "Saving..." : "Save Category"}
          </button>
        </div>
      </form>
    </div>
  );
}
