export const DEFAULT_COMMERCE = {
  worldwideDeliveryEnabled: true,
  deliveryQuoteRequired: true,
  domesticDeliveryChargePkr: 250,
  deliveryConfirmationText: 'Confirm the exact shipping charge on WhatsApp before payment.',
  internationalDeliveryNote: 'International shipping is quoted by destination. Import duties and taxes are confirmed separately where applicable.',
  dispatchEstimate: 'Dispatch within 24 hours after verification',
  currencyMarginPkr: 500,
  currencySelectorLabel: 'Currency / country',
  ratesUpdatedLabel: 'Indicative rates',
  ratesNote: 'International prices include a PKR margin before conversion. Rates are editable and the final order total is confirmed on WhatsApp.',
  currencies: [
    { code: 'PKR', symbol: 'Rs', locale: 'en-PK', rate: 1 },
    { code: 'USD', symbol: '$', locale: 'en-US', rate: 0.00355 },
    { code: 'EUR', symbol: '€', locale: 'de-DE', rate: 0.0033 },
    { code: 'GBP', symbol: '£', locale: 'en-GB', rate: 0.003 },
    { code: 'AED', symbol: 'AED', locale: 'en-AE', rate: 0.013 },
    { code: 'SAR', symbol: 'SAR', locale: 'en-SA', rate: 0.0133 },
    { code: 'CAD', symbol: 'CA$', locale: 'en-CA', rate: 0.0049 },
    { code: 'AUD', symbol: 'A$', locale: 'en-AU', rate: 0.0053 },
    { code: 'JPY', symbol: '¥', locale: 'ja-JP', rate: 0.55 },
    { code: 'CNY', symbol: 'CN¥', locale: 'zh-CN', rate: 0.0255 },
    { code: 'INR', symbol: '₹', locale: 'en-IN', rate: 0.31 },
    { code: 'TRY', symbol: '₺', locale: 'tr-TR', rate: 0.12 },
    { code: 'CHF', symbol: 'CHF', locale: 'de-CH', rate: 0.0031 },
    { code: 'NZD', symbol: 'NZ$', locale: 'en-NZ', rate: 0.006 },
  ],
  countries: [
    { code: 'PK', name: 'Pakistan', currency: 'PKR', enabled: true },
    { code: 'US', name: 'United States', currency: 'USD', enabled: true },
    { code: 'CA', name: 'Canada', currency: 'CAD', enabled: true },
    { code: 'MX', name: 'Mexico', currency: 'USD', enabled: true },
    { code: 'PA', name: 'Panama', currency: 'USD', enabled: true },
    { code: 'DO', name: 'Dominican Republic', currency: 'USD', enabled: true },
    { code: 'GT', name: 'Guatemala', currency: 'USD', enabled: true },
    { code: 'CR', name: 'Costa Rica', currency: 'USD', enabled: true },
    { code: 'GB', name: 'United Kingdom', currency: 'GBP', enabled: true },
    { code: 'IE', name: 'Ireland', currency: 'GBP', enabled: true },
    { code: 'AT', name: 'Austria', currency: 'EUR', enabled: true },
    { code: 'BE', name: 'Belgium', currency: 'EUR', enabled: true },
    { code: 'HR', name: 'Croatia', currency: 'EUR', enabled: true },
    { code: 'CY', name: 'Cyprus', currency: 'EUR', enabled: true },
    { code: 'EE', name: 'Estonia', currency: 'EUR', enabled: true },
    { code: 'FI', name: 'Finland', currency: 'EUR', enabled: true },
    { code: 'FR', name: 'France', currency: 'EUR', enabled: true },
    { code: 'DE', name: 'Germany', currency: 'EUR', enabled: true },
    { code: 'GR', name: 'Greece', currency: 'EUR', enabled: true },
    { code: 'IT', name: 'Italy', currency: 'EUR', enabled: true },
    { code: 'LV', name: 'Latvia', currency: 'EUR', enabled: true },
    { code: 'LT', name: 'Lithuania', currency: 'EUR', enabled: true },
    { code: 'LU', name: 'Luxembourg', currency: 'EUR', enabled: true },
    { code: 'MT', name: 'Malta', currency: 'EUR', enabled: true },
    { code: 'NL', name: 'Netherlands', currency: 'EUR', enabled: true },
    { code: 'PT', name: 'Portugal', currency: 'EUR', enabled: true },
    { code: 'SK', name: 'Slovakia', currency: 'EUR', enabled: true },
    { code: 'SI', name: 'Slovenia', currency: 'EUR', enabled: true },
    { code: 'ES', name: 'Spain', currency: 'EUR', enabled: true },
    { code: 'AE', name: 'United Arab Emirates', currency: 'AED', enabled: true },
    { code: 'SA', name: 'Saudi Arabia', currency: 'SAR', enabled: true },
    { code: 'QA', name: 'Qatar', currency: 'SAR', enabled: true },
    { code: 'KW', name: 'Kuwait', currency: 'SAR', enabled: true },
    { code: 'BH', name: 'Bahrain', currency: 'SAR', enabled: true },
    { code: 'OM', name: 'Oman', currency: 'SAR', enabled: true },
    { code: 'AU', name: 'Australia', currency: 'AUD', enabled: true },
    { code: 'NZ', name: 'New Zealand', currency: 'NZD', enabled: true },
    { code: 'JP', name: 'Japan', currency: 'JPY', enabled: true },
    { code: 'CN', name: 'China', currency: 'CNY', enabled: true },
    { code: 'HK', name: 'Hong Kong', currency: 'CNY', enabled: true },
    { code: 'MO', name: 'Macau', currency: 'CNY', enabled: true },
    { code: 'TW', name: 'Taiwan', currency: 'CNY', enabled: true },
    { code: 'IN', name: 'India', currency: 'INR', enabled: true },
    { code: 'TR', name: 'Türkiye', currency: 'TRY', enabled: true },
    { code: 'CH', name: 'Switzerland', currency: 'CHF', enabled: true },
    { code: 'LI', name: 'Liechtenstein', currency: 'CHF', enabled: true },
  ],
};

