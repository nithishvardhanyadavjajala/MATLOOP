import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { UploadCloud, Save, ShieldAlert } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Button from '../components/Button';
import { TableSkeleton } from '../components/SkeletonLoader';
import { materialService } from '../services/materialService';
import { getErrorMessage } from '../services/api';
import { MATERIAL_CATEGORIES, CONDITION_GRADES, MATERIAL_UNITS, PROHIBITED_TERMS } from '../utils/constants';

export default function AddMaterialPage() {
  const { t } = useTranslation();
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
    pricingMode: 'FREE',
    unitPrice: '',
    currency: 'INR',
    latitude: '',
    longitude: '',
    approximateLocationOnly: true,
    imageUrlsText: '',
  });
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(Boolean(id));

  const inputClass =
    'w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-[#171B19] dark:text-[#F2F4EF] px-3 py-2 text-sm outline-none focus:border-[#234E4B] dark:focus:border-[#4D9185]';

  useEffect(() => {
    if (!isEdit) return;
    setLoadingInitial(true);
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
          pricingMode: m.pricingMode || 'FREE',
          unitPrice: m.unitPrice ?? '',
          currency: m.currency || 'INR',
          latitude: m.latitude ?? '',
          longitude: m.longitude ?? '',
          approximateLocationOnly: m.approximateLocationOnly ?? true,
          imageUrlsText: (m.images || []).map((img) => img.fileUrl).join('\n'),
        });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoadingInitial(false));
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
        latitude: form.latitude !== '' ? Number(form.latitude) : null,
        longitude: form.longitude !== '' ? Number(form.longitude) : null,
        availabilityStart: form.availabilityStart || null,
        availabilityEnd: form.availabilityEnd || null,
        pickupTerms: form.pickupTerms,
        pricingMode: form.pricingMode || 'FREE',
        unitPrice: form.pricingMode !== 'FREE' && form.unitPrice !== '' ? Number(form.unitPrice) : null,
        currency: form.currency || 'INR',
        approximateLocationOnly: Boolean(form.approximateLocationOnly),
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
      title={isEdit ? t('addMaterial.editTitle') : t('addMaterial.newTitle')}
      subtitle={isEdit ? t('addMaterial.editSubtitle') : t('addMaterial.newSubtitle')}
    >
      <div className="mb-5 rounded-xl border border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-900 dark:text-amber-100 flex items-center gap-2.5">
        <ShieldAlert size={17} className="shrink-0" />
        <span>
          {t('addMaterial.newSubtitle')}
        </span>
      </div>

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">{error}</div>
      )}

      {loadingInitial ? (
        <TableSkeleton rows={6} />
      ) : (
      <form onSubmit={handleSubmit} className="rounded-2xl border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#1B2520] p-6 sm:p-8 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.titleLabel')}</label>
            <input
              value={form.title}
              onChange={update('title')}
              placeholder={t('addMaterial.titlePlaceholder')}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.categoryLabel')}</label>
            <select
              value={form.category}
              onChange={update('category')}
              className={inputClass}
            >
              {MATERIAL_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {t(`categories.${c.value}`, { defaultValue: c.label })}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{t('addMaterial.descriptionLabel')} *</label>
          <textarea
            rows={3}
            value={form.description}
            onChange={update('description')}
            placeholder={t('addMaterial.descriptionPlaceholder')}
            required
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.compositionLabel')} *</label>
            <input
              value={form.composition}
              onChange={update('composition')}
              placeholder={t('addMaterial.compositionPlaceholder')}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.dimensionsLabel')} *</label>
            <input
              value={form.dimensions}
              onChange={update('dimensions')}
              placeholder={t('addMaterial.dimensionsPlaceholder')}
              required
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.quantityLabel')}</label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              value={form.quantity}
              onChange={update('quantity')}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.unitLabel')}</label>
            <select
              value={form.unit}
              onChange={update('unit')}
              className={inputClass}
            >
              {MATERIAL_UNITS.map((u) => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.conditionLabel')}</label>
            <select
              value={form.conditionGrade}
              onChange={update('conditionGrade')}
              className={inputClass}
            >
              {CONDITION_GRADES.map((g) => (
                <option key={g.value} value={g.value}>
                  {t(`statuses.${g.value}`, { defaultValue: g.label })}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.pickupAddressLabel')}</label>
            <input
              value={form.location}
              onChange={update('location')}
              placeholder={t('addMaterial.pickupAddressPlaceholder')}
              required
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.cityLabel')}</label>
            <input
              value={form.city}
              onChange={update('city')}
              placeholder={t('addMaterial.cityPlaceholder')}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('profile.serviceArea')}</label>
            <input
              value={form.areaCode}
              onChange={update('areaCode')}
              placeholder="e.g. 560058"
              className={inputClass}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-[#E2E3DC] dark:border-[#2D3932]">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.pricingModeLabel')}</label>
            <select
              value={form.pricingMode}
              onChange={update('pricingMode')}
              className={inputClass}
            >
              <option value="FREE">{t('common.free')}</option>
              <option value="FIXED">{t('common.fixedPrice')}</option>
              <option value="NEGOTIABLE">{t('common.negotiable')}</option>
            </select>
          </div>
          {form.pricingMode !== 'FREE' && (
            <>
              <div>
                <label className="block text-xs font-semibold mb-1">{t('addMaterial.priceLabel')} *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.unitPrice}
                  onChange={update('unitPrice')}
                  placeholder="e.g. 420.00"
                  className={inputClass}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Currency</label>
                <select
                  value={form.currency}
                  onChange={update('currency')}
                  className={inputClass}
                >
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
            </>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.latitudeLabel')}</label>
            <input
              type="number"
              step="any"
              value={form.latitude}
              onChange={update('latitude')}
              placeholder="e.g. 13.0285"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.longitudeLabel')}</label>
            <input
              type="number"
              step="any"
              value={form.longitude}
              onChange={update('longitude')}
              placeholder="e.g. 77.5197"
              className={inputClass}
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-[#171B19] dark:text-[#F2F4EF] pt-6 cursor-pointer">
            <input
              type="checkbox"
              checked={form.approximateLocationOnly}
              onChange={(e) => setForm({ ...form, approximateLocationOnly: e.target.checked })}
            />
            {t('addMaterial.approxLocation')}
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.availableFromLabel')}</label>
            <input
              type="date"
              value={form.availabilityStart}
              onChange={update('availabilityStart')}
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.availableUntilLabel')}</label>
            <input
              type="date"
              value={form.availabilityEnd}
              onChange={update('availabilityEnd')}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1">{t('addMaterial.pickupTermsLabel')} *</label>
          <textarea
            rows={2}
            value={form.pickupTerms}
            onChange={update('pickupTerms')}
            placeholder={t('addMaterial.pickupTermsPlaceholder')}
            required
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold mb-1">
              <UploadCloud size={14} /> {t('addMaterial.uploadPhotos')}
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
              className="w-full rounded-lg border border-[#E2E3DC] dark:border-[#2D3932] bg-white dark:bg-[#151D1A] text-xs px-3 py-2"
            />
            <span className="text-[11px] text-[#737B76] dark:text-[#A8B2AA] block mt-1">{t('addMaterial.uploadNote')}</span>
            {selectedFiles.length > 0 && (
              <span className="text-xs text-[#234E4B] dark:text-[#B5F36A] font-medium block mt-0.5">
                {t('addMaterial.selectedPhotos', { count: selectedFiles.length })}
              </span>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">{t('addMaterial.existingPhotos', { count: form.imageUrlsText ? form.imageUrlsText.split('\n').filter(Boolean).length : 0 })}</label>
            <textarea
              rows={2}
              value={form.imageUrlsText}
              onChange={update('imageUrlsText')}
              placeholder="Optional existing image URLs"
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Button variant="outline" size="md" onClick={() => navigate('/listings/manage')}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="dark" size="md" disabled={saving}>
            <Save size={15} /> {saving ? t('common.saving') : isEdit ? t('addMaterial.saveChanges') : t('addMaterial.publishListing')}
          </Button>
        </div>
      </form>
      )}
    </DashboardLayout>
  );
}
