import api, { isBackendOfflineError } from './api';

// Read-only fallback catalog displayed strictly when the Spring Boot + MySQL backend is offline.
// Writes and reservations are never simulated.
export const PREVIEW_CATALOG = [
  {
    id: 101,
    supplierId: 1,
    supplierName: 'Arjun Mehta',
    supplierOrganization: 'GreenMill Woodworks Pvt Ltd',
    title: 'Kiln-Dried Birch Plywood Offcuts',
    category: 'WOOD',
    description:
      'Clean CNC-cut birch plywood sheets left over from cabinetry batch production. Zero adhesive damage, flat stacked on pallets.',
    composition: '100% FSC Baltic Birch Veneer Core',
    dimensions: '1200mm x 600mm x 18mm',
    quantity: 180,
    availableQuantity: 140,
    reservedQuantity: 40,
    unit: 'sheets',
    conditionGrade: 'NEW_SURPLUS',
    location: 'Peenya Phase II, Dock 4, Bengaluru',
    city: 'Bengaluru',
    areaCode: '560058',
    availabilityStart: '2026-12-10',
    availabilityEnd: '2027-01-30',
    pickupTerms: 'Forklift loading available Mon-Sat 09:00-17:00. Buyer arranges flatbed or van.',
    status: 'PARTIALLY_RESERVED',
    images: [{ id: 1, fileUrl: '/seed-images/birch-plywood.jpg', fileName: 'birch-plywood.jpg', displayOrder: 0 }],
    isDemoPreview: true,
  },
  {
    id: 102,
    supplierId: 2,
    supplierName: 'Meera Nair',
    supplierOrganization: 'StageCraft Expo & Fixtures',
    title: 'Modular Anodized Aluminum Stage Trusses',
    category: 'EVENT_FIXTURES',
    description:
      'Reusable interlocking 2m aluminum box truss segments used for two indoor tech summits. Includes spigot pins and couplers.',
    composition: '6082-T6 Structural Aluminum Alloy',
    dimensions: '2000mm x 290mm x 290mm',
    quantity: 45,
    availableQuantity: 45,
    reservedQuantity: 0,
    unit: 'pieces',
    conditionGrade: 'LIKE_NEW',
    location: 'Whitefield Expo Warehouse, Bengaluru',
    city: 'Bengaluru',
    areaCode: '560066',
    availabilityStart: '2026-12-12',
    availabilityEnd: '2027-02-15',
    pickupTerms: 'Pickup by appointment with 24h notice. Ground-level bay access.',
    status: 'ACTIVE',
    images: [{ id: 2, fileUrl: '/seed-images/aluminum-trusses.jpg', fileName: 'aluminum-trusses.jpg', displayOrder: 0 }],
    isDemoPreview: true,
  },
  {
    id: 103,
    supplierId: 1,
    supplierName: 'Arjun Mehta',
    supplierOrganization: 'GreenMill Woodworks Pvt Ltd',
    title: 'Heavy-Duty Collapsible HDPE Euro Crates',
    category: 'PACKAGING',
    description:
      'Sanitized reusable ventilated plastic crates suitable for dry component transport and warehouse shelving.',
    composition: 'Recyclable High-Density Polyethylene (HDPE)',
    dimensions: '600mm x 400mm x 220mm',
    quantity: 320,
    availableQuantity: 220,
    reservedQuantity: 100,
    unit: 'units',
    conditionGrade: 'GOOD',
    location: 'Peenya Phase II, Dock 2, Bengaluru',
    city: 'Bengaluru',
    areaCode: '560058',
    availabilityStart: '2026-12-08',
    availabilityEnd: '2027-01-25',
    pickupTerms: 'Palletized in stacks of 40. Collection within 7 days of confirmation.',
    status: 'PARTIALLY_RESERVED',
    images: [{ id: 3, fileUrl: '/seed-images/hdpe-crates.jpg', fileName: 'hdpe-crates.jpg', displayOrder: 0 }],
    isDemoPreview: true,
  },
  {
    id: 104,
    supplierId: 2,
    supplierName: 'Meera Nair',
    supplierOrganization: 'StageCraft Expo & Fixtures',
    title: 'Commercial Stainless Steel Prep Tables',
    category: 'EQUIPMENT',
    description:
      'Two-tier SS-304 catering prep tables retired from pop-up culinary pavilion. Cleaned and structurally inspected.',
    composition: '304 Food-Grade Stainless Steel',
    dimensions: '1800mm x 700mm x 850mm',
    quantity: 14,
    availableQuantity: 14,
    reservedQuantity: 0,
    unit: 'units',
    conditionGrade: 'REFURBISHED',
    location: 'Electronic City Phase 1, Bengaluru',
    city: 'Bengaluru',
    areaCode: '560100',
    availabilityStart: '2026-12-15',
    availabilityEnd: '2027-02-01',
    pickupTerms: 'Tail-lift truck recommended. Supplier staff assists with dock loading.',
    status: 'ACTIVE',
    images: [{ id: 4, fileUrl: '/seed-images/stainless-tables.jpg', fileName: 'stainless-tables.jpg', displayOrder: 0 }],
    isDemoPreview: true,
  },
  {
    id: 105,
    supplierId: 1,
    supplierName: 'Arjun Mehta',
    supplierOrganization: 'GreenMill Woodworks Pvt Ltd',
    title: 'Double-Wall Corrugated Shipping Cartons',
    category: 'PAPER_CARDBOARD',
    description:
      'Unused overstock unprinted brown corrugated boxes from cancelled retail shipment. Dry stored in climate-controlled bay.',
    composition: 'Virgin & Recycled Kraft Fiberboard (5-ply)',
    dimensions: '500mm x 400mm x 350mm',
    quantity: 600,
    availableQuantity: 600,
    reservedQuantity: 0,
    unit: 'boxes',
    conditionGrade: 'NEW_SURPLUS',
    location: 'Bommasandra Industrial Park, Bengaluru',
    city: 'Bengaluru',
    areaCode: '560099',
    availabilityStart: '2026-12-01',
    availabilityEnd: '2027-02-28',
    pickupTerms: 'Bundled in packs of 25. Self-pickup Mon-Fri 08:30-16:30.',
    status: 'ACTIVE',
    images: [{ id: 5, fileUrl: '/seed-images/kraft-cartons.jpg', fileName: 'kraft-cartons.jpg', displayOrder: 0 }],
    isDemoPreview: true,
  },
  {
    id: 106,
    supplierId: 3,
    supplierName: 'Vikram Desai',
    supplierOrganization: 'WeaveTech Industrial Textiles',
    title: 'Roll-End Heavy Canvas & Cotton Duck Bolts',
    category: 'TEXTILE',
    description:
      'Unbleached 14oz industrial cotton canvas bolts remaining after seasonal awning fabrication. Ideal for upholstery and bags.',
    composition: '100% Unbleached Heavyweight Cotton Canvas',
    dimensions: '1500mm width x 25m roll',
    quantity: 36,
    availableQuantity: 36,
    reservedQuantity: 0,
    unit: 'rolls',
    conditionGrade: 'NEW_SURPLUS',
    location: 'Yeshwanthpur Textile Hub, Bengaluru',
    city: 'Bengaluru',
    areaCode: '560022',
    availabilityStart: '2026-12-10',
    availabilityEnd: '2027-01-20',
    pickupTerms: 'Wrapped in protective kraft paper; easy van loading.',
    status: 'ACTIVE',
    images: [{ id: 6, fileUrl: '/seed-images/acoustic-panels.jpg', fileName: 'acoustic-panels.jpg', displayOrder: 0 }],
    isDemoPreview: true,
  },
];