export const DEFAULT_HOME = {
  heroSubtitle: 'UM-AREX LEATHER',
  heroTitle: 'CRAFTED FOR LEGACY',
  heroDescription: 'Discover premium leather goods crafted with timeless elegance, refined details, and exceptional attention to quality.',
  heroButtonText: 'EXPLORE COLLECTION',
  heroImage: 'https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=1600&q=80',
  sectionTitle: 'SIGNATURE COLLECTION',
  sectionSubtitle: 'A refined selection of premium leather pieces designed for everyday elegance.',
  announcementLines: 'Premium Handcrafted Leather | Quality You Can Trust | Worldwide Delivery Available',
  offerEnabled: false,
  offerBadge: 'Limited Time Offer',
  offerTitle: 'Flat 20% OFF on all leather wallets',
  offerDescription: 'Order on WhatsApp and mention this offer at checkout.',
  offerButtonText: 'Shop the Offer',
  offerButtonLink: '/collections',
  offerEndsAt: '',
  featuresSectionTitle: 'Why Choose UM-AREX',
  feature1Icon: 'fa-solid fa-gem',
  feature1Title: 'Premium Quality',
  feature1Desc: 'Carefully selected materials and premium craftsmanship for lasting quality.',
  feature2Icon: 'fa-solid fa-scroll',
  feature2Title: 'Timeless Heritage',
  feature2Desc: 'Classic designs created to remain elegant beyond changing trends.',
  feature3Icon: 'fa-solid fa-scissors',
  feature3Title: 'Crafted With Detail',
  feature3Desc: 'Every piece is finished with attention to detail and refined craftsmanship.',
  storyTag: 'UM-AREX LEATHER',
  storyTitle: 'WHERE QUALITY MEETS ELEGANCE',
  storyDescription: 'From everyday essentials to refined accessories, UM-AREX Leather brings together craftsmanship, functionality, and timeless style.',
  storyCtaText: 'DISCOVER OUR STORY',
};

