'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {
  DEFAULT_CONTENT,
  DEFAULT_COMMERCE,
  DEFAULT_SHOWCASE,
  mergePageContent,
  mergeCommerce,
} from '@/lib/siteContent';
import { publishContentUpdate } from '@/lib/contentCache';

const PASSCODE_STORAGE_KEY = 'umarexAdminPasscode';

const CATEGORIES = [
  { value: 'wallet', label: 'Wallet' },
  { value: 'accessory', label: 'Accessory' },
  { value: 'collection', label: 'Collection Item' },
];

const CATEGORY_LABELS = {
  wallet: 'Wallet',
  accessory: 'Accessory',
  collection: 'Collection',
};

const normalizeCode = (value) => String(value || '').trim().toUpperCase();

const normalizeNumber = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const isValidLocale = (value) => {
  try {
    return Intl.getCanonicalLocales(String(value || '').trim()).length === 1;
  } catch {
    return false;
  }
};

const getCommerceValidationError = (content) => {
  const currencies = content.currencies || [];
  const currencyCodes = currencies.map((currency) => normalizeCode(currency.code));

  if (currencyCodes.some((code) => !/^[A-Z]{3}$/.test(code))) {
    return 'Enter a three-letter code for every currency.';
  }

  if (new Set(currencyCodes).size !== currencyCodes.length) {
    return 'Currency codes must be unique.';
  }

  if (currencies.some((currency) => normalizeNumber(currency.rate) <= 0)) {
    return 'Every currency rate must be greater than zero.';
  }

  if (currencies.some((currency) => !isValidLocale(currency.locale))) {
    return 'Enter a valid locale for every currency, such as en-US.';
  }

  if (normalizeNumber(content.domesticDeliveryChargePkr) < 0) {
    return 'The domestic delivery charge cannot be negative.';
  }

  if (normalizeNumber(content.currencyMarginPkr) < 500) {
    return 'The international currency margin must be at least PKR 500.';
  }

  const countries = content.countries || [];
  const countryCodes = countries.map((country) => normalizeCode(country.code));

  if (countryCodes.some((code) => !/^[A-Z]{2}$/.test(code))) {
    return 'Enter a two-letter code for every country.';
  }

  if (new Set(countryCodes).size !== countryCodes.length) {
    return 'Country codes must be unique.';
  }

  if (countries.some((country) => !String(country.name || '').trim())) {
    return 'Enter a name for every country.';
  }

  if (countries.some((country) => !currencyCodes.includes(normalizeCode(country.currency)))) {
    return 'Select a configured currency for every country.';
  }

  return '';
};

const createUnusedCode = (codes, length) => {
  const used = new Set(codes.map(normalizeCode));
  const total = 26 ** length;

  for (let index = 0; index < total; index += 1) {
    let remaining = index;
    let code = '';

    for (let position = 0; position < length; position += 1) {
      code = String.fromCharCode(65 + (remaining % 26)) + code;
      remaining = Math.floor(remaining / 26);
    }

    if (!used.has(code)) return code;
  }

  return '';
};