export const materialService = {
  async search(params = {}) {
    try {
      const res = await api.get('/material-listings', { params });
      return { ...res.data, isPreviewMode: false };
    } catch (err) {
      if (!isBackendOfflineError(err)) throw err;
      // Filter preview catalog locally only for offline browsing demonstration
      const q = (params.q || '').toLowerCase();
      const filtered = PREVIEW_CATALOG.filter((item) => {
        if (params.category && item.category !== params.category) return false;
        if (params.condition && item.conditionGrade !== params.condition) return false;
        if (params.minQty && Number(item.availableQuantity) < Number(params.minQty)) return false;
        if (params.city && !item.city.toLowerCase().includes(params.city.toLowerCase())) return false;
        if (
          q &&
          !`${item.title} ${item.description} ${item.composition} ${item.location}`.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      });
      if (params.sort === 'quantity_desc') {
        filtered.sort((a, b) => b.availableQuantity - a.availableQuantity);
      } else if (params.sort === 'quantity_asc') {
        filtered.sort((a, b) => a.availableQuantity - b.availableQuantity);
      }
      return {
        content: filtered,
        page: 0,
        size: filtered.length,
        totalElements: filtered.length,
        totalPages: 1,
        isPreviewMode: true,
      };
    }
  },

  async getById(id) {
    try {
      const res = await api.get(`/material-listings/${id}`);
      return { data: res.data, isPreviewMode: false };
    } catch (err) {
      if (isBackendOfflineError(err)) {
        const found = PREVIEW_CATALOG.find((item) => String(item.id) === String(id));
        if (found) return { data: found, isPreviewMode: true };
      }
      throw err;
    }
  },

  async getMyListings() {
    const res = await api.get('/material-listings/my');
    return res.data;
  },

  async create(payload) {
    const res = await api.post('/material-listings', payload);
    return res.data;
  },

  async update(id, payload) {
    const res = await api.put(`/material-listings/${id}`, payload);
    return res.data;
  },

  async archive(id) {
    const res = await api.delete(`/material-listings/${id}`);
    return res.data;
  },

  async uploadImages(id, files) {
    const fd = new FormData();
    files.forEach((f) => fd.append('files', f));
    const res = await api.post(`/material-listings/${id}/images`, fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async flagListing(id, payload) {
    const res = await api.post(`/material-listings/${id}/flags`, payload);
    return res.data;
  },
};