export const DEFAULT_ABOUT = {
  heroSubtitle: 'Our Heritage',
  heroTitle: 'The Essence of UM-AREX',
  heroDescription: 'A Pakistani leather house devoted to craftsmanship, quality, and timeless style — creating wallets and accessories for those who value the finer details.',
  storyTitle: 'Built on Craft, Defined by Quality',
  storyParagraph1: 'UM-AREX was founded with a clear purpose: to deliver premium leather goods that combine traditional craftsmanship with modern elegance. Based in Shakargarh, we serve customers across Pakistan with products designed to last.',
  storyParagraph2: 'From selecting the finest hides to the final stitch, every UM-AREX piece reflects our commitment to excellence. We believe luxury is not about excess — it is about materials that age beautifully, construction that endures, and service you can trust.',
  establishedYear: 'Est. 2024',
  location: 'Shakargarh, Pakistan',
  valuesSectionSubtitle: 'What We Stand For',
  valuesSectionTitle: 'Our Core Values',
  valuesSectionDesc: 'The principles that guide every product we create and every customer we serve.',
  value1Icon: 'fa-solid fa-gem',
  value1Title: 'Premium Quality',
  value1Desc: 'Full-grain leather sourced from select tanneries, chosen for durability, texture, and lasting character.',
  value2Icon: 'fa-solid fa-scissors',
  value2Title: 'Handcrafted Detail',
  value2Desc: 'Each wallet and accessory is finished by skilled artisans with precise stitching and refined edge work.',
  value3Icon: 'fa-solid fa-leaf',
  value3Title: 'Timeless Design',
  value3Desc: 'Classic silhouettes that transcend trends — made to complement your lifestyle for years to come.',
  value4Icon: 'fa-solid fa-shield-halved',
  value4Title: 'Trusted Service',
  value4Desc: 'Nationwide delivery within 24 hours and dedicated support through WhatsApp, phone, and email.',
  statsSectionSubtitle: 'By The Numbers',
  statsSectionTitle: 'Our Impact',
  stat1Value: '5000+',
  stat1Label: 'Happy Customers',
  stat2Value: '24hr',
  stat2Label: 'Dispatch Time',
  stat3Value: '100%',
  stat3Label: 'Hand-Finished',
  stat4Value: 'PK',
  stat4Label: 'Nationwide Delivery',
  processSectionSubtitle: 'How We Create',
  processSectionTitle: 'The Craftsmanship Process',
  processSectionDesc: 'From raw leather to a finished piece — every step is handled with care and precision.',
  step1Title: 'Material Selection',
  step1Desc: 'We inspect every hide for consistency, grain quality, and structural integrity before production begins.',
  step2Title: 'Precision Cutting',
  step2Desc: 'Patterns are cut with accuracy to minimize waste and ensure each piece maintains its intended form.',
  step3Title: 'Artisan Assembly',
  step3Desc: 'Experienced craftspeople stitch, burnish, and assemble each product with meticulous attention to detail.',
  step4Title: 'Quality Inspection',
  step4Desc: 'Every item passes a final review before packaging — ensuring it meets the UM-AREX standard of excellence.',
  storyList1: 'Full-grain and top-grain leather collections',
  storyList2: 'Hand-finished wallets and accessories',
  storyList3: 'Custom orders available on request',
  ctaSubtitle: 'Experience UM-AREX',
  ctaTitle: 'Discover Our Collection',
  ctaDesc: 'Browse our latest wallets and accessories, or reach out for custom orders and personalized recommendations from our team.',
};

export const DEFAULT_CONTACT = {
  phone: '+92 327 9595329',
  email: 'umarex.store1@gmail.com',
  whatsapp: '923279595329',
  location: 'Shakargarh, Pakistan',
  heroSubtitle: 'Customer Support',
  heroTitle: 'Contact UM-AREX',
  heroDescription: 'Questions about our leather collections, orders, or custom craftsmanship? Our team is here to assist you with a personalized response.',
  reachTitle: 'Reach Our Team',
  reachDesc: 'Prefer a direct line? Connect with us through any channel below. For the fastest reply, message us on WhatsApp.',
  businessHoursTitle: 'Business Hours',
  hoursDay1: 'Monday – Saturday',
  hoursTime1: '10:00 AM – 8:00 PM',
  hoursDay2: 'Sunday',
  hoursTime2: '12:00 PM – 6:00 PM',
  faq1Question: 'What are your delivery charges and timeline?',
  faq1Answer: 'Nationwide delivery is Rs 250/- payable in advance. Orders are dispatched within 24 hours of confirmation.',
  faq2Question: 'Do you accept custom leather orders?',
  faq2Answer: 'Yes. Share your requirements via the form or WhatsApp and our team will provide a quote and production timeline.',
  faq3Question: 'What is your response time?',
  faq3Answer: 'We aim to respond to all inquiries within 24 hours on business days. WhatsApp messages typically receive a faster reply.',
};

