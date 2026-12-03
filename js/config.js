/* =========================================================
   SITE CONFIG — edit these values before going live.
   Everything marked TODO must be confirmed with DNCRP.
   ========================================================= */
window.SITE_CONFIG = {
  // TODO: replace with the real Google Play listing URL
  playStoreUrl: "https://play.google.com/store/apps/details?id=bd.gov.dncrp.ccms&hl=en",

  // Existing official website / web complaint portal
  // TODO: confirm the exact URL
  websiteUrl: "https://www.dncrp.com/",
  webAppUrl: "https://www.dncrp.com/",

  // Footer / contact details — TODO: verify every line
  office: {
    name: "জাতীয় ভোক্তা-অধিকার সংরক্ষণ অধিদপ্তর",
    ministry: "বাণিজ্য মন্ত্রণালয়, গণপ্রজাতন্ত্রী বাংলাদেশ সরকার",
    address: "টিসিবি ভবন (৮ম তলা), ১ কাওরান বাজার, ঢাকা-১২১৫",
    hotline: "১৬১২১",
    hotlineTel: "16121",
    email: "info@dncrp.gov.bd"
  },

  // If you have a ready-made QR image, put it at assets/qr.png and set this true.
  // Otherwise a QR code is generated from playStoreUrl.
  appLogo: "assets/ccms-logo.png",   // CCMS app logo shown in the launch celebration (falls back to assets/logo.png)
  useQrImage: false
};
