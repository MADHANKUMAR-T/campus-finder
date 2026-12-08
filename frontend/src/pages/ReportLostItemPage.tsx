import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, CheckCircle2, ImagePlus, X, AlertCircle, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../lib/constants';
import { LostItem, SmartMatch } from '../types';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { SmartMatchesPanel } from '../components/SmartMatchesPanel';

export function ReportLostItemPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [description, setDescription] = useState('');
  const [locationLost, setLocationLost] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [dateLost, setDateLost] = useState(() => new Date().toISOString().split('T')[0]);
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [preferredMethod, setPreferredMethod] = useState<'both' | 'email' | 'phone'>('both');
  const [images, setImages] = useState<{ file: File; previewUrl: string }[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedItem, setSubmittedItem] = useState<LostItem | null>(null);
  const [matches, setMatches] = useState<SmartMatch[]>([]);

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const mapped = files.map((file) => ({ file, previewUrl: URL.createObjectURL(file) }));
    setImages((prev) => [...prev, ...mapped].slice(0, 4));
    e.target.value = '';
  };

  const removeImage = (idx: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[idx].previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (itemName.trim().length < 2) {
      setError('Item name is required.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('itemName', itemName.trim());
      formData.append('category', category);
      formData.append('description', description.trim());
      formData.append('locationLost', locationLost);
      formData.append('dateLost', dateLost);
      formData.append(
        'contactInfo',
        JSON.stringify({
          email: contactEmail.trim(),
          phone: contactPhone.trim(),
          preferredMethod,
        })
      );
      images.forEach((img) => formData.append('images', img.file));

      const data = await apiRequest<{ item: LostItem; matches: SmartMatch[] }>('/lost-items', {
        method: 'POST',
        body: formData,
      });

      setSubmittedItem(data.item);
      setMatches(data.matches || []);
      showToast({
        type: 'success',
        title: 'Lost item report submitted!',
        message:
          data.matches?.length > 0
            ? `We found ${data.matches.length} potential matching found item(s).`
            : 'We will notify you if a matching item is uploaded.',
      });
    } catch (err: any) {
      setError(err.message || 'Could not submit lost item report.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedItem) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="cf-card border-emerald-200 p-8 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
            Lost Item Report Published
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your report for <strong>{submittedItem.itemName}</strong> is now live on Campus Finder.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to={`/lost-items/${submittedItem.id}`} className="cf-btn-primary">
              View Your Report
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/found-items" className="cf-btn-secondary">
              Browse All Found Items
            </Link>
            <Link to="/dashboard" className="cf-btn-secondary">
              Go to Dashboard
            </Link>
          </div>
        </div>

        <SmartMatchesPanel matches={matches} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
          Smart Match Enabled
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Report Lost Item</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          As soon as you submit, Campus Finder automatically compares your report against recently
          found items on campus.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="cf-card p-6 sm:p-8 space-y-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="lost-item-name" className="cf-label">
              Item Name *
            </label>
            <input
              id="lost-item-name"
              type="text"
              required
              value={itemName}
              onChange={(e) => setItemName(e.target.value)}
              placeholder="e.g., Silver MacBook Air Charger"
              className="cf-input"
            />
          </div>

          <div>
            <label htmlFor="lost-category" className="cf-label">
              Category *
            </label>
            <select
              id="lost-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="cf-input"
            >
              {ITEM_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="lost-description" className="cf-label">
            Description *
          </label>
          <textarea
            id="lost-description"
            required
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Include color, brand, unique marks, stickers, or where you last saw it..."
            className="cf-input"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="lost-location" className="cf-label">
              Location Lost *
            </label>
            <select
              id="lost-location"
              value={locationLost}
              onChange={(e) => setLocationLost(e.target.value)}
              className="cf-input"
            >
              {CAMPUS_LOCATIONS.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="lost-date" className="cf-label">
              Date Lost *
            </label>
            <input
              id="lost-date"
              type="date"
              required
              max={new Date().toISOString().split('T')[0]}
              value={dateLost}
              onChange={(e) => setDateLost(e.target.value)}
              className="cf-input"
            />
          </div>
        </div>

        <div>
          <label className="cf-label">Attach Reference Image(s) (Optional)</label>
          <label className="flex w-fit cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-700 hover:border-blue-400 transition">
            <ImagePlus className="h-4 w-4 text-blue-600" />
            <span>Upload Image</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              className="hidden"
              onChange={handleImageSelect}
            />
          </label>

          {images.length > 0 && (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {images.map((img, idx) => (
                <div
                  key={img.previewUrl}
                  className="relative aspect-square overflow-hidden rounded-xl border border-slate-200"
                >
                  <img
                    src={img.previewUrl}
                    alt={`Reference ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white"
                    aria-label="Remove image"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-slate-100 pt-5">
          <h2 className="font-display text-base font-bold text-slate-900">Contact Information</h2>
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="lost-email" className="cf-label">
                Email *
              </label>
              <input
                id="lost-email"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="cf-input"
              />
            </div>
            <div>
              <label htmlFor="lost-phone" className="cf-label">
                Phone Number
              </label>
              <input
                id="lost-phone"
                type="tel"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="cf-input"
              />
            </div>
            <div>
              <label htmlFor="lost-preferred" className="cf-label">
                Preferred Contact
              </label>
              <select
                id="lost-preferred"
                value={preferredMethod}
                onChange={(e) => setPreferredMethod(e.target.value as 'both' | 'email' | 'phone')}
                className="cf-input"
              >
                <option value="both">Email &amp; Phone</option>
                <option value="email">Email Only</option>
                <option value="phone">Phone Only</option>
              </select>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button type="submit" disabled={submitting} className="cf-btn-primary px-6 py-3">
            <PlusCircle className="h-4 w-4" />
            {submitting ? 'Submitting Report...' : 'Submit Lost Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