export const DEFAULT_SHIPPING = {
  title: 'Shipping & Returns',
  content: 'We offer nationwide delivery across Pakistan.\n\nDelivery Charges: PKR 250 (payable in advance)\nDispatch Time: Within 24 hours of order confirmation\nEstimated Delivery: 2-4 business days depending on your city\n\nReturns Policy:\nWe accept returns within 7 days of delivery for defective items only. The product must be unused and in its original packaging. Contact us via WhatsApp or email to initiate a return.\n\nExchanges:\nIf you receive a damaged or incorrect item, we will exchange it at no extra cost. Please report any issues within 48 hours of receiving your order.',
};

export const DEFAULT_WARRANTY = {
  title: 'Warranty Information',
  content: 'Every UM-AREX product is backed by our quality guarantee.\n\nCoverage:\nAll UM-AREX leather products come with a 6-month craftsmanship warranty covering manufacturing defects such as stitching failure, hardware malfunction, or leather peeling under normal use.\n\nNot Covered:\n- Normal wear and tear (scratches, color fading, patina development)\n- Damage from improper care, water exposure, or chemical contact\n- Accidental damage or misuse\n\nClaims:\nTo file a warranty claim, contact us via WhatsApp with photos of the issue. Our team will assess and respond within 48 hours.',
};

export const DEFAULT_LEATHER_CARE = {
  title: 'Leather Care Guide',
  content: 'Proper care ensures your UM-AREX leather goods age beautifully and last for years.\n\nDaily Care:\n- Wipe with a soft, dry cloth after use\n- Avoid prolonged exposure to direct sunlight\n- Keep away from water and moisture\n\nWeekly Care:\n- Apply a small amount of leather conditioner using a soft cloth\n- Buff gently in circular motions\n- Allow to air dry naturally\n\nStorage Tips:\n- Store in a cool, dry place away from humidity\n- Use the provided dust bag when not in use\n- Stuff wallets with tissue paper to maintain shape\n\nAvoid:\n- Harsh chemicals, perfumes, or alcohol-based products\n- Machine washing or submerging in water\n- Excessive heat from hairdryers or radiators',
};

export const DEFAULT_WALLETS = {
  heroSubtitle: 'Everyday Carry',
  heroTitle: 'Premium Wallets',
  heroDescription: 'Slim, durable, and elegantly crafted — our wallets are designed to age beautifully while keeping your essentials organized. Each piece develops a unique patina over time, making it truly yours.',
  heroButtonText: 'SHOP WALLETS',
  strip1Icon: 'fa-solid fa-shield-halved',
  strip1Title: 'RFID Protection',
  strip1Desc: 'Built-in RFID blocking technology keeps your cards safe from digital theft.',
  strip2Icon: 'fa-solid fa-feather',
  strip2Title: 'Slim Profile',
  strip2Desc: 'Engineered to carry more while staying thin enough for front or back pocket.',
  strip3Icon: 'fa-solid fa-infinity',
  strip3Title: 'Ages Beautifully',
  strip3Desc: 'Premium leather develops a rich patina that tells the story of your journey.',
  strip4Icon: 'fa-solid fa-hand-sparkles',
  strip4Title: 'Hand Stitched',
  strip4Desc: 'Every seam is saddle-stitched by hand for unmatched durability and strength.',
  showcaseTitle: 'WHY CHOOSE UM-AREX WALLETS',
  showcase1Icon: 'fa-solid fa-layer-group',
  showcase1Title: 'Full-Grain Leather',
  showcase1Desc: "We use only the highest quality leather — the full top layer of the hide. It's stronger, more durable, and develops character with every use.",
  showcase2Icon: 'fa-solid fa-fire-flame-curved',
  showcase2Title: 'Hand-Burnished Edges',
  showcase2Desc: "Every edge is burnished by hand using traditional techniques, creating smooth, sealed edges that won't fray or deteriorate over time.",
  showcase3Icon: 'fa-solid fa-arrow-up-right-dots',
  showcase3Title: 'Waxed Thread Stitching',
  showcase3Desc: 'Our wallets are stitched with premium waxed polyester thread — stronger than machine stitching and virtually impossible to unravel.',
  showcase4Icon: 'fa-solid fa-compass-drafting',
  showcase4Title: 'Thoughtful Design',
  showcase4Desc: 'Multiple card slots, bill compartments, and ID windows — designed to organize your essentials without adding bulk to your pocket.',
  productsSectionTitle: 'ALL WALLETS',
  ctaTitle: 'Need Something Custom Made?',
  ctaDesc: 'We craft bespoke wallets tailored to your exact specifications — choose your leather, color, and layout.',
};