// --- Limited-time offer banner helpers -------------------------------------
// The end date is stored as an absolute UTC timestamp, so the countdown ends at
// the same moment for every visitor, whatever their time zone.
function offerIsoToLocalInput(iso) {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function offerLocalInputToIso(value) {
  if (!value) return '';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toISOString();
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [toast, setToast] = useState(null);

  // Add product
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState('wallet');
  const [prodCollection, setProdCollection] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [imageUrls, setImageUrls] = useState(['']);
  const [prodDesc, setProdDesc] = useState('');
  const [prodSpecs, setProdSpecs] = useState('');

  // Edit product
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editId, setEditId] = useState('');
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('wallet');
  const [editCollection, setEditCollection] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editSpecs, setEditSpecs] = useState('');
  const [editImageUrls, setEditImageUrls] = useState(['']);

  // Site content
  const [contentPage, setContentPage] = useState('shipping');
  const [catalogPage, setCatalogPage] = useState('wallets');
  const [siteContent, setSiteContent] = useState({});
  const [contentLoading, setContentLoading] = useState(false);

  // Passcode reset
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [sendingReset, setSendingReset] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [savingPasscode, setSavingPasscode] = useState(false);

  // ============================================================
  // EFFECTS
  // ============================================================

  useEffect(() => {
    fetchLiveInventory();
  }, []);

  useEffect(() => {
    fetchSiteContent();
  }, []);

  useEffect(() => {
    if (!toast) return;

    const timer = setTimeout(() => {
      setToast(null);
    }, 3500);

    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const fragment = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const query = new URLSearchParams(window.location.search);

      const accessToken = fragment.get('access_token') || query.get('access_token');
      const type = fragment.get('type') || query.get('type');

      if (type === 'recovery' && accessToken) {
        setRecoveryToken(accessToken);
        window.history.replaceState(null, '', window.location.pathname);
      }
    }, 0);

    return () => clearTimeout(timer);
  }, []);

  // ============================================================
  // TOAST
  // ============================================================

  function showToast(message, type = 'success') {
    setToast({ message, type });
  }

  function askAdminPasscode() {
    const stored = sessionStorage.getItem(PASSCODE_STORAGE_KEY);
    if (stored) return stored;

    const entered = window.prompt('Enter the admin passcode to save changes:');
    if (entered) sessionStorage.setItem(PASSCODE_STORAGE_KEY, entered);
    return entered || '';
  }

  async function callPasscodeApi(payload) {
    const response = await fetch('/api/admin/passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const result = await response.json().catch(() => ({}));

    if (!response.ok || !result.success) {
      throw new Error(result.error || 'Request failed.');
    }

    return result;
  }

  async function handleSendResetEmail() {
    setSendingReset(true);

    try {
      await callPasscodeApi({ action: 'request-reset' });
      setIsResetModalOpen(false);
      showToast('Recovery email sent to your admin inbox.', 'success');
    } catch (error) {
      console.error('Failed to send recovery email:', error);
      showToast(error.message, 'error');
    } finally {
      setSendingReset(false);
    }
  }

  async function handleSetNewPasscode(event) {
    event.preventDefault();

    if (newPasscode !== confirmPasscode) {
      showToast('The two passcodes do not match.', 'error');
      return;
    }

    setSavingPasscode(true);

    try {
      await callPasscodeApi({
        action: 'set-new',
        access_token: recoveryToken,
        new_passcode: newPasscode,
      });

      sessionStorage.removeItem(PASSCODE_STORAGE_KEY);
      setRecoveryToken('');
      setNewPasscode('');
      setConfirmPasscode('');
      showToast('New passcode saved. Use it on your next save.', 'success');
    } catch (error) {
      console.error('Failed to set new passcode:', error);
      showToast(error.message, 'error');
    } finally {
      setSavingPasscode(false);
    }
  }

  // ============================================================
  // SUPABASE SITE CONTENT
  // ============================================================

  async function fetchSiteContent() {
    setContentLoading(true);

    try {
      const { data, error } = await supabase
        .from('site_content')
        .select('id, content');

      if (error) {
        throw error;
      }

      const contentData = {};

      (data || []).forEach((row) => {
        contentData[row.id] = row.content || {};
      });

      setSiteContent(contentData);
    } catch (error) {
      console.error('Failed to fetch site content:', error);
      showToast('Failed to load site content.', 'error');
    } finally {
      setContentLoading(false);
    }
  }

  const getContentForPage = (page) => {
    if (!(page in DEFAULT_CONTENT)) return {};

    if (page === 'commerce') {
      const commerce = mergeCommerce(siteContent[page]);

      return {
        ...commerce,
        worldwideDeliveryEnabled: commerce.worldwideDeliveryEnabled !== false,
        deliveryQuoteRequired: commerce.deliveryQuoteRequired !== false,
        domesticDeliveryChargePkr: normalizeNumber(commerce.domesticDeliveryChargePkr),
        currencyMarginPkr: normalizeNumber(commerce.currencyMarginPkr),
        currencies: commerce.currencies.map((currency) => {
          const code = normalizeCode(currency.code);

          return {
            ...currency,
            code,
            rate: code === 'PKR' ? 1 : normalizeNumber(currency.rate),
          };
        }),
        countries: commerce.countries.map((country) => {
          const code = normalizeCode(country.code);

          return {
            ...country,
            code,
            currency: normalizeCode(country.currency),
            enabled: code === 'PK' ? true : country.enabled !== false,
          };
        }),
      };
    }

    const content = mergePageContent(page, siteContent[page]);

    if (page === 'showcase') {
      return {
        ...content,
        ...Object.fromEntries(
          Object.keys(DEFAULT_SHOWCASE).map((field) => [
            field,
            Array.from(
              new Set(
                (content[field] || DEFAULT_SHOWCASE[field])
                  .filter((id) => id !== null && id !== undefined)
                  .map(String)
              )
            ),
          ])
        ),
      };
    }

    return content;
  };

  const commerceContent = getContentForPage('commerce');
  const showcaseContent = getContentForPage('showcase');
  const commerceValidationError = getCommerceValidationError(commerceContent);

  const handleContentChange = (page, field, value) => {
    setSiteContent((prev) => ({
      ...prev,
      [page]: {
        ...(prev[page] || {}),
        [field]: value,
      },
    }));
  };

  const toggleShowcaseProduct = (productId, field) => {
    const id = String(productId);
    const currentIds = showcaseContent[field] || DEFAULT_SHOWCASE[field];
    const nextIds = currentIds.includes(id)
      ? currentIds.filter((currentId) => currentId !== id)
      : [...currentIds, id];

    handleContentChange('showcase', field, nextIds);
  };

  const moveShowcaseProduct = (productId, direction) => {
    const id = String(productId);
    const currentIds = showcaseContent.featuredProductIds || [];
    const currentIndex = currentIds.indexOf(id);
    const nextIndex = currentIndex + direction;

    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= currentIds.length) return;

    const nextIds = [...currentIds];
    [nextIds[currentIndex], nextIds[nextIndex]] = [nextIds[nextIndex], nextIds[currentIndex]];
    handleContentChange('showcase', 'featuredProductIds', nextIds);
  };

  const handleCurrencyChange = (index, field, value) => {
    const currencies = commerceContent.currencies.map((currency, currencyIndex) => {
      if (currencyIndex !== index) return currency;

      if (field === 'code') {
        return { ...currency, code: normalizeCode(value).slice(0, 3) };
      }

      if (field === 'rate') {
        if (normalizeCode(currency.code) === 'PKR') return currency;

        return {
          ...currency,
          rate: value === '' ? '' : Number(value),
        };
      }

      return { ...currency, [field]: value };
    });

    handleContentChange('commerce', 'currencies', currencies);
  };

  const handleAddCurrency = () => {
    const code = createUnusedCode(
      commerceContent.currencies.map((currency) => currency.code),
      3
    );

    handleContentChange('commerce', 'currencies', [
      ...commerceContent.currencies,
      { code, symbol: '', locale: '', rate: 0 },
    ]);
  };

  const handleRemoveCurrency = (code) => {
    if (code === 'PKR') return;

    handleContentChange(
      'commerce',
      'currencies',
      commerceContent.currencies.filter((currency) => currency.code !== code)
    );
  };

  const handleCountryChange = (index, field, value) => {
    const countries = commerceContent.countries.map((country, countryIndex) => {
      if (countryIndex !== index) return country;

      if (field === 'code') {
        return { ...country, code: normalizeCode(value).slice(0, 2) };
      }

      return { ...country, [field]: value };
    });

    handleContentChange('commerce', 'countries', countries);
  };

  const handleAddCountry = () => {
    const code = createUnusedCode(
      commerceContent.countries.map((country) => country.code),
      2
    );

    handleContentChange('commerce', 'countries', [
      ...commerceContent.countries,
      {
        code,
        name: '',
        currency: DEFAULT_COMMERCE.countries[0].currency,
        enabled: true,
      },
    ]);
  };

  const handleRemoveCountry = (code) => {
    if (code === 'PK') return;

    handleContentChange(
      'commerce',
      'countries',
      commerceContent.countries.filter((country) => country.code !== code)
    );
  };

  async function handleSaveContent(page) {
    setContentLoading(true);

    try {
      const data = getContentForPage(page);

      if (page === 'commerce') {
        const validationError = getCommerceValidationError(data);

        if (validationError) {
          showToast(validationError, 'error');
          return;
        }
      }

      const passcode = askAdminPasscode();

      const response = await fetch('/api/admin/content', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-passcode': passcode,
        },
        body: JSON.stringify({
          id: page,
          content: data,
        }),
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401) {
        sessionStorage.removeItem(PASSCODE_STORAGE_KEY);
        throw new Error('Incorrect admin passcode. Use "Forgot passcode?" to reset.');
      }

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Save failed.');
      }

      setSiteContent((prev) => ({
        ...prev,
        [page]: data,
      }));
      publishContentUpdate(page, data);

      showToast(
        `${page.charAt(0).toUpperCase() + page.slice(1)} page content saved!`,
        'success'
      );
    } catch (error) {
      console.error('Failed to save content:', error);
      showToast(
        error.message.startsWith('Incorrect admin passcode')
          ? error.message
          : 'Failed to save page content.',
        'error'
      );
    } finally {
      setContentLoading(false);
    }
  }

  // ============================================================
  // PRODUCTS
  // ============================================================

  async function fetchLiveInventory() {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        throw error;
      }

      const items = (data || []).map((product) => ({
        ...product,
        collectionTag: product.collection_tag || '',
        imageUrls: product.image_urls || [],
        imageUrl: product.image_url || '',
        specs: product.specs || [],
      }));

      setProducts(items);
    } catch (error) {
      console.error('Error fetching inventory:', error);
      showToast('Failed to load inventory.', 'error');
    } finally {
      setLoading(false);
    }
  }

  const stats = useMemo(() => {
    const collectionTags = new Set();
    const productIds = new Set(products.map((product) => String(product.id)));
    const featuredIds = new Set(
      (Array.isArray(siteContent.showcase?.featuredProductIds)
        ? siteContent.showcase.featuredProductIds
        : DEFAULT_SHOWCASE.featuredProductIds
      ).map(String)
    );

    products.forEach((product) => {
      if (product.collectionTag) {
        collectionTags.add(product.collectionTag);
      }
    });

    return {
      total: products.length,
      wallets: products.filter((p) => p.category === 'wallet').length,
      accessories: products.filter((p) => p.category === 'accessory').length,
      collections: collectionTags.size,
      featured: Array.from(featuredIds).filter((id) => productIds.has(id)).length,
    };
  }, [products, siteContent.showcase]);

  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      const query = searchQuery.toLowerCase();

      const matchesSearch =
        !searchQuery ||
        prod.name?.toLowerCase().includes(query) ||
        prod.collectionTag?.toLowerCase().includes(query);

      const matchesCategory =
        filterCategory === 'all' ||
        prod.category === filterCategory;

      return matchesSearch && matchesCategory;
    });
  }, [products, searchQuery, filterCategory]);

  // ============================================================
  // ADD PRODUCT
  // ============================================================

  const handleAddImageUrlField = () => {
    setImageUrls([...imageUrls, '']);
  };

  const handleImageUrlChange = (index, value) => {
    const updated = [...imageUrls];
    updated[index] = value;
    setImageUrls(updated);
  };

  const handleRemoveImageUrlField = (index) => {
    setImageUrls(
      imageUrls.filter((_, i) => i !== index)
    );
  };

  async function handleAddProductSubmit(e) {
    e.preventDefault();

    setLoading(true);

    try {
      const filteredImages = imageUrls
        .map((url) => url.trim())
        .filter((url) => url.length > 0);

      const specsArray = prodSpecs
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const { error } = await supabase
        .from('products')
        .insert({
          name: prodName.trim(),
          category: prodCategory,
          collection_tag: prodCollection.trim(),
          price: Number(prodPrice),
          image_urls: filteredImages,
          image_url: filteredImages[0] || '',
          description: prodDesc.trim(),
          specs: specsArray,
        });

      if (error) {
        throw error;
      }

      showToast('Product published successfully.');

      setProdName('');
      setProdCategory('wallet');
      setProdCollection('');
      setProdPrice('');
      setImageUrls(['']);
      setProdDesc('');
      setProdSpecs('');

      setActiveTab('catalogView');

      await fetchLiveInventory();
    } catch (error) {
      console.error('Failed to publish product:', error);
      showToast('Failed to publish product.', 'error');
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // DELETE PRODUCT
  // ============================================================

  async function handleDeleteProduct(id) {
    if (!confirm('Remove this product from the catalog?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', id);

      if (error) {
        throw error;
      }

      showToast('Product removed.');

      await fetchLiveInventory();
    } catch (error) {
      console.error('Failed to delete product:', error);
      showToast('Failed to delete product.', 'error');
    }
  }

  // ============================================================
  // EDIT PRODUCT
  // ============================================================

  const openEditModal = (prod) => {
    setEditId(prod.id);
    setEditName(prod.name || '');
    setEditCategory(prod.category || 'wallet');
    setEditCollection(prod.collectionTag || '');
    setEditPrice(prod.price || '');
    setEditDescription(prod.description || '');
    setEditSpecs(prod.specs?.join('\n') || '');
    setEditImageUrls(
      prod.imageUrls?.length > 0
        ? [...prod.imageUrls]
        : ['']
    );

    setIsEditModalOpen(true);
  };

  async function handleEditSubmit(e) {
    e.preventDefault();

    setLoading(true);

    try {
      const filteredEditImages = editImageUrls
        .map((url) => url.trim())
        .filter((url) => url.length > 0);

      const editSpecsArray = editSpecs
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0);

      const { error } = await supabase
        .from('products')
        .update({
          name: editName.trim(),
          category: editCategory,
          collection_tag: editCollection.trim(),
          price: Number(editPrice),
          description: editDescription.trim(),
          specs: editSpecsArray,
          image_urls: filteredEditImages,
          image_url: filteredEditImages[0] || '',
          updated_at: new Date().toISOString(),
        })
        .eq('id', editId);

      if (error) {
        throw error;
      }

      showToast('Product updated successfully.');

      setIsEditModalOpen(false);

      await fetchLiveInventory();
    } catch (error) {
      console.error('Failed to save changes:', error);
      showToast('Failed to save changes.', 'error');
    } finally {
      setLoading(false);
    }
  }

  // ============================================================
  // PAGE TITLES
  // ============================================================

  const pageTitles = {
    dashboard: 'Dashboard',
    catalogView: 'Product Catalog',
    addView: 'Add New Product',
    contentShowcase: 'Product Showcase',
    contentCommerce: 'Delivery & Currency',
    contentHome: 'Home Page Content',
    contentAbout: 'About Page Content',
    contentContact: 'Contact Page Content',
    contentPolicies: 'Policies & Info Pages',
    contentCatalog: 'Catalog Pages',
    contentFooter: 'Footer & Global Settings',
  };

  // ============================================================
  // RENDER
  // ============================================================

  return (
    <div className="admin-body">
      <div className="admin-container">

        {/* =====================================================
            SIDEBAR
        ====================================================== */}

        <aside className="admin-sidebar">

          <div className="sidebar-header">
            <img
              src="https://imgur.com/7zyXbkn.jpg"
              alt="UM-AREX"
            />
          </div>

          <ul className="sidebar-menu">

            <li>
              <button
                type="button"
                onClick={() => setActiveTab('dashboard')}
                className={`sidebar-link ${
                  activeTab === 'dashboard' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-chart-pie"></i>
                Dashboard
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => setActiveTab('catalogView')}
                className={`sidebar-link ${
                  activeTab === 'catalogView' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-box"></i>
                Products
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => setActiveTab('addView')}
                className={`sidebar-link ${
                  activeTab === 'addView' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-plus"></i>
                Add Product
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => setActiveTab('contentShowcase')}
                className={`sidebar-link ${
                  activeTab === 'contentShowcase' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-star"></i>
                Product Showcase
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => setActiveTab('contentCommerce')}
                className={`sidebar-link ${
                  activeTab === 'contentCommerce' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-earth-americas"></i>
                Delivery & Currency
              </button>
            </li>

            <li className="sidebar-divider"></li>

            <li>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('contentHome');
                  setContentPage('home');
                }}
                className={`sidebar-link ${
                  activeTab === 'contentHome' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-pen-to-square"></i>
                Home Page
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('contentAbout');
                  setContentPage('about');
                }}
                className={`sidebar-link ${
                  activeTab === 'contentAbout' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-building"></i>
                About Page
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('contentContact');
                  setContentPage('contact');
                }}
                className={`sidebar-link ${
                  activeTab === 'contentContact' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-address-book"></i>
                Contact Page
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('contentPolicies');
                  setContentPage('shipping');
                }}
                className={`sidebar-link ${
                  activeTab === 'contentPolicies' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-file-lines"></i>
                Policies & Info
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('contentCatalog');
                  setCatalogPage('wallets');
                }}
                className={`sidebar-link ${
                  activeTab === 'contentCatalog' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-store"></i>
                Catalog Pages
              </button>
            </li>

            <li>
              <button
                type="button"
                onClick={() => setActiveTab('contentFooter')}
                className={`sidebar-link ${
                  activeTab === 'contentFooter' ? 'active' : ''
                }`}
              >
                <i className="fa-solid fa-columns"></i>
                Footer & Global
              </button>
            </li>

            <li className="sidebar-divider"></li>

            <li>
              <Link
                href="/"
                target="_blank"
                className="sidebar-link sidebar-link--external"
              >
                <i className="fa-solid fa-arrow-up-right-from-square"></i>
                View Storefront
              </Link>
            </li>

          </ul>
        </aside>

        {/* =====================================================
            MAIN
        ====================================================== */}

        <main className="admin-main">

          <header className="admin-topbar">

            <div>
              <h2>
                {pageTitles[activeTab] || 'Admin'}
              </h2>

              <p>
                Manage your UM-AREX leather catalog
              </p>
            </div>

            <div className="admin-user">
              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setIsResetModalOpen(true)}
              >
                Forgot passcode?
              </button>

              <span style={{ color: 'var(--text-muted)' }}>
                Administrator
              </span>

              <div className="admin-user-badge">
                <i className="fa-solid fa-user"></i>
              </div>
            </div>

          </header>

          {/* ===================================================
              DASHBOARD
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'dashboard'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-stats-grid">

              <div className="admin-stat-card">
                <i className="fa-solid fa-box stat-icon"></i>

                <div className="stat-label">
                  Total Products
                </div>

                <div className="stat-value">
                  {stats.total}
                </div>

                <div className="stat-meta">
                  Live from Supabase
                </div>
              </div>

              <div className="admin-stat-card">
                <i className="fa-solid fa-wallet stat-icon"></i>

                <div className="stat-label">
                  Wallets
                </div>

                <div className="stat-value">
                  {stats.wallets}
                </div>

                <div className="stat-meta">
                  Listed on /wallets
                </div>
              </div>

              <div className="admin-stat-card">
                <i className="fa-solid fa-briefcase stat-icon"></i>

                <div className="stat-label">
                  Accessories
                </div>

                <div className="stat-value">
                  {stats.accessories}
                </div>

                <div className="stat-meta">
                  Listed on /accessories
                </div>
              </div>

              <div className="admin-stat-card">
                <i className="fa-solid fa-layer-group stat-icon"></i>

                <div className="stat-label">
                  Collections
                </div>

                <div className="stat-value">
                  {stats.collections}
                </div>

                <div className="stat-meta">
                  Unique collection tags
                </div>
              </div>

              <div className="admin-stat-card">
                <i className="fa-solid fa-star stat-icon"></i>

                <div className="stat-label">
                  Featured Products
                </div>

                <div className="stat-value">
                  {stats.featured}
                </div>

                <div className="stat-meta">
                  Selected in Product Showcase
                </div>
              </div>

            </div>

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-bolt"></i>
                  Quick Actions
                </h3>
              </div>

              <div className="admin-dashboard-quick">

                <button
                  type="button"
                  className="admin-quick-action"
                  onClick={() => setActiveTab('addView')}
                >
                  <i className="fa-solid fa-plus"></i>

                  <div>
                    <strong>
                      Add New Product
                    </strong>

                    <span>
                      Publish a wallet or accessory listing
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="admin-quick-action"
                  onClick={() => setActiveTab('catalogView')}
                >
                  <i className="fa-solid fa-pen"></i>

                  <div>
                    <strong>
                      Manage Catalog
                    </strong>

                    <span>
                      Edit or remove existing products
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="admin-quick-action"
                  onClick={() => setActiveTab('contentShowcase')}
                >
                  <i className="fa-solid fa-star"></i>

                  <div>
                    <strong>
                      Product Showcase
                    </strong>

                    <span>
                      Set homepage order and product badges
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="admin-quick-action"
                  onClick={() => setActiveTab('contentCommerce')}
                >
                  <i className="fa-solid fa-earth-americas"></i>

                  <div>
                    <strong>
                      Delivery & Currency
                    </strong>

                    <span>
                      Configure countries, rates, and shipping
                    </span>
                  </div>
                </button>

                <button
                  type="button"
                  className="admin-quick-action"
                  onClick={fetchLiveInventory}
                >
                  <i className="fa-solid fa-rotate"></i>

                  <div>
                    <strong>
                      Refresh Inventory
                    </strong>

                    <span>
                      Sync latest data from Supabase
                    </span>
                  </div>
                </button>

              </div>
            </div>

          </section>

          <section
            className={`admin-view ${
              activeTab === 'contentShowcase'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-star"></i>
                  Product Showcase
                </h3>
              </div>

              <div className="content-form">

                <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
                  Featured selections control homepage ordering; use the arrows to arrange them. NEW, BEST SELLER, and FEATURED badges update across the storefront without changing the products table.
                </p>

                {loading && products.length === 0 ? (

                  <div className="admin-empty">
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    Loading products...
                  </div>

                ) : products.length === 0 ? (

                  <div className="admin-empty">
                    <i className="fa-solid fa-box-open"></i>
                    No products yet. Add products before configuring the showcase.
                  </div>

                ) : (

                  products.map((product) => {
                    const productId = String(product.id);
                    const featuredIndex = showcaseContent.featuredProductIds.indexOf(productId);
                    const image =
                      product.imageUrls?.[0] ||
                      product.imageUrl ||
                      'https://via.placeholder.com/300';

                    return (
                      <div key={product.id} className="content-faq-block">
                        <div
                          className="admin-form-grid"
                          style={{ alignItems: 'center', marginBottom: 0 }}
                        >

                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 14,
                              minWidth: 240,
                            }}
                          >
                            <img
                              src={image}
                              alt={product.name || 'Product'}
                              loading="lazy"
                              style={{
                                width: 64,
                                height: 64,
                                objectFit: 'cover',
                                borderRadius: 6,
                                flexShrink: 0,
                              }}
                            />

                            <div>
                              <strong style={{ display: 'block' }}>
                                {product.name || 'Untitled product'}
                              </strong>

                              <span
                                style={{
                                  display: 'block',
                                  color: 'var(--text-muted)',
                                  fontSize: '0.8rem',
                                  margin: '4px 0',
                                }}
                              >
                                {CATEGORY_LABELS[product.category] ||
                                  product.category ||
                                  'Uncategorized'}
                              </span>

                              <span style={{ color: 'var(--accent-gold)' }}>
                                PKR {normalizeNumber(product.price).toLocaleString('en-PK')}
                              </span>
                            </div>
                          </div>

                          {[
                            ['featuredProductIds', 'Featured'],
                            ['newProductIds', 'New'],
                            ['bestSellerProductIds', 'Best Seller'],
                          ].map(([field, label]) => (
                            <div
                              key={field}
                              className="form-group"
                              style={{ marginBottom: 0 }}
                            >
                              <label
                                style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  cursor: 'pointer',
                                }}
                              >
                                <input
                                  type="checkbox"
                                  checked={showcaseContent[field].includes(productId)}
                                  onChange={() =>
                                    toggleShowcaseProduct(productId, field)
                                  }
                                  disabled={loading || contentLoading}
                                  style={{
                                    width: 'auto',
                                    margin: 0,
                                    accentColor: 'var(--accent-gold)',
                                  }}
                                />
                                {label}
                              </label>

                              {field === 'featuredProductIds' && featuredIndex >= 0 && (
                                <div className="showcase-order-controls">
                                  <button
                                    type="button"
                                    onClick={() => moveShowcaseProduct(productId, -1)}
                                    disabled={featuredIndex === 0 || contentLoading}
                                    aria-label={`Move ${product.name || 'product'} up`}
                                    title="Move up"
                                  >
                                    <i className="fa-solid fa-arrow-up"></i>
                                  </button>

                                  <span>
                                    {featuredIndex + 1} / {showcaseContent.featuredProductIds.length}
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => moveShowcaseProduct(productId, 1)}
                                    disabled={featuredIndex === showcaseContent.featuredProductIds.length - 1 || contentLoading}
                                    aria-label={`Move ${product.name || 'product'} down`}
                                    title="Move down"
                                  >
                                    <i className="fa-solid fa-arrow-down"></i>
                                  </button>
                                </div>
                              )}
                            </div>
                          ))}

                        </div>
                      </div>
                    );
                  })

                )}

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() => handleSaveContent('showcase')}
                  disabled={loading || contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading ? 'Saving...' : 'Save Product Showcase'}
                </button>

              </div>
            </div>

          </section>

          <section
            className={`admin-view ${
              activeTab === 'contentCommerce'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-earth-americas"></i>
                  Delivery & Currency
                </h3>
              </div>

              <div className="content-form">

                <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>
                  Configure destination availability, shipping messages, and currency conversion. Rates are units of each currency per PKR; the international margin is added before conversion.
                </p>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={commerceContent.worldwideDeliveryEnabled}
                        onChange={(e) =>
                          handleContentChange(
                            'commerce',
                            'worldwideDeliveryEnabled',
                            e.target.checked
                          )
                        }
                        style={{
                          width: 'auto',
                          margin: 0,
                          accentColor: 'var(--accent-gold)',
                        }}
                      />
                      Enable worldwide delivery
                    </label>
                  </div>

                  <div className="form-group">
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={commerceContent.deliveryQuoteRequired}
                        onChange={(e) =>
                          handleContentChange(
                            'commerce',
                            'deliveryQuoteRequired',
                            e.target.checked
                          )
                        }
                        style={{
                          width: 'auto',
                          margin: 0,
                          accentColor: 'var(--accent-gold)',
                        }}
                      />
                      Require a delivery quote
                    </label>
                  </div>

                  <div className="form-group">
                    <label>Domestic delivery charge (PKR)</label>

                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={commerceContent.domesticDeliveryChargePkr}
                      onChange={(e) =>
                        handleContentChange(
                          'commerce',
                          'domesticDeliveryChargePkr',
                          e.target.value === '' ? '' : Number(e.target.value)
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>International currency margin (PKR)</label>

                    <input
                      type="number"
                      min="500"
                      step="1"
                      value={commerceContent.currencyMarginPkr}
                      onChange={(e) =>
                        handleContentChange(
                          'commerce',
                          'currencyMarginPkr',
                          e.target.value === '' ? '' : Number(e.target.value)
                        )
                      }
                    />
                  </div>

                </div>

                <div className="form-group">
                  <label>Dispatch estimate</label>

                  <input
                    type="text"
                    value={commerceContent.dispatchEstimate || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'commerce',
                        'dispatchEstimate',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Delivery confirmation text</label>

                  <textarea
                    rows={2}
                    value={commerceContent.deliveryConfirmationText || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'commerce',
                        'deliveryConfirmationText',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>International delivery note</label>

                  <textarea
                    rows={3}
                    value={commerceContent.internationalDeliveryNote || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'commerce',
                        'internationalDeliveryNote',
                        e.target.value
                      )
                    }
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Currency Selector
                </h4>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>Currency selector label</label>

                    <input
                      type="text"
                      value={commerceContent.currencySelectorLabel || ''}
                      onChange={(e) =>
                        handleContentChange(
                          'commerce',
                          'currencySelectorLabel',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Rates updated label</label>

                    <input
                      type="text"
                      value={commerceContent.ratesUpdatedLabel || ''}
                      onChange={(e) =>
                        handleContentChange(
                          'commerce',
                          'ratesUpdatedLabel',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Rates note</label>

                    <textarea
                      rows={2}
                      value={commerceContent.ratesNote || ''}
                      onChange={(e) =>
                        handleContentChange(
                          'commerce',
                          'ratesNote',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Currencies
                </h4>

                {commerceContent.currencies.map((currency, index) => {
                  const code = normalizeCode(currency.code);
                  const duplicateCode =
                    commerceContent.currencies.filter(
                      (item) => normalizeCode(item.code) === code
                    ).length > 1;
                  const invalidCode = !/^[A-Z]{3}$/.test(code) || duplicateCode;
                  const invalidRate = code !== 'PKR' && normalizeNumber(currency.rate) <= 0;
                  const invalidLocale = !isValidLocale(currency.locale);

                  return (
                    <div key={`currency-${index}`} className="content-faq-block">
                      <div className="admin-form-grid">

                        <div className="form-group">
                          <label>Code</label>

                          <input
                            type="text"
                            maxLength={3}
                            value={currency.code || ''}
                            readOnly={code === 'PKR'}
                            title={
                              code === 'PKR'
                                ? 'PKR is the base currency and cannot be renamed or removed.'
                                : 'Use a unique three-letter currency code.'
                            }
                            aria-invalid={invalidCode}
                            onChange={(e) =>
                              handleCurrencyChange(index, 'code', e.target.value)
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Symbol</label>

                          <input
                            type="text"
                            value={currency.symbol || ''}
                            onChange={(e) =>
                              handleCurrencyChange(index, 'symbol', e.target.value)
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Locale</label>

                          <input
                            type="text"
                            value={currency.locale || ''}
                            placeholder="en-US"
                            aria-invalid={invalidLocale}
                            onChange={(e) =>
                              handleCurrencyChange(index, 'locale', e.target.value)
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Rate per PKR</label>

                          <input
                            type="number"
                            min="0.000000001"
                            step="any"
                            value={currency.rate ?? ''}
                            readOnly={code === 'PKR'}
                            aria-invalid={invalidRate}
                            onChange={(e) =>
                              handleCurrencyChange(index, 'rate', e.target.value)
                            }
                          />
                        </div>

                      </div>

                      {(invalidCode || invalidRate || invalidLocale) && (
                        <p
                          role="alert"
                          style={{ color: '#ef9a9a', marginBottom: 12 }}
                        >
                          {invalidCode
                            ? 'Enter a unique three-letter currency code.'
                            : invalidRate
                              ? 'The rate must be greater than zero.'
                              : 'Enter a valid locale, such as en-US.'}
                        </p>
                      )}

                      <button
                        type="button"
                        className="btn-admin-delete"
                        disabled={code === 'PKR'}
                        title={
                          code === 'PKR'
                            ? 'PKR is required as the base currency.'
                            : `Remove ${code}`
                        }
                        onClick={() => handleRemoveCurrency(code)}
                        style={{ opacity: code === 'PKR' ? 0.45 : 1 }}
                      >
                        <i className="fa-solid fa-trash-can"></i>
                        {' '}
                        Remove Currency
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={handleAddCurrency}
                  style={{ marginBottom: 24 }}
                >
                  <i className="fa-solid fa-plus"></i>
                  {' '}
                  Add Currency
                </button>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Countries
                </h4>

                {commerceContent.countries.map((country, index) => {
                  const code = normalizeCode(country.code);
                  const duplicateCode =
                    commerceContent.countries.filter(
                      (item) => normalizeCode(item.code) === code
                    ).length > 1;
                  const invalidCode = !/^[A-Z]{2}$/.test(code) || duplicateCode;
                  const invalidName = !String(country.name || '').trim();
                  const invalidCurrency = !commerceContent.currencies.some(
                    (currency) => normalizeCode(currency.code) === normalizeCode(country.currency)
                  );

                  return (
                    <div key={`country-${index}`} className="content-faq-block">
                      <div className="admin-form-grid">

                        <div className="form-group">
                          <label>Country code</label>

                          <input
                            type="text"
                            maxLength={2}
                            value={country.code || ''}
                            readOnly={code === 'PK'}
                            title={
                              code === 'PK'
                                ? 'Pakistan is required and cannot be renamed or removed.'
                                : 'Use a unique two-letter country code.'
                            }
                            aria-invalid={invalidCode}
                            onChange={(e) =>
                              handleCountryChange(index, 'code', e.target.value)
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Country name</label>

                          <input
                            type="text"
                            value={country.name || ''}
                            aria-invalid={invalidName}
                            onChange={(e) =>
                              handleCountryChange(index, 'name', e.target.value)
                            }
                          />
                        </div>

                        <div className="form-group">
                          <label>Currency</label>

                          <select
                            value={country.currency || ''}
                            aria-invalid={invalidCurrency}
                            onChange={(e) =>
                              handleCountryChange(index, 'currency', e.target.value)
                            }
                          >
                            <option value="">Select currency</option>

                            {commerceContent.currencies.map((currency, currencyIndex) => (
                              <option
                                key={`${currency.code}-${currencyIndex}`}
                                value={currency.code || ''}
                              >
                                {currency.code || 'Unnamed currency'}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="form-group">
                          <label
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                              cursor: code === 'PK' ? 'default' : 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={code === 'PK' || country.enabled !== false}
                              disabled={code === 'PK'}
                              onChange={(e) =>
                                handleCountryChange(index, 'enabled', e.target.checked)
                              }
                              style={{
                                width: 'auto',
                                margin: 0,
                                accentColor: 'var(--accent-gold)',
                              }}
                            />
                            Enabled
                          </label>
                        </div>

                      </div>

                      {(invalidCode || invalidName || invalidCurrency) && (
                        <p
                          role="alert"
                          style={{ color: '#ef9a9a', marginBottom: 12 }}
                        >
                          {invalidCode
                            ? 'Enter a unique two-letter country code.'
                            : invalidName
                              ? 'Enter a country name.'
                              : 'Select a configured currency.'}
                        </p>
                      )}

                      <button
                        type="button"
                        className="btn-admin-delete"
                        disabled={code === 'PK'}
                        title={
                          code === 'PK'
                            ? 'Pakistan is required and cannot be removed.'
                            : `Remove ${country.name || code}`
                        }
                        onClick={() => handleRemoveCountry(code)}
                        style={{ opacity: code === 'PK' ? 0.45 : 1 }}
                      >
                        <i className="fa-solid fa-trash-can"></i>
                        {' '}
                        Remove Country
                      </button>
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={handleAddCountry}
                  style={{ marginBottom: 24 }}
                >
                  <i className="fa-solid fa-plus"></i>
                  {' '}
                  Add Country
                </button>

                {commerceValidationError && (
                  <p
                    role="alert"
                    style={{ color: '#ef9a9a', marginBottom: 16 }}
                  >
                    {commerceValidationError}
                  </p>
                )}

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() => handleSaveContent('commerce')}
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading ? 'Saving...' : 'Save Delivery & Currency'}
                </button>

              </div>
            </div>

          </section>

          {/* ===================================================
              PRODUCT CATALOG
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'catalogView'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">

                <h3>
                  <i className="fa-solid fa-boxes-stacked"></i>
                  Live Inventory
                </h3>

                <div className="admin-toolbar">

                  <div className="admin-search">

                    <i className="fa-solid fa-magnifying-glass"></i>

                    <input
                      type="text"
                      placeholder="Search products..."
                      value={searchQuery}
                      onChange={(e) =>
                        setSearchQuery(e.target.value)
                      }
                    />

                  </div>

                  <div className="admin-filter">

                    <select
                      value={filterCategory}
                      onChange={(e) =>
                        setFilterCategory(e.target.value)
                      }
                    >

                      <option value="all">
                        All Categories
                      </option>

                      {CATEGORIES.map((cat) => (
                        <option
                          key={cat.value}
                          value={cat.value}
                        >
                          {cat.label}
                        </option>
                      ))}

                    </select>

                  </div>

                </div>
              </div>

              <div className="admin-prod-grid">

                {loading && products.length === 0 ? (

                  <div className="admin-empty">
                    <i className="fa-solid fa-spinner fa-spin"></i>
                    Loading inventory...
                  </div>

                ) : filteredProducts.length === 0 ? (

                  <div className="admin-empty">

                    <i className="fa-solid fa-box-open"></i>

                    {products.length === 0
                      ? 'No products in your database yet. Add your first product to get started.'
                      : 'No products match your search or filter.'}

                  </div>

                ) : (

                  filteredProducts.map((prod) => {

                    const imgList =
                      prod.imageUrls?.length > 0
                        ? prod.imageUrls
                        : [
                            prod.imageUrl ||
                              'https://via.placeholder.com/300',
                          ];

                    const mainImg = imgList[0];

                    return (
                      <div
                        key={prod.id}
                        className="admin-prod-card"
                      >

                        <div className="prod-image-wrap">

                          <span className="category-badge">
                            {CATEGORY_LABELS[prod.category] ||
                              'Uncategorized'}
                          </span>

                          <span className="image-count-badge">
                            <i className="fa-regular fa-images"></i>
                            {' '}
                            {imgList.length}
                          </span>

                          <img
                            src={mainImg}
                            alt={prod.name}
                          />

                        </div>

                        <div className="admin-prod-body">

                          <span className="collection-tag">
                            {prod.collectionTag || 'Premium'}
                          </span>

                          <h4>
                            {prod.name}
                          </h4>

                          <p className="price">
                            PKR{' '}
                            {Number(prod.price).toLocaleString()}
                          </p>

                          {prod.description && (
                            <p className="admin-prod-desc">
                              {prod.description}
                            </p>
                          )}

                          {prod.specs?.length > 0 && (
                            <ul className="admin-prod-specs">

                              {prod.specs
                                .slice(0, 3)
                                .map((spec, i) => (
                                  <li key={i}>
                                    <i className="fa-solid fa-circle-check"></i>
                                    {' '}
                                    {spec}
                                  </li>
                                ))}

                            </ul>
                          )}

                        </div>

                        <div className="admin-prod-actions">

                          <button
                            type="button"
                            className="btn-admin-edit"
                            onClick={() =>
                              openEditModal(prod)
                            }
                          >
                            <i className="fa-solid fa-pen"></i>
                            {' '}
                            Edit
                          </button>

                          <button
                            type="button"
                            className="btn-admin-delete"
                            onClick={() =>
                              handleDeleteProduct(prod.id)
                            }
                          >
                            <i className="fa-solid fa-trash-can"></i>
                            {' '}
                            Remove
                          </button>

                        </div>

                      </div>
                    );
                  })

                )}

              </div>

            </div>

          </section>

          {/* ===================================================
              ADD PRODUCT
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'addView'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-plus"></i>
                  Create Product Listing
                </h3>
              </div>

              <form
                onSubmit={handleAddProductSubmit}
                className="admin-form"
              >

                <div className="admin-form-grid">

                  <div className="form-group">

                    <label>
                      Product Title
                    </label>

                    <input
                      type="text"
                      value={prodName}
                      onChange={(e) =>
                        setProdName(e.target.value)
                      }
                      placeholder="e.g., Slimline Card Holder"
                      required
                    />

                  </div>

                  <div className="form-group">

                    <label>
                      Category
                    </label>

                    <select
                      value={prodCategory}
                      onChange={(e) =>
                        setProdCategory(e.target.value)
                      }
                      required
                    >

                      {CATEGORIES.map((cat) => (
                        <option
                          key={cat.value}
                          value={cat.value}
                        >
                          {cat.label}
                        </option>
                      ))}

                    </select>

                  </div>

                  <div className="form-group">

                    <label>
                      Collection Tag
                    </label>

                    <input
                      type="text"
                      value={prodCollection}
                      onChange={(e) =>
                        setProdCollection(e.target.value)
                      }
                      placeholder="e.g., Everyday Elegance"
                      required
                    />

                  </div>

                  <div className="form-group">

                    <label>
                      Price (PKR)
                    </label>

                    <input
                      type="number"
                      value={prodPrice}
                      onChange={(e) =>
                        setProdPrice(e.target.value)
                      }
                      placeholder="e.g., 3500"
                      required
                    />

                  </div>

                </div>

                <div className="form-group">

                  <label>
                    Product Images
                    {' '}
                    (URL links ending in .jpg or .png)
                  </label>

                  {imageUrls.map((url, idx) => (

                    <div
                      key={idx}
                      className="image-url-row"
                    >

                      <input
                        type="url"
                        value={url}
                        onChange={(e) =>
                          handleImageUrlChange(
                            idx,
                            e.target.value
                          )
                        }
                        placeholder={
                          idx === 0
                            ? 'Primary image URL'
                            : 'Gallery image URL'
                        }
                        required={idx === 0}
                      />

                      {idx > 0 && (
                        <button
                          type="button"
                          className="btn-remove-url"
                          onClick={() =>
                            handleRemoveImageUrlField(idx)
                          }
                        >
                          <i className="fa-solid fa-xmark"></i>
                        </button>
                      )}

                    </div>

                  ))}

                  <button
                    type="button"
                    className="btn-add-image"
                    onClick={handleAddImageUrlField}
                  >
                    <i className="fa-solid fa-plus"></i>
                    {' '}
                    Add Gallery Image
                  </button>

                </div>

                <div className="form-group">

                  <label>
                    Short Description
                  </label>

                  <input
                    type="text"
                    value={prodDesc}
                    onChange={(e) =>
                      setProdDesc(e.target.value)
                    }
                    placeholder="Brief subtitle for product card"
                    required
                  />

                </div>

                <div className="form-group">

                  <label>
                    Specifications (one per line)
                  </label>

                  <textarea
                    value={prodSpecs}
                    onChange={(e) =>
                      setProdSpecs(e.target.value)
                    }
                    rows={4}
                    placeholder={
                      'Premium Genuine Leather\nSlim & Compact Pocket Fit\nMulti Card Slots Layout'
                    }
                    required
                  />

                </div>

                <button
                  type="submit"
                  className="btn-admin-submit"
                  disabled={loading}
                >
                  {loading
                    ? 'Publishing...'
                    : 'Publish Product'}
                </button>

              </form>

            </div>

          </section>

          {/* ===================================================
              HOME CONTENT
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'contentHome'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-house"></i>
                  Edit Home Page
                </h3>
              </div>

              <div className="content-form">

                <div className="form-group">
                  <label>Announcement Bar Text</label>

                  <textarea
                    value={
                      getContentForPage('home')
                        .announcementLines
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'announcementLines',
                        e.target.value
                      )
                    }
                    rows={2}
                    placeholder="Lines separated by | will scroll on announcement bar"
                  />
                </div>

                <div
                  style={{
                    border: '1px solid rgba(212, 175, 55, 0.35)',
                    borderRadius: 8,
                    padding: 20,
                    marginBottom: 24,
                    background: 'rgba(212, 175, 55, 0.05)',
                  }}
                >
                  <h4 style={{ marginBottom: 6 }}>
                    <i className="fa-solid fa-bolt"></i>
                    {' '}
                    Limited-Time Offer Banner
                  </h4>
                  <p style={{ fontSize: 13, opacity: 0.75, marginBottom: 16 }}>
                    Shows a banner with a countdown at the top of the home page.
                    Switch it off (or let the end date pass) and it disappears.
                  </p>

                  <div className="form-group">
                    <label
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="checkbox"
                        checked={getContentForPage('home').offerEnabled === true}
                        onChange={(e) =>
                          handleContentChange(
                            'home',
                            'offerEnabled',
                            e.target.checked
                          )
                        }
                        style={{ width: 'auto' }}
                      />
                      Show the offer banner on the home page
                    </label>
                  </div>

                  <div className="form-group">
                    <label>Badge Text</label>
                    <input
                      type="text"
                      value={getContentForPage('home').offerBadge || ''}
                      onChange={(e) =>
                        handleContentChange('home', 'offerBadge', e.target.value)
                      }
                      placeholder="Limited Time Offer"
                    />
                  </div>

                  <div className="form-group">
                    <label>Offer Title</label>
                    <input
                      type="text"
                      value={getContentForPage('home').offerTitle || ''}
                      onChange={(e) =>
                        handleContentChange('home', 'offerTitle', e.target.value)
                      }
                      placeholder="Flat 20% OFF on all leather wallets"
                    />
                  </div>

                  <div className="form-group">
                    <label>Offer Details (optional)</label>
                    <input
                      type="text"
                      value={getContentForPage('home').offerDescription || ''}
                      onChange={(e) =>
                        handleContentChange(
                          'home',
                          'offerDescription',
                          e.target.value
                        )
                      }
                      placeholder="Order on WhatsApp and mention this offer at checkout."
                    />
                  </div>

                  <div className="form-group">
                    <label>Button Text (leave empty to hide the button)</label>
                    <input
                      type="text"
                      value={getContentForPage('home').offerButtonText || ''}
                      onChange={(e) =>
                        handleContentChange(
                          'home',
                          'offerButtonText',
                          e.target.value
                        )
                      }
                      placeholder="Shop the Offer"
                    />
                  </div>

                  <div className="form-group">
                    <label>Button Link</label>
                    <input
                      type="text"
                      value={getContentForPage('home').offerButtonLink || ''}
                      onChange={(e) =>
                        handleContentChange(
                          'home',
                          'offerButtonLink',
                          e.target.value
                        )
                      }
                      placeholder="/collections  or  https://wa.me/92300XXXXXXX"
                    />
                  </div>

                  <div className="form-group">
                    <label>Offer Ends On (optional)</label>
                    <input
                      type="datetime-local"
                      value={offerIsoToLocalInput(
                        getContentForPage('home').offerEndsAt
                      )}
                      onChange={(e) =>
                        handleContentChange(
                          'home',
                          'offerEndsAt',
                          offerLocalInputToIso(e.target.value)
                        )
                      }
                    />
                    <small style={{ opacity: 0.7 }}>
                      Uses your device time. A countdown shows until this moment,
                      then the banner hides itself. Leave empty for no countdown.
                    </small>
                  </div>

                  <p style={{ fontSize: 12, opacity: 0.7 }}>
                    After editing, press &quot;Save Home Page&quot; at the bottom.
                  </p>
                </div>

                <div className="form-group">
                  <label>Hero Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('home')
                        .heroSubtitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'heroSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('home')
                        .heroTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'heroTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Description</label>

                  <textarea
                    value={
                      getContentForPage('home')
                        .heroDescription
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'heroDescription',
                        e.target.value
                      )
                    }
                    rows={2}
                  />
                </div>

                <div className="form-group">
                  <label>Hero Button Text</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('home')
                        .heroButtonText
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'heroButtonText',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Image URL</label>

                  <input
                    type="text"
                    value={getContentForPage('home').heroImage || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'heroImage',
                        e.target.value
                      )
                    }
                    placeholder="https://..."
                  />
                </div>

                <div className="form-group">
                  <label>Products Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('home')
                        .sectionTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'sectionTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Products Section Subtitle</label>

                  <textarea
                    rows={2}
                    value={getContentForPage('home').sectionSubtitle || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'sectionSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Features Section
                </h4>

                <div className="form-group">
                  <label>Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('home')
                        .featuresSectionTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'featuresSectionTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                {[1, 2, 3].map((n) => (

                  <div
                    key={n}
                    className="content-faq-block"
                  >

                    <h5
                      style={{
                        color: '#f5f0eb',
                        marginBottom: 8,
                      }}
                    >
                      Feature {n}
                    </h5>

                    <div className="form-group">
                      <label>
                        Icon (FontAwesome class)
                      </label>

                      <input
                        type="text"
                        value={
                          getContentForPage('home')[
                            `feature${n}Icon`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'home',
                            `feature${n}Icon`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>Title</label>

                      <input
                        type="text"
                        value={
                          getContentForPage('home')[
                            `feature${n}Title`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'home',
                            `feature${n}Title`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>Description</label>

                      <input
                        type="text"
                        value={
                          getContentForPage('home')[
                            `feature${n}Desc`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'home',
                            `feature${n}Desc`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Story Section
                </h4>

                <div className="form-group">
                  <label>Story Tag</label>

                  <input
                    type="text"
                    value={getContentForPage('home').storyTag || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'storyTag',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Story Title</label>

                  <input
                    type="text"
                    value={getContentForPage('home').storyTitle || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'storyTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Story Description</label>

                  <textarea
                    rows={3}
                    value={getContentForPage('home').storyDescription || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'storyDescription',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Story CTA Text</label>

                  <input
                    type="text"
                    value={getContentForPage('home').storyCtaText || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'home',
                        'storyCtaText',
                        e.target.value
                      )
                    }
                  />
                </div>

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() =>
                    handleSaveContent('home')
                  }
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading
                    ? 'Saving...'
                    : 'Save Home Page'}
                </button>

              </div>
            </div>

          </section>

          {/* ===================================================
              ABOUT CONTENT
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'contentAbout'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-building"></i>
                  Edit About Page
                </h3>
              </div>

              <div className="content-form">

                <div className="form-group">
                  <label>Hero Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .heroSubtitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'heroSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .heroTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'heroTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Description</label>

                  <textarea
                    value={
                      getContentForPage('about')
                        .heroDescription
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'heroDescription',
                        e.target.value
                      )
                    }
                    rows={3}
                  />
                </div>

                <div className="form-group">
                  <label>Story Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .storyTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'storyTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Story Paragraph 1</label>

                  <textarea
                    value={
                      getContentForPage('about')
                        .storyParagraph1
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'storyParagraph1',
                        e.target.value
                      )
                    }
                    rows={3}
                  />
                </div>

                <div className="form-group">
                  <label>Story Paragraph 2</label>

                  <textarea
                    value={
                      getContentForPage('about')
                        .storyParagraph2
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'storyParagraph2',
                        e.target.value
                      )
                    }
                    rows={3}
                  />
                </div>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>Established Year Badge</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('about')
                          .establishedYear
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'about',
                          'establishedYear',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Location</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('about')
                          .location
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'about',
                          'location',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Story Checklist
                </h4>

                {[1, 2, 3].map((n) => (

                  <div
                    key={n}
                    className="form-group"
                  >
                    <label>
                      Story Item {n}
                    </label>

                    <input
                      type="text"
                      value={
                        getContentForPage('about')[
                          `storyList${n}`
                        ]
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'about',
                          `storyList${n}`,
                          e.target.value
                        )
                      }
                    />
                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Values Section
                </h4>

                <div className="form-group">
                  <label>Section Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .valuesSectionSubtitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'valuesSectionSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .valuesSectionTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'valuesSectionTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Section Description</label>

                  <textarea
                    value={
                      getContentForPage('about')
                        .valuesSectionDesc
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'valuesSectionDesc',
                        e.target.value
                      )
                    }
                    rows={2}
                  />
                </div>

                {[1, 2, 3, 4].map((n) => (

                  <div
                    key={n}
                    className="content-faq-block"
                  >

                    <h5
                      style={{
                        color: '#f5f0eb',
                        marginBottom: 8,
                      }}
                    >
                      Value {n}
                    </h5>

                    <div className="admin-form-grid">

                      <div className="form-group">
                        <label>
                          Icon (FontAwesome)
                        </label>

                        <input
                          type="text"
                          value={
                            getContentForPage('about')[
                              `value${n}Icon`
                            ]
                          }
                          onChange={(e) =>
                            handleContentChange(
                              'about',
                              `value${n}Icon`,
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Title</label>

                        <input
                          type="text"
                          value={
                            getContentForPage('about')[
                              `value${n}Title`
                            ]
                          }
                          onChange={(e) =>
                            handleContentChange(
                              'about',
                              `value${n}Title`,
                              e.target.value
                            )
                          }
                        />
                      </div>

                    </div>

                    <div className="form-group">
                      <label>Description</label>

                      <textarea
                        value={
                          getContentForPage('about')[
                            `value${n}Desc`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'about',
                            `value${n}Desc`,
                            e.target.value
                          )
                        }
                        rows={2}
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Stats Section
                </h4>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>Section Subtitle</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('about')
                          .statsSectionSubtitle
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'about',
                          'statsSectionSubtitle',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Section Title</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('about')
                          .statsSectionTitle
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'about',
                          'statsSectionTitle',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                {[1, 2, 3, 4].map((n) => (

                  <div
                    key={n}
                    className="admin-form-grid"
                  >

                    <div className="form-group">
                      <label>
                        Stat {n} Value
                      </label>

                      <input
                        type="text"
                        value={
                          getContentForPage('about')[
                            `stat${n}Value`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'about',
                            `stat${n}Value`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        Stat {n} Label
                      </label>

                      <input
                        type="text"
                        value={
                          getContentForPage('about')[
                            `stat${n}Label`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'about',
                            `stat${n}Label`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Process Section
                </h4>

                <div className="form-group">
                  <label>Section Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .processSectionSubtitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'processSectionSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .processSectionTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'processSectionTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Section Description</label>

                  <textarea
                    value={
                      getContentForPage('about')
                        .processSectionDesc
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'processSectionDesc',
                        e.target.value
                      )
                    }
                    rows={2}
                  />
                </div>

                {[1, 2, 3, 4].map((n) => (

                  <div
                    key={n}
                    className="content-faq-block"
                  >

                    <h5
                      style={{
                        color: '#f5f0eb',
                        marginBottom: 8,
                      }}
                    >
                      Step {n}
                    </h5>

                    <div className="form-group">
                      <label>Title</label>

                      <input
                        type="text"
                        value={
                          getContentForPage('about')[
                            `step${n}Title`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'about',
                            `step${n}Title`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>Description</label>

                      <textarea
                        value={
                          getContentForPage('about')[
                            `step${n}Desc`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'about',
                            `step${n}Desc`,
                            e.target.value
                          )
                        }
                        rows={2}
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  CTA Section
                </h4>

                <div className="form-group">
                  <label>CTA Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .ctaSubtitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'ctaSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>CTA Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('about')
                        .ctaTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'ctaTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>CTA Description</label>

                  <textarea
                    value={
                      getContentForPage('about')
                        .ctaDesc
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'about',
                        'ctaDesc',
                        e.target.value
                      )
                    }
                    rows={2}
                  />
                </div>

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() =>
                    handleSaveContent('about')
                  }
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading
                    ? 'Saving...'
                    : 'Save About Page'}
                </button>

              </div>
            </div>

          </section>

          {/* ===================================================
              CONTACT CONTENT
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'contentContact'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-address-book"></i>
                  Edit Contact Page
                </h3>
              </div>

              <div className="content-form">

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    marginBottom: '16px',
                  }}
                >
                  Hero Section
                </h4>

                <div className="form-group">
                  <label>Hero Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('contact')
                        .heroSubtitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'contact',
                        'heroSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('contact')
                        .heroTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'contact',
                        'heroTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Description</label>

                  <textarea
                    value={
                      getContentForPage('contact')
                        .heroDescription
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'contact',
                        'heroDescription',
                        e.target.value
                      )
                    }
                    rows={2}
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Reach Section
                </h4>

                <div className="form-group">
                  <label>Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('contact')
                        .reachTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'contact',
                        'reachTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Section Description</label>

                  <textarea
                    value={
                      getContentForPage('contact')
                        .reachDesc
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'contact',
                        'reachDesc',
                        e.target.value
                      )
                    }
                    rows={2}
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Contact Details
                </h4>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>Phone Number</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .phone
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'phone',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Email Address</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .email
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'email',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>
                      WhatsApp Number (no + sign)
                    </label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .whatsapp
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'whatsapp',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Location</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .location
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'location',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Business Hours
                </h4>

                <div className="form-group">
                  <label>Section Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('contact')
                        .businessHoursTitle
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'contact',
                        'businessHoursTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>Day Range 1</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .hoursDay1
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'hoursDay1',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Time Range 1</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .hoursTime1
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'hoursTime1',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                <div className="admin-form-grid">

                  <div className="form-group">
                    <label>Day Range 2</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .hoursDay2
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'hoursDay2',
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="form-group">
                    <label>Time Range 2</label>

                    <input
                      type="text"
                      value={
                        getContentForPage('contact')
                          .hoursTime2
                      }
                      onChange={(e) =>
                        handleContentChange(
                          'contact',
                          'hoursTime2',
                          e.target.value
                        )
                      }
                    />
                  </div>

                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  FAQ Section
                </h4>

                {[1, 2, 3].map((n) => (

                  <div
                    key={n}
                    className="content-faq-block"
                  >

                    <div className="form-group">
                      <label>
                        FAQ {n} - Question
                      </label>

                      <input
                        type="text"
                        value={
                          getContentForPage('contact')[
                            `faq${n}Question`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'contact',
                            `faq${n}Question`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        FAQ {n} - Answer
                      </label>

                      <textarea
                        value={
                          getContentForPage('contact')[
                            `faq${n}Answer`
                          ]
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'contact',
                            `faq${n}Answer`,
                            e.target.value
                          )
                        }
                        rows={2}
                      />
                    </div>

                  </div>

                ))}

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() =>
                    handleSaveContent('contact')
                  }
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading
                    ? 'Saving...'
                    : 'Save Contact Page'}
                </button>

              </div>
            </div>

          </section>

          {/* ===================================================
              POLICIES
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'contentPolicies'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">

                <h3>
                  <i className="fa-solid fa-file-lines"></i>
                  Edit Policies & Info Pages
                </h3>

                <div className="policy-tabs">

                  <button
                    type="button"
                    className={`policy-tab ${
                      contentPage === 'shipping'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      setContentPage('shipping')
                    }
                  >
                    Shipping
                  </button>

                  <button
                    type="button"
                    className={`policy-tab ${
                      contentPage === 'warranty'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      setContentPage('warranty')
                    }
                  >
                    Warranty
                  </button>

                  <button
                    type="button"
                    className={`policy-tab ${
                      contentPage === 'leathercare'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      setContentPage('leathercare')
                    }
                  >
                    Leather Care
                  </button>

                </div>
              </div>

              <div className="content-form">

                <div className="form-group">

                  <label>
                    Page Title
                  </label>

                  <input
                    type="text"
                    value={
                      getContentForPage(contentPage)
                        .title || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        contentPage,
                        'title',
                        e.target.value
                      )
                    }
                  />

                </div>

                <div className="form-group">

                  <label>
                    Page Content
                  </label>

                  <textarea
                    value={
                      getContentForPage(contentPage)
                        .content || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        contentPage,
                        'content',
                        e.target.value
                      )
                    }
                    rows={12}
                    placeholder="Write your page content here. Use blank lines to separate paragraphs."
                  />

                </div>

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() =>
                    handleSaveContent(contentPage)
                  }
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading
                    ? 'Saving...'
                    : `Save ${
                        contentPage
                          .charAt(0)
                          .toUpperCase() +
                        contentPage.slice(1)
                      } Page`}
                </button>

              </div>
            </div>

          </section>

          {/* ===================================================
              CATALOG PAGE CONTENT
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'contentCatalog'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">

                <h3>
                  <i className="fa-solid fa-store"></i>
                  Edit Catalog Pages
                </h3>

                <div className="policy-tabs">

                  <button
                    type="button"
                    className={`policy-tab ${
                      catalogPage === 'wallets'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      setCatalogPage('wallets')
                    }
                  >
                    Wallets
                  </button>

                  <button
                    type="button"
                    className={`policy-tab ${
                      catalogPage === 'accessories'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      setCatalogPage('accessories')
                    }
                  >
                    Accessories
                  </button>

                  <button
                    type="button"
                    className={`policy-tab ${
                      catalogPage === 'collections'
                        ? 'active'
                        : ''
                    }`}
                    onClick={() =>
                      setCatalogPage('collections')
                    }
                  >
                    Collections
                  </button>

                </div>
              </div>

              <div className="content-form">

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    marginBottom: '16px',
                  }}
                >
                  Hero Section
                </h4>

                <div className="form-group">
                  <label>Hero Subtitle</label>

                  <input
                    type="text"
                    value={
                      getContentForPage(catalogPage)
                        .heroSubtitle || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'heroSubtitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Title</label>

                  <input
                    type="text"
                    value={
                      getContentForPage(catalogPage)
                        .heroTitle || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'heroTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Hero Description</label>

                  <textarea
                    value={
                      getContentForPage(catalogPage)
                        .heroDescription || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'heroDescription',
                        e.target.value
                      )
                    }
                    rows={3}
                  />
                </div>

                <div className="form-group">
                  <label>Hero Button Text</label>

                  <input
                    type="text"
                    value={
                      getContentForPage(catalogPage)
                        .heroButtonText || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'heroButtonText',
                        e.target.value
                      )
                    }
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Brand Strip (4 Features)
                </h4>

                {[1, 2, 3, 4].map((n) => (

                  <div
                    key={n}
                    className="content-faq-block"
                  >

                    <h5
                      style={{
                        color: '#f5f0eb',
                        marginBottom: 8,
                      }}
                    >
                      Strip Item {n}
                    </h5>

                    <div className="admin-form-grid">

                      <div className="form-group">
                        <label>
                          Icon (FontAwesome)
                        </label>

                        <input
                          type="text"
                          value={
                            getContentForPage(
                              catalogPage
                            )[
                              `strip${n}Icon`
                            ] || ''
                          }
                          onChange={(e) =>
                            handleContentChange(
                              catalogPage,
                              `strip${n}Icon`,
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Title</label>

                        <input
                          type="text"
                          value={
                            getContentForPage(
                              catalogPage
                            )[
                              `strip${n}Title`
                            ] || ''
                          }
                          onChange={(e) =>
                            handleContentChange(
                              catalogPage,
                              `strip${n}Title`,
                              e.target.value
                            )
                          }
                        />
                      </div>

                    </div>

                    <div className="form-group">
                      <label>Description</label>

                      <textarea
                        value={
                          getContentForPage(
                            catalogPage
                          )[
                            `strip${n}Desc`
                          ] || ''
                        }
                        onChange={(e) =>
                          handleContentChange(
                            catalogPage,
                            `strip${n}Desc`,
                            e.target.value
                          )
                        }
                        rows={2}
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Showcase Section
                </h4>

                <div className="form-group">
                  <label>
                    Showcase Section Title
                  </label>

                  <input
                    type="text"
                    value={
                      getContentForPage(catalogPage)
                        .showcaseTitle || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'showcaseTitle',
                        e.target.value
                      )
                    }
                  />
                </div>

                {[1, 2, 3, 4].map((n) => (

                  <div
                    key={n}
                    className="content-faq-block"
                  >

                    <h5
                      style={{
                        color: '#f5f0eb',
                        marginBottom: 8,
                      }}
                    >
                      Showcase Item {n}
                    </h5>

                    <div className="admin-form-grid">

                      <div className="form-group">
                        <label>Icon (FontAwesome)</label>

                        <input
                          type="text"
                          value={
                            getContentForPage(
                              catalogPage
                            )[
                              `showcase${n}Icon`
                            ] || ''
                          }
                          onChange={(e) =>
                            handleContentChange(
                              catalogPage,
                              `showcase${n}Icon`,
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="form-group">
                        <label>Title</label>

                        <input
                          type="text"
                          value={
                            getContentForPage(
                              catalogPage
                            )[
                              `showcase${n}Title`
                            ] || ''
                          }
                          onChange={(e) =>
                            handleContentChange(
                              catalogPage,
                              `showcase${n}Title`,
                              e.target.value
                            )
                          }
                        />
                      </div>

                    </div>

                    <div className="form-group">
                      <label>Description</label>

                      <textarea
                        value={
                          getContentForPage(
                            catalogPage
                          )[
                            `showcase${n}Desc`
                          ] || ''
                        }
                        onChange={(e) =>
                          handleContentChange(
                            catalogPage,
                            `showcase${n}Desc`,
                            e.target.value
                          )
                        }
                        rows={2}
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Products Section
                </h4>

                <div className="form-group">

                  <label>
                    Products Section Title
                  </label>

                  <input
                    type="text"
                    value={
                      getContentForPage(catalogPage)
                        .productsSectionTitle || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'productsSectionTitle',
                        e.target.value
                      )
                    }
                  />

                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  CTA Section
                </h4>

                <div className="form-group">

                  <label>
                    CTA Title
                  </label>

                  <input
                    type="text"
                    value={
                      getContentForPage(catalogPage)
                        .ctaTitle || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'ctaTitle',
                        e.target.value
                      )
                    }
                  />

                </div>

                <div className="form-group">

                  <label>
                    CTA Description
                  </label>

                  <textarea
                    value={
                      getContentForPage(catalogPage)
                        .ctaDesc || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        catalogPage,
                        'ctaDesc',
                        e.target.value
                      )
                    }
                    rows={2}
                  />

                </div>

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() =>
                    handleSaveContent(catalogPage)
                  }
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading
                    ? 'Saving...'
                    : `Save ${
                        catalogPage
                          .charAt(0)
                          .toUpperCase() +
                        catalogPage.slice(1)
                      } Page`}
                </button>

              </div>
            </div>

          </section>

          {/* ===================================================
              FOOTER
          ==================================================== */}

          <section
            className={`admin-view ${
              activeTab === 'contentFooter'
                ? 'active-view'
                : ''
            }`}
          >

            <div className="admin-card">

              <div className="admin-card-header">
                <h3>
                  <i className="fa-solid fa-columns"></i>
                  Edit Footer & Global Settings
                </h3>
              </div>

              <div className="content-form">

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    marginBottom: '16px',
                  }}
                >
                  Footer Branding
                </h4>

                <div className="form-group">
                  <label>Tagline</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .tagline || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'tagline',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Description</label>

                  <textarea
                    rows={3}
                    value={getContentForPage('footer').description || ''}
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'description',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Copyright Text</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .copyrightText || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'copyrightText',
                        e.target.value
                      )
                    }
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Social Media Links
                </h4>

                <div className="form-group">
                  <label>Instagram URL</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .instagramUrl || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'instagramUrl',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>TikTok URL</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .tiktokUrl || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'tiktokUrl',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Facebook URL</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .facebookUrl || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'facebookUrl',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>WhatsApp URL</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .whatsappUrl || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'whatsappUrl',
                        e.target.value
                      )
                    }
                  />
                </div>

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Customer Service Links
                </h4>

                {[1, 2, 3, 4].map((n) => (

                  <div
                    key={n}
                    className="admin-form-grid"
                  >

                    <div className="form-group">
                      <label>
                        Link {n} Text
                      </label>

                      <input
                        type="text"
                        value={
                          getContentForPage(
                            'footer'
                          )[
                            `footerLink${n}`
                          ] || ''
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'footer',
                            `footerLink${n}`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        Link {n} URL
                      </label>

                      <input
                        type="text"
                        value={
                          getContentForPage(
                            'footer'
                          )[
                            `footerLink${n}Url`
                          ] || ''
                        }
                        onChange={(e) =>
                          handleContentChange(
                            'footer',
                            `footerLink${n}Url`,
                            e.target.value
                          )
                        }
                      />
                    </div>

                  </div>

                ))}

                <h4
                  style={{
                    color: 'var(--accent-gold)',
                    margin: '24px 0 16px',
                  }}
                >
                  Contact Info (Footer)
                </h4>

                <div className="form-group">
                  <label>Phone</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .contactPhone || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'contactPhone',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Email</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .contactEmail || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'contactEmail',
                        e.target.value
                      )
                    }
                  />
                </div>

                <div className="form-group">
                  <label>Location</label>

                  <input
                    type="text"
                    value={
                      getContentForPage('footer')
                        .contactLocation || ''
                    }
                    onChange={(e) =>
                      handleContentChange(
                        'footer',
                        'contactLocation',
                        e.target.value
                      )
                    }
                  />
                </div>

                <button
                  type="button"
                  className="btn-admin-submit"
                  onClick={() =>
                    handleSaveContent('footer')
                  }
                  disabled={contentLoading}
                >
                  <i className="fa-solid fa-floppy-disk"></i>
                  {' '}
                  {contentLoading
                    ? 'Saving...'
                    : 'Save Footer Settings'}
                </button>

              </div>
            </div>

          </section>

        </main>
      </div>

      {/* =======================================================
          EDIT PRODUCT MODAL
      ======================================================== */}

      {isEditModalOpen && (

        <div
          className="admin-modal-overlay"
          onClick={() =>
            setIsEditModalOpen(false)
          }
        >

          <div
            className="admin-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <h3>
              <i className="fa-solid fa-pen-to-square"></i>
              Edit Product
            </h3>

            <form onSubmit={handleEditSubmit}>

              <div className="form-group">

                <label>
                  Product Name
                </label>

                <input
                  type="text"
                  value={editName}
                  onChange={(e) =>
                    setEditName(e.target.value)
                  }
                  required
                />

              </div>

              <div className="admin-modal-row">

                <div className="form-group">

                  <label>
                    Category
                  </label>

                  <select
                    value={editCategory}
                    onChange={(e) =>
                      setEditCategory(e.target.value)
                    }
                    required
                  >

                    {CATEGORIES.map((cat) => (
                      <option
                        key={cat.value}
                        value={cat.value}
                      >
                        {cat.label}
                      </option>
                    ))}

                  </select>

                </div>

                <div className="form-group">

                  <label>
                    Price (PKR)
                  </label>

                  <input
                    type="number"
                    value={editPrice}
                    onChange={(e) =>
                      setEditPrice(e.target.value)
                    }
                    required
                  />

                </div>

              </div>

              <div className="form-group">

                <label>
                  Collection Tag
                </label>

                <input
                  type="text"
                  value={editCollection}
                  onChange={(e) =>
                    setEditCollection(e.target.value)
                  }
                  required
                />

              </div>

              <div className="form-group">

                <label>
                  Description
                </label>

                <textarea
                  value={editDescription}
                  onChange={(e) =>
                    setEditDescription(e.target.value)
                  }
                  rows={2}
                  required
                />

              </div>

              <div className="form-group">

                <label>
                  Specifications (one per line)
                </label>

                <textarea
                  value={editSpecs}
                  onChange={(e) =>
                    setEditSpecs(e.target.value)
                  }
                  rows={3}
                  placeholder={
                    'Premium Genuine Leather\nSlim & Compact Pocket Fit'
                  }
                />

              </div>

              <div className="form-group">

                <label>
                  Product Images (URL links)
                </label>

                {editImageUrls.map((url, idx) => (

                  <div
                    key={idx}
                    className="image-url-row"
                  >

                    <input
                      type="url"
                      value={url}
                      onChange={(e) => {

                        const updated = [
                          ...editImageUrls,
                        ];

                        updated[idx] =
                          e.target.value;

                        setEditImageUrls(
                          updated
                        );
                      }}
                      placeholder={
                        idx === 0
                          ? 'Primary image URL'
                          : 'Gallery image URL'
                      }
                      required={idx === 0}
                    />

                    {idx > 0 && (

                      <button
                        type="button"
                        className="btn-remove-url"
                        onClick={() =>
                          setEditImageUrls(
                            editImageUrls.filter(
                              (_, i) =>
                                i !== idx
                            )
                          )
                        }
                      >
                        <i className="fa-solid fa-xmark"></i>
                      </button>

                    )}

                  </div>

                ))}

                <button
                  type="button"
                  className="btn-add-image"
                  onClick={() =>
                    setEditImageUrls([
                      ...editImageUrls,
                      '',
                    ])
                  }
                >
                  <i className="fa-solid fa-plus"></i>
                  {' '}
                  Add Image
                </button>

              </div>

              <div className="admin-modal-actions">

                <button
                  type="button"
                  className="btn-modal-cancel"
                  onClick={() =>
                    setIsEditModalOpen(false)
                  }
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="btn-modal-save"
                  disabled={loading}
                >
                  {loading
                    ? 'Saving...'
                    : 'Save Changes'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* =======================================================
          FORGOT PASSCODE
      ======================================================== */}

      {isResetModalOpen && (

        <div
          className="admin-modal-overlay"
          onClick={() => setIsResetModalOpen(false)}
        >

          <div
            className="admin-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <h3>
              <i className="fa-solid fa-key"></i>
              Reset admin passcode
            </h3>

            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', lineHeight: 1.7 }}>
              We will send a one-time recovery link to your admin email address.
              Open that link and choose a new passcode.
            </p>

            <div className="admin-modal-actions">

              <button
                type="button"
                className="btn-modal-cancel"
                onClick={() => setIsResetModalOpen(false)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="btn-modal-save"
                disabled={sendingReset}
                onClick={handleSendResetEmail}
              >
                {sendingReset ? 'Sending...' : 'Send recovery email'}
              </button>

            </div>

          </div>

        </div>

      )}

      {/* =======================================================
          SET NEW PASSCODE
      ======================================================== */}

      {recoveryToken && (

        <div className="admin-modal-overlay">

          <div className="admin-modal">

            <h3>
              <i className="fa-solid fa-shield-halved"></i>
              Choose a new passcode
            </h3>

            <form onSubmit={handleSetNewPasscode}>

              <div className="form-group">

                <label>New passcode</label>

                <input
                  type="password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  minLength={8}
                  required
                  autoFocus
                />

              </div>

              <div className="form-group">

                <label>Confirm new passcode</label>

                <input
                  type="password"
                  value={confirmPasscode}
                  onChange={(e) => setConfirmPasscode(e.target.value)}
                  minLength={8}
                  required
                />

              </div>

              <div className="admin-modal-actions">

                <button
                  type="submit"
                  className="btn-modal-save"
                  disabled={savingPasscode}
                >
                  {savingPasscode ? 'Saving...' : 'Save new passcode'}
                </button>

              </div>

            </form>

          </div>

        </div>

      )}

      {/* =======================================================
          TOAST
      ======================================================== */}

      {toast && (

        <div
          className={`admin-toast admin-toast--${toast.type}`}
        >

          <i
            className={`fa-solid ${
              toast.type === 'success'
                ? 'fa-circle-check'
                : 'fa-circle-exclamation'
            }`}
          ></i>

          {toast.message}

        </div>

      )}

    </div>
  );
}