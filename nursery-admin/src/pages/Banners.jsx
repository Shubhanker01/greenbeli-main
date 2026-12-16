import { useCallback, useEffect, useState } from "react";
import { LuPlus, LuImage, LuPencil, LuTrash2, LuLoader, LuX } from "react-icons/lu";
import api from "../lib/axios";
import FormModal, { Field, inputCls, errorMessage } from "../components/FormModal";

const BANNERS_URL = "/banners";

function toUrlArray(imageSrc) {
  if (Array.isArray(imageSrc)) {
    return imageSrc.map((u) => (typeof u === "string" ? u.trim() : "")).filter(Boolean);
  }
  if (typeof imageSrc === "string" && imageSrc.trim()) {
    return [imageSrc.trim()];
  }
  return [];
}

function BannerFormContent({ item, onClose, onSave }) {
  const isEdit = Boolean(item);
  const [altTitle, setAltTitle] = useState(() => item?.altTitle || "");
  const [urls, setUrls] = useState(() => {
    const initial = toUrlArray(item?.imageSrc);
    return initial.length > 0 ? initial : [""];
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const updateUrl = (index, value) => {
    setUrls((prev) => prev.map((u, i) => (i === index ? value : u)));
  };

  const addUrlField = () => {
    setUrls((prev) => [...prev, ""]);
  };

  const removeUrlField = (index) => {
    setUrls((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== index) : [""]));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;

    const cleanTitle = altTitle.trim();
    const cleanUrls = urls.map((u) => u.trim()).filter(Boolean);

    if (!cleanTitle) {
      setError("Alternate title is required.");
      return;
    }
    if (cleanUrls.length === 0) {
      setError("At least one image URL is required.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onSave({ altTitle: cleanTitle, imageSrc: cleanUrls }, item?._id);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <FormModal
      open
      title={isEdit ? "Edit Banner" : "Add Banner"}
      onClose={onClose}
      busy={saving}
    >
      <form onSubmit={handleSubmit} className="space-y-4 pt-2">
        <Field label="Alternate Title" required>
          <input
            className={inputCls}
            value={altTitle}
            onChange={(e) => setAltTitle(e.target.value)}
            placeholder="e.g. Monsoon Plant Sale"
            maxLength={200}
            autoFocus
          />
        </Field>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Banner Image URLs <span className="text-rose-500">*</span>
            </span>
            <button
              type="button"
              onClick={addUrlField}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 hover:bg-emerald-100"
            >
              <LuPlus /> Add URL
            </button>
          </div>

          <div className="space-y-2.5">
            {urls.map((url, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type="url"
                  className={inputCls}
                  value={url}
                  onChange={(e) => updateUrl(index, e.target.value)}
                  placeholder={`https://example.com/banner-${index + 1}.jpg`}
                />
                {urls.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeUrlField(index)}
                    aria-label={`Remove URL ${index + 1}`}
                    className="rounded-xl border border-slate-200 p-2.5 text-slate-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <LuX />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-70"
          >
            {saving && <LuLoader className="animate-spin" />}
            {saving ? "Saving..." : isEdit ? "Save Changes" : "Create Banner"}
          </button>
        </div>
      </form>
    </FormModal>
  );
}

function BannerFormModal({ open, item, ...props }) {
  return open ? <BannerFormContent key={item?._id || "new"} item={item} {...props} /> : null;
}

function BannerDeleteContent({ item, onClose, onDelete }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const confirm = async () => {
    if (!item || deleting) return;
    setDeleting(true);
    setError("");
    try {
      await onDelete(item._id);
      onClose();
    } catch (err) {
      setError(errorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <FormModal open title="Delete Banner" onClose={onClose} busy={deleting}>
      <div className="space-y-4 pt-2">
        <p className="text-sm text-slate-600">
          Are you sure you want to delete{" "}
          <span className="font-bold text-slate-800">{item?.altTitle || "this banner"}</span>?
          This action cannot be undone.
        </p>

        {error && (
          <p role="alert" className="text-sm text-rose-600">
            {error}
          </p>
        )}

        <div className="flex gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirm}
            disabled={deleting}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-bold text-white hover:bg-rose-700 disabled:opacity-70"
          >
            {deleting && <LuLoader className="animate-spin" />}
            {deleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </FormModal>
  );
}

function BannerDeleteModal({ item, ...props }) {
  return item ? <BannerDeleteContent key={item._id} item={item} {...props} /> : null;
}

const Banners = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get(BANNERS_URL);
      setItems(res.data?.items ?? []);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (payload, id) => {
    if (id) {
      const res = await api.put(`${BANNERS_URL}/${id}`, payload);
      setItems((prev) => prev.map((b) => (b._id === id ? res.data : b)));
    } else {
      const res = await api.post(BANNERS_URL, payload);
      setItems((prev) => [res.data, ...prev]);
    }
  };

  const handleDelete = async (id) => {
    await api.delete(`${BANNERS_URL}/${id}`);
    setItems((prev) => prev.filter((b) => b._id !== id));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-slate-800">Banners</h1>
        <button
          type="button"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
        >
          <LuPlus /> Add Banner
        </button>
      </div>

      {loading ? (
        <p className="py-16 text-center text-slate-400">Loading...</p>
      ) : error ? (
        <div className="py-16 text-center">
          <p className="text-rose-600">{error}</p>
          <button
            type="button"
            onClick={load}
            className="mt-3 text-sm font-bold text-emerald-700 hover:underline"
          >
            Try again
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
          <LuImage className="text-3xl" />
          <p>No banners</p>
        </div>
      ) : (
        <ul className="space-y-4">
          {items.map((banner) => {
            const bannerUrls = toUrlArray(banner.imageSrc);
            return (
              <li
                key={banner._id}
                className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm"
              >
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-800">{banner.altTitle}</h3>
                    <p className="text-xs font-medium text-slate-400">
                      {bannerUrls.length} {bannerUrls.length === 1 ? "image" : "images"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(banner);
                        setModalOpen(true);
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      <LuPencil /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleting(banner)}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-600 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
                    >
                      <LuTrash2 /> Delete
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {bannerUrls.map((url, idx) => (
                    <div
                      key={`${banner._id}-${idx}`}
                      className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50"
                    >
                      <img
                        src={url}
                        alt={banner.altTitle}
                        className="h-32 w-full object-cover"
                      />
                      <p className="truncate px-3 py-1.5 text-xs text-slate-500" title={url}>
                        {url}
                      </p>
                    </div>
                  ))}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <BannerFormModal
        open={modalOpen}
        item={editing}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSave={handleSave}
      />
      <BannerDeleteModal
        item={deleting}
        onClose={() => setDeleting(null)}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default Banners;