export const DEFAULT_ACCESSORIES = {
  heroSubtitle: 'Finishing Touches',
  heroTitle: 'Leather Accessories',
  heroDescription: 'From card holders to key organizers — discover leather accessories that complement your style with the same premium craftsmanship. Every detail matters.',
  heroButtonText: 'SHOP ACCESSORIES',
  strip1Icon: 'fa-solid fa-hand-sparkles',
  strip1Title: 'Handcrafted',
  strip1Desc: 'Each accessory is meticulously crafted by hand — no two pieces are exactly alike.',
  strip2Icon: 'fa-solid fa-cow',
  strip2Title: 'Genuine Leather',
  strip2Desc: '100% genuine leather — no synthetic substitutes, no compromises on quality.',
  strip3Icon: 'fa-solid fa-palette',
  strip3Title: 'Unique Designs',
  strip3Desc: 'Distinctive styles that blend tradition with modern aesthetics for everyday elegance.',
  strip4Icon: 'fa-solid fa-truck-fast',
  strip4Title: 'Fast Delivery',
  strip4Desc: 'Dispatched within 24 hours — premium accessories delivered to your doorstep nationwide.',
  showcaseTitle: 'THE UM-AREX DIFFERENCE',
  showcase1Icon: 'fa-solid fa-key',
  showcase1Title: 'Key Organizers',
  showcase1Desc: 'Say goodbye to jingling keys. Our leather key organizers keep everything compact, silent, and scratch-free — protecting your phone and cards.',
  showcase2Icon: 'fa-solid fa-credit-card',
  showcase2Title: 'Card Holders',
  showcase2Desc: 'Slim, sophisticated card holders designed for the minimalist — carry only what matters in genuine leather luxury.',
  showcase3Icon: 'fa-solid fa-gift',
  showcase3Title: 'Perfect Gifts',
  showcase3Desc: 'Leather accessories make timeless gifts — for birthdays, anniversaries, or any occasion that deserves something special.',
  showcase4Icon: 'fa-solid fa-screwdriver-wrench',
  showcase4Title: 'Built to Last',
  showcase4Desc: 'Reinforced stitching and premium hardware ensure our accessories withstand years of daily use while looking better with age.',
  productsSectionTitle: 'ALL ACCESSORIES',
  ctaTitle: 'Looking for the Perfect Gift?',
  ctaDesc: "Let us help you find or create a personalized leather accessory that they'll treasure forever.",
};

export const DEFAULT_COLLECTIONS = {
  heroSubtitle: 'Curated Selection',
  heroTitle: 'Our Collections',
  heroDescription: 'Each UM-AREX collection tells a unique story — handcrafted from premium leather, designed to age gracefully and elevate your everyday carry.',
  heroButtonText: 'EXPLORE COLLECTIONS',
  strip1Icon: 'fa-solid fa-gem',
  strip1Title: 'Premium Materials',
  strip1Desc: 'Sourced from the finest tanneries — only genuine full-grain and top-grain leather.',
  strip2Icon: 'fa-solid fa-scissors',
  strip2Title: 'Artisan Crafted',
  strip2Desc: 'Every stitch, cut, and edge is finished by skilled hands with decades of experience.',
  strip3Icon: 'fa-solid fa-award',
  strip3Title: 'Quality Guaranteed',
  strip3Desc: 'Built to last generations — backed by our 6-month craftsmanship warranty.',
  strip4Icon: 'fa-solid fa-truck-fast',
  strip4Title: 'Nationwide Delivery',
  strip4Desc: 'Dispatched within 24 hours to every city across Pakistan.',
  showcaseTitle: 'THE UM-AREX COLLECTION',
  showcase1Icon: 'fa-solid fa-wallet',
  showcase1Title: 'Everyday Wallets',
  showcase1Desc: 'Refined carry pieces that combine practical layouts with enduring leather character.',
  showcase2Icon: 'fa-solid fa-gift',
  showcase2Title: 'Considered Gifts',
  showcase2Desc: 'Personal leather accessories chosen with care for every occasion.',
  showcase3Icon: 'fa-solid fa-gem',
  showcase3Title: 'Signature Finishes',
  showcase3Desc: 'Thoughtful materials, precise stitching, and details that distinguish every piece.',
  showcase4Icon: 'fa-solid fa-truck-fast',
  showcase4Title: 'Worldwide Delivery',
  showcase4Desc: 'Destination-specific shipping confirmed before payment.',
  productsSectionTitle: 'ALL COLLECTIONS',
  ctaTitle: "Can't Find What You're Looking For?",
  ctaDesc: 'We accept custom orders — let us craft the perfect piece for you.',
};

