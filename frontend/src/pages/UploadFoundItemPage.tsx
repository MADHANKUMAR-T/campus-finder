import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload, ShieldCheck, X, ImagePlus, Lock, AlertCircle } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES } from '../lib/constants';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

interface ImagePreview {
  file: File;
  previewUrl: string;
}

export function UploadFoundItemPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [itemName, setItemName] = useState('');
  const [category, setCategory] = useState<string>(ITEM_CATEGORIES[0]);
  const [publicDescription, setPublicDescription] = useState('');
  const [additionalDetails, setAdditionalDetails] = useState('');
  const [approximateLocation, setApproximateLocation] = useState<string>(CAMPUS_LOCATIONS[0]);
  const [exactLocation, setExactLocation] = useState('');
  const [dateFound, setDateFound] = useState(() => new Date().toISOString().split('T')[0]);
  const [finderName, setFinderName] = useState(user?.name || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');

  const [publicImages, setPublicImages] = useState<ImagePreview[]>([]);
  const [privateImages, setPrivateImages] = useState<ImagePreview[]>([]);

  const [questions, setQuestions] = useState([
    { prompt: 'What is the color of the item?', answer: '' },
    { prompt: 'What brand is the item?', answer: '' },
    { prompt: 'What distinguishing feature does the item have?', answer: '' },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleImageSelect = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'public' | 'private',
    maxCount: number
  ) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const mapped = files.map((file) => ({
      file,
      previewUrl: URL.createObjectURL(file),
    }));

    if (target === 'public') {
      setPublicImages((prev) => [...prev, ...mapped].slice(0, maxCount));
    } else {
      setPrivateImages((prev) => [...prev, ...mapped].slice(0, maxCount));
    }
    e.target.value = '';
  };

  const removeImage = (index: number, target: 'public' | 'private') => {
    if (target === 'public') {
      setPublicImages((prev) => {
        URL.revokeObjectURL(prev[index].previewUrl);
        return prev.filter((_, i) => i !== index);
      });
    } else {
      setPrivateImages((prev) => {
        URL.revokeObjectURL(prev[index].previewUrl);
        return prev.filter((_, i) => i !== index);
      });
    }
  };

  const updateQuestion = (index: number, field: 'prompt' | 'answer', value: string) => {
    setQuestions((prev) => prev.map((q, i) => (i === index ? { ...q, [field]: value } : q)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (itemName.trim().length < 2) {
      setError('Please provide an item name.');
      return;
    }
    if (publicDescription.trim().length < 10) {
      setError('Please provide a description of at least 10 characters.');
      return;
    }
    for (let i = 0; i < 3; i += 1) {
      if (questions[i].prompt.trim().length < 5 || !questions[i].answer.trim()) {
        setError(`Verification Question ${i + 1} needs both a question and a clear answer.`);
        return;
      }
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('itemName', itemName.trim());
      formData.append('category', category);
      formData.append('publicDescription', publicDescription.trim());
      formData.append('additionalDetails', additionalDetails.trim());
      formData.append('approximateLocation', approximateLocation);
      formData.append('exactLocation', exactLocation.trim());
      formData.append('dateFound', dateFound);
      formData.append('finderName', finderName.trim());
      formData.append('contactPhone', contactPhone.trim());
      formData.append('contactEmail', contactEmail.trim());
      formData.append('verificationQuestions', JSON.stringify(questions));

      publicImages.forEach((img) => formData.append('publicImages', img.file));
      privateImages.forEach((img) => formData.append('privateImages', img.file));

      const data = await apiRequest<{ item: { id: string } }>('/found-items', {
        method: 'POST',
        body: formData,
      });

      showToast({
        type: 'success',
        title: 'Found item uploaded!',
        message: 'Verification answers are hashed and your contact details remain private.',
      });
      navigate(`/found-items/${data.item.id}`);
    } catch (err: any) {
      setError(err.message || 'Could not upload found item.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
          Help a Fellow Campus Member
        </span>
        <h1 className="mt-1 font-display text-3xl font-bold text-slate-900">Upload Found Item</h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Your contact details stay hidden until the rightful owner correctly answers all three
          verification questions.
        </p>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Item Information */}
        <section className="cf-card p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-lg font-bold text-slate-900">1. Item Details</h2>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="itemName" className="cf-label">
                Item Name *
              </label>
              <input
                id="itemName"
                type="text"
                required
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
                placeholder="e.g., Wireless Headphones, Hydro Flask"
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="category" className="cf-label">
                Category *
              </label>
              <select
                id="category"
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
            <label htmlFor="publicDescription" className="cf-label">
              Public Item Description *
            </label>
            <textarea
              id="publicDescription"
              required
              rows={3}
              value={publicDescription}
              onChange={(e) => setPublicDescription(e.target.value)}
              placeholder="Describe the item generally without giving away secret identifying clues (save those for your verification questions)..."
              className="cf-input"
            />
          </div>

          <div>
            <label htmlFor="additionalDetails" className="cf-label">
              Private Identifying Details (Hidden Until Verified)
            </label>
            <textarea
              id="additionalDetails"
              rows={2}
              value={additionalDetails}
              onChange={(e) => setAdditionalDetails(e.target.value)}
              placeholder="Optional pickup notes, locker details, or extra identifying info revealed only after verification..."
              className="cf-input"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="approximateLocation" className="cf-label">
                Location Found *
              </label>
              <select
                id="approximateLocation"
                value={approximateLocation}
                onChange={(e) => setApproximateLocation(e.target.value)}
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
              <label htmlFor="exactLocation" className="cf-label">
                Exact Spot (Private)
              </label>
              <input
                id="exactLocation"
                type="text"
                value={exactLocation}
                onChange={(e) => setExactLocation(e.target.value)}
                placeholder="e.g., 3rd Floor Table 12"
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="dateFound" className="cf-label">
                Date Found *
              </label>
              <input
                id="dateFound"
                type="date"
                required
                max={new Date().toISOString().split('T')[0]}
                value={dateFound}
                onChange={(e) => setDateFound(e.target.value)}
                className="cf-input"
              />
            </div>
          </div>

          {/* Public Images Upload */}
          <div>
            <label className="cf-label">Upload Item Images (Up to 4 — JPEG, PNG, WEBP)</label>
            <div className="mt-1 flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-700 hover:border-blue-400 hover:bg-blue-50/50 transition">
                <ImagePlus className="h-5 w-5 text-blue-600" />
                <span>Choose Images</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handleImageSelect(e, 'public', 4)}
                />
              </label>
              <span className="text-xs text-slate-500">Max 5 MB per image.</span>
            </div>

            {publicImages.length > 0 && (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {publicImages.map((img, idx) => (
                  <div
                    key={img.previewUrl}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={img.previewUrl}
                      alt={`Preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx, 'public')}
                      className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600 transition"
                      aria-label="Remove image"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Private Images */}
          <div>
            <label className="cf-label">
              Private Verification Photos (Optional, Hidden Until Verified)
            </label>
            <div className="mt-1 flex flex-wrap items-center gap-4">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-700 hover:border-blue-400 transition">
                <Lock className="h-4 w-4 text-slate-500" />
                <span>Add Private Photo (up to 2)</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => handleImageSelect(e, 'private', 2)}
                />
              </label>
            </div>
            {privateImages.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {privateImages.map((img, idx) => (
                  <div
                    key={img.previewUrl}
                    className="relative aspect-square overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                  >
                    <img
                      src={img.previewUrl}
                      alt={`Private preview ${idx + 1}`}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(idx, 'private')}
                      className="absolute right-1.5 top-1.5 rounded-full bg-slate-900/75 p-1 text-white hover:bg-rose-600"
                      aria-label="Remove private image"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Three Verification Questions */}
        <section className="cf-card p-6 sm:p-8 space-y-5 border-blue-200/80">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                2. Three Verification Questions *
              </h2>
              <p className="text-xs text-slate-600">
                Customize all three questions and enter short, clear expected answers. Answers are
                case-insensitive, normalized, and securely hashed on the server—never exposed
                publicly.
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {questions.map((q, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div>
                  <label htmlFor={`q-prompt-${idx}`} className="cf-label">
                    Question {idx + 1} *
                  </label>
                  <input
                    id={`q-prompt-${idx}`}
                    type="text"
                    required
                    value={q.prompt}
                    onChange={(e) => updateQuestion(idx, 'prompt', e.target.value)}
                    className="cf-input"
                    placeholder={`Enter custom verification question ${idx + 1}`}
                  />
                </div>
                <div>
                  <label htmlFor={`q-answer-${idx}`} className="cf-label">
                    Expected Answer {idx + 1} (Private &amp; Hashed) *
                  </label>
                  <input
                    id={`q-answer-${idx}`}
                    type="text"
                    required
                    value={q.answer}
                    onChange={(e) => updateQuestion(idx, 'answer', e.target.value)}
                    className="cf-input"
                    placeholder="Keep it concise (e.g., black, sony, blue star sticker)"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Finder Private Contact Information */}
        <section className="cf-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900">
              3. Finder Contact Information (Private)
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
              <Lock className="h-3 w-3" />
              Hidden until verified
            </span>
          </div>

          <div className="grid gap-5 sm:grid-cols-3">
            <div>
              <label htmlFor="finderName" className="cf-label">
                Finder Name *
              </label>
              <input
                id="finderName"
                type="text"
                required
                value={finderName}
                onChange={(e) => setFinderName(e.target.value)}
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="contactPhone" className="cf-label">
                Contact Phone Number *
              </label>
              <input
                id="contactPhone"
                type="tel"
                required
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                placeholder="+1 (555) 123-4567"
                className="cf-input"
              />
            </div>

            <div>
              <label htmlFor="contactEmail" className="cf-label">
                Contact Email *
              </label>
              <input
                id="contactEmail"
                type="email"
                required
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="cf-input"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-wrap justify-end gap-3">
          <button type="button" onClick={() => navigate(-1)} className="cf-btn-secondary">
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="cf-btn-primary px-7 py-3">
            <Upload className="h-4 w-4" />
            {submitting ? 'Uploading Found Item...' : 'Publish Found Item'}
          </button>
        </div>
      </form>
    </div>
  );
}
