// Single source of truth for selling "Lose Fat in 6 Months"
// Edit these values anytime to update pricing, checkout links, or branding site-wide.

window.PRODUCT_CONFIG = {
  title: "Lose Fat in 6 Months",
  subtitle: "The Complete 26-Week Transformation Guide",
  coachName: "Your Coach",
  brandTagline: "Eat smart • Train right • Sleep well • Stay consistent",

  // Pricing set by owner
  price: 3.99,
  currency: "USD",
  currencySymbol: "$",
  priceFormatted: "$3.99",
  billingNote: "One-time payment. Instant PDF download.",

  // Connect your live payment processor URL here to start collecting payments immediately:
  // Examples:
  //   Stripe Payment Link: "https://buy.stripe.com/your_link"
  //   Gumroad:             "https://yourname.gumroad.com/l/lose-fat-6-months"
  //   Lemon Squeezy:       "https://yourstore.lemonsqueezy.com/checkout/buy/your_id"
  //   Razorpay:            "https://rzp.io/l/your_link"
  // Leave empty ("") to show the built-in interactive order preview & setup guide modal.
  checkoutUrl: "https://factabhi.gumroad.com/l/lose_fat_6_months",
  checkoutProviderName: "Gumroad",

  // Optional support email (leave blank if not ready yet)
  supportEmail: "",

  // Product specs (verified from the 78-page PDF)
  specs: {
    pages: 78,
    weeks: 26,
    chapters: 18,
    mealDays: 14,
    workoutPaths: 2,
    appendices: 10,
    format: "PDF (Printable + Phone-Ready)",
    version: "Complete Edition"
  }
};