export const DEFAULT_FOOTER = {
  tagline: 'Premium Leather. Timeless Elegance.',
  description: 'Premium leather goods crafted with timeless elegance, refined details, and exceptional attention to quality.',
  instagramUrl: 'https://www.instagram.com/um__arex?igsh=MWJmbWxvdWZweWc1NQ==',
  tiktokUrl: 'https://www.tiktok.com/@um__arex?_r=1&_t=ZS-9888c4kH4uS',
  facebookUrl: 'https://www.facebook.com/profile.php?id=61592505966869',
  whatsappUrl: 'https://wa.me/923279595329',
  footerLink1: 'Shipping & Returns',
  footerLink1Url: '/shipping',
  footerLink2: 'Warranty Info',
  footerLink2Url: '/warranty',
  footerLink3: 'Leather Care Guide',
  footerLink3Url: '/leather-care',
  footerLink4: 'Contact Support',
  footerLink4Url: '/contact',
  contactPhone: '+92 327 9595329',
  contactEmail: 'umarex.store1@gmail.com',
  contactLocation: 'Shakargarh, Pakistan',
  copyrightText: '© 2026 UM-AREX Luxury Group. All rights reserved.',
};

export const DEFAULT_SHOWCASE = {
  featuredProductIds: [],
  newProductIds: [],
  bestSellerProductIds: [],
};

export const DEFAULT_CONTENT = {
  home: DEFAULT_HOME,
  about: DEFAULT_ABOUT,
  contact: DEFAULT_CONTACT,
  shipping: DEFAULT_SHIPPING,
  warranty: DEFAULT_WARRANTY,
  leathercare: DEFAULT_LEATHER_CARE,
  wallets: DEFAULT_WALLETS,
  accessories: DEFAULT_ACCESSORIES,
  collections: DEFAULT_COLLECTIONS,
  footer: DEFAULT_FOOTER,
  commerce: DEFAULT_COMMERCE,
  showcase: DEFAULT_SHOWCASE,
};

export function mergeContent(defaults, input) {
  if (Array.isArray(defaults)) {
    return Array.isArray(input) ? input : defaults;
  }

  if (defaults && typeof defaults === 'object') {
    const result = { ...defaults };
    if (input && typeof input === 'object' && !Array.isArray(input)) {
      Object.entries(input).forEach(([key, value]) => {
        result[key] = key in result ? mergeContent(result[key], value) : value;
      });
    }
    return result;
  }

  return input === undefined ? defaults : input;
}

export function getDefaultContent(page) {
  return DEFAULT_CONTENT[page] || {};
}

export function mergePageContent(page, input) {
  return mergeContent(getDefaultContent(page), input || {});
}

export function mergeCommerce(input) {
  const commerce = mergePageContent('commerce', input);
  const currencies = Array.isArray(commerce.currencies) ? commerce.currencies : [];
  commerce.currencies = currencies.some((currency) => currency.code === 'PKR')
    ? currencies
    : [DEFAULT_COMMERCE.currencies[0], ...currencies];

  const countries = Array.isArray(commerce.countries) ? commerce.countries : [];
  commerce.countries = countries.some((country) => country.code === 'PK')
    ? countries
    : [DEFAULT_COMMERCE.countries[0], ...countries];

  return commerce;
}
