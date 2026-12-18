import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { UploadCloud, Save, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { materialService } from '../services/materialService';
import { getErrorMessage } from '../services/api';
import { MATERIAL_CATEGORIES, CONDITION_GRADES, MATERIAL_UNITS, PROHIBITED_TERMS } from '../utils/constants';

export default function AddMaterialPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    category: 'WOOD',
    description: '',
    composition: '',
    dimensions: '',
    quantity: '',
    unit: 'kg',
    conditionGrade: 'NEW_SURPLUS',
    location: '',
    city: '',
    areaCode: '',
    availabilityStart: '',
    availabilityEnd: '',
    pickupTerms: '',
    imageUrlsText: '',
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    materialService
      .getById(id)
      .then(({ data: m }) => {
        setForm({
          title: m.title || '',
          category: m.category || 'WOOD',
          description: m.description || '',
          composition: m.composition || '',
          dimensions: m.dimensions || '',
          quantity: m.quantity || '',
          unit: m.unit || 'kg',
          conditionGrade: m.conditionGrade || 'GOOD',
          location: m.location || '',
          city: m.city || '',
          areaCode: m.areaCode || '',
          availabilityStart: m.availabilityStart || '',
          availabilityEnd: m.availabilityEnd || '',
          pickupTerms: m.pickupTerms || '',
          imageUrlsText: (m.images || []).map((img) => img.fileUrl).join('\n'),
        });
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [id, isEdit]);

  const update = (field) => (e) => setForm({ ...form, [field]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const combined = `${form.title} ${form.description} ${form.composition}`.toLowerCase();
    const matchedBad = PROHIBITED_TERMS.find((term) => combined.includes(term));
    if (matchedBad) {
      setError(`Prohibited or hazardous materials are not permitted on MATLOOP (matched: "${matchedBad}").`);
      return;
    }

    setSaving(true);
    try {
      const imageUrls = form.imageUrlsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title: form.title,
        category: form.category,
        description: form.description,
        composition: form.composition,
        dimensions: form.dimensions || null,
        quantity: Number(form.quantity),
        unit: form.unit,
        conditionGrade: form.conditionGrade,
        location: form.location,
        city: form.city || null,
        areaCode: form.areaCode || null,
        availabilityStart: form.availabilityStart || null,
        availabilityEnd: form.availabilityEnd || null,
        pickupTerms: form.pickupTerms,
        imageUrls,
      };

      const saved = isEdit
        ? await materialService.update(id, payload)
        : await materialService.create(payload);

      if (selectedFiles.length > 0) {
        await materialService.uploadImages(saved.id, selectedFiles);
      }
      navigate(`/materials/${saved.id}`);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title={isEdit ? 'Edit Material Listing' : 'Create Material Listing'}
      subtitle="Specify composition, condition grade, quantity, and pickup requirements"
    >
      <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
        <ShieldAlert size={17} className="shrink-0" />
        <span>
          Compliance Policy: Hazardous, toxic, asbestos, biohazard, radioactive, or legally controlled materials are strictly rejected.
        </span>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E2E4DE] bg-white p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Listing Title *</label>
            <input
              value={form.title}
              onChange={update('title')}
              placeholder="e.g. Kiln-Dried Birch Plywood Offcuts"
              required
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Category *</label>
            <select
              value={form.category}
              onChange={update('category')}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white"
            >
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Detailed Description *</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={update('description')}
            placeholder="Describe origin, storage state, packaging, and reuse suitability..."
            required
            className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Material Composition *</label>
            <input
              value={form.composition}
              onChange={update('composition')}
              placeholder="e.g. 6082-T6 Structural Aluminum Alloy"
              required
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Dimensions / Size</label>
            <input
              value={form.dimensions}
              onChange={update('dimensions')}
              placeholder="e.g. 1200mm x 600mm x 18mm"
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Quantity (positive) *</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.quantity}
              onChange={update('quantity')}
              required
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Unit *</label>
            <select
              value={form.unit}
              onChange={update('unit')}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white"
            >
              {MATERIAL_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Condition Grade *</label>
            <select
              value={form.conditionGrade}
              onChange={update('conditionGrade')}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm bg-white"
            >
              {CONDITION_GRADES.map((g) => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Pickup Address / Dock *</label>
            <input
              value={form.location}
              onChange={update('location')}
              placeholder="e.g. Peenya Phase II, Dock 4"
              required
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">City</label>
            <input
              value={form.city}
              onChange={update('city')}
              placeholder="e.g. Bengaluru"
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Area Code</label>
            <input
              value={form.areaCode}
              onChange={update('areaCode')}
              placeholder="e.g. 560058"
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">Availability Start</label>
            <input
              type="date"
              value={form.availabilityStart}
              onChange={update('availabilityStart')}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Availability End</label>
            <input
              type="date"
              value={form.availabilityEnd}
              onChange={update('availabilityEnd')}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">Pickup &amp; Loading Terms *</label>
          <textarea
            rows={2}
            value={form.pickupTerms}
            onChange={update('pickupTerms')}
            placeholder="e.g. Forklift loading available Mon-Sat 09:00-17:00."
            required
            className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold mb-1">
              <UploadCloud size={14} /> Upload Material Photos
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-xs"
            />
            {selectedFiles.length > 0 && (
              <span className="text-xs text-[#16A34A]">{selectedFiles.length} file(s) ready</span>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Or Image URLs (one per line)</label>
            <textarea
              rows={2}
              value={form.imageUrlsText}
              onChange={update('imageUrlsText')}
              placeholder="Optional existing image URLs"
              className="w-full rounded-lg border border-[#D4D7D1] px-3 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" size="md" onClick={() => navigate('/listings/manage')}>
            Cancel
          </Button>
          <Button type="submit" variant="dark" size="md" disabled={saving}>
            <Save size={15} /> {saving ? 'Saving...' : isEdit ? 'Update Listing' : 'Publish Listing'}
          </Button>
        </div>
      </form>
    </DashboardLayout>
  );
}
