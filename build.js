import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const CONTENT_DIR = path.join(ROOT, "content");
const SRC_DIR = path.join(ROOT, "src");
const DIST_DIR = path.join(ROOT, "dist");

const readJson = (name) =>
  JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, `${name}.json`), "utf8"));

const esc = (s = "") =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

// Allow intentional inline <em>...</em> emphasis from trusted content fields
const escInline = (s = "") =>
  esc(s).replaceAll("&lt;em&gt;", "<em>").replaceAll("&lt;/em&gt;", "</em>");

const formatBody = (text = "") =>
  String(text)
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => {
      if (block.startsWith("## ")) {
        return `<h2>${esc(block.slice(3))}</h2>`;
      }
      return `<p>${esc(block).replaceAll("\n", "<br>")}</p>`;
    })
    .join("\n        ");

const copyDir = (src, dest) => {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
};

const pad2 = (n) => String(n).padStart(2, "0");

const renderLayout = ({
  site,
  services,
  title,
  description,
  canonicalPath,
  activeNav,
  bodyHtml,
}) => {
  const canonical = `${site.domain}${canonicalPath}`;
  const gtmHead = site.gtmId
    ? `<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${esc(site.gtmId)}');</script>`
    : "";
  const gtmBody = site.gtmId
    ? `<noscript><iframe src="https://www.googletagmanager.com/ns.html?id=${esc(site.gtmId)}" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>`
    : "";

  const drawerServices = services
    .map(
      (svc, idx) =>
        `<a class="drawer-service-card" href="/service-${esc(svc.slug)}"><span>${pad2(idx + 1)} — ${esc(svc.title)}</span><span>View service + works ↗</span></a>`
    )
    .join("\n        ");

  const socialLinks = (site.socials || [])
    .map(
      (soc) =>
        `<a href="${esc(soc.url)}" target="_blank" rel="noopener">${esc(soc.label)} ↗</a>`
    )
    .join("\n        ");

  const firstServiceHref = services[0] ? `/service-${esc(services[0].slug)}` : "/";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(canonical)}">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<meta property="og:type" content="website">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(canonical)}">
<meta property="og:image" content="${esc(site.domain)}/assets/welcome-cat.png">
<meta name="twitter:card" content="summary_large_image">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@400;500&family=Manrope:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
${gtmHead}
</head>
<body>
${gtmBody}
<header class="site-header">
  <div class="header-left">
    <button class="menu-toggle" type="button" data-menu-toggle aria-expanded="false" aria-controls="site-drawer">Menu [+]</button>
    <nav class="header-nav" aria-label="Primary navigation">
      <a href="/about"${activeNav === "about" ? ' aria-current="page"' : ""}>About</a>
      <a href="${firstServiceHref}"${activeNav === "services" ? ' aria-current="page"' : ""}>Services</a>
      <a href="/blog"${activeNav === "blog" ? ' aria-current="page"' : ""}>Blog</a>
    </nav>
  </div>
  <a class="brand-wordmark" href="/">${esc(site.brandName)}<sup>®</sup></a>
  <div class="header-right">
    <a class="pill-cta" href="/contact"${activeNav === "contact" ? ' aria-current="page"' : ""}>Let’s talk ↗</a>
  </div>
</header>

<div class="nav-drawer" id="site-drawer" data-nav-drawer>
  <div class="drawer-grid">
    <div>
      <p class="drawer-label">Navigation</p>
      <div class="drawer-links">
        <a href="/">Home <span>↗</span></a>
        <a href="/about">About &amp; Purpose <span>↗</span></a>
        <a href="/blog">Blog <span>↗</span></a>
        <a href="/contact">Contact <span>↗</span></a>
      </div>
    </div>
    <div>
      <p class="drawer-label">Services &amp; Works</p>
      <div class="drawer-services">
        ${drawerServices}
      </div>
    </div>
  </div>
</div>

${bodyHtml}

<footer class="site-footer">
  <div class="footer-wordmark-wrap"><p class="footer-wordmark">${esc(site.brandName)}</p></div>
  <div class="footer-bottom">
    <div>
      <p class="footer-col-title">Contact</p>
      <div class="footer-links">
        <a href="mailto:${esc(site.email)}">${esc(site.email)}</a>
        <a href="/contact">Book a call ↗</a>
      </div>
    </div>
    <div class="footer-center">
      <p style="margin:0;">${esc(site.brandName)}<sup>®</sup></p>
      <p style="margin:6px 0 0;color:#777;">${esc(site.locationLabel)}</p>
      <p style="margin:14px 0 0;color:#666;">© <span id="year"></span> ${esc(site.brandName)}</p>
    </div>
    <div class="footer-right">
      <p class="footer-col-title">Social</p>
      <div class="footer-links">
        ${socialLinks}
      </div>
    </div>
  </div>
</footer>

<script src="/site.js"></script>
</body>
</html>`;
};

const renderWorkCard = (w) => {
  const thumb = w.image
    ? `<img src="${esc(w.image)}" alt="${esc(w.client)}">`
    : `<div class="work-thumb-inner"><span class="work-thumb-tag">${esc(w.tag || w.category)}</span><span class="work-thumb-title">${esc(w.client)}</span></div>`;
  const inner = `
          <div class="work-thumb">${thumb}</div>
          <div class="work-meta">
            <p class="work-category">${esc(w.category)}</p>
            <h3 class="work-title">${esc(w.title)}</h3>
          </div>`;
  return w.url
    ? `<a class="work-card" href="${esc(w.url)}" target="_blank" rel="noopener">${inner}</a>`
    : `<article class="work-card">${inner}</article>`;
};

const build = () => {
  const site = readJson("site");
  const services = readJson("services").sort((a, b) => (a.order || 0) - (b.order || 0));
  const works = readJson("works");
  const posts = readJson("posts")
    .filter((p) => p.published !== false)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });
  fs.mkdirSync(path.join(DIST_DIR, "blog"), { recursive: true });

  // Copy static assets, styles, js, and admin UI
  copyDir(path.join(SRC_DIR, "assets"), path.join(DIST_DIR, "assets"));
  copyDir(path.join(SRC_DIR, "admin"), path.join(DIST_DIR, "admin"));
  for (const f of ["styles.css", "site.js", "favicon.svg", "robots.txt"]) {
    fs.copyFileSync(path.join(SRC_DIR, f), path.join(DIST_DIR, f));
  }

  // 1. Home page
  const totalServices = pad2(services.length);
  const serviceCards = services
    .map(
      (svc, idx) => `
        <article class="service-card">
          <div>
            <span class="service-no">${pad2(idx + 1)} / ${totalServices}</span>
            <h3>${esc(svc.title)}</h3>
            <p>${esc(svc.shortDescription)}</p>
          </div>
          <a class="service-link" href="/service-${esc(svc.slug)}">Explore service &amp; works ↗</a>
        </article>`
    )
    .join("");

  const latestPosts = posts
    .slice(0, 3)
    .map(
      (post) => `
        <article class="blog-card">
          <div>
            <span class="blog-date">${esc(post.category)}${post.date ? ` · ${esc(post.date)}` : ""}</span>
            <h3>${esc(post.title)}</h3>
            <p>${esc(post.excerpt)}</p>
          </div>
          <a class="service-link" href="/blog/${esc(post.slug)}">Read article ↗</a>
        </article>`
    )
    .join("");

  const homeHtml = renderLayout({
    site,
    services,
    title: `${site.brandName} — Branding & Marketing for Fashion Brands`,
    description: site.home.subheadline,
    canonicalPath: "/",
    activeNav: "home",
    bodyHtml: `
<main>
  <section class="home-hero">
    <div class="container">
      <p class="eyebrow">${esc(site.home.eyebrow)}</p>
      <h1>${escInline(site.home.headline)}</h1>
      <div class="home-hero-bottom">
        <p class="home-hero-sub">${esc(site.home.subheadline)}</p>
        <a class="btn" href="/contact">${esc(site.home.ctaLabel)} ↗</a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="eyebrow">Services &amp; Selected Works</p>
          <h2>Focused disciplines.</h2>
        </div>
        <a class="pill-cta" href="/about">About &amp; Purpose ↗</a>
      </div>
      <div class="services-grid">${serviceCards}</div>
    </div>
  </section>

  <section class="section surface-band">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="eyebrow">Journal</p>
          <h2>Latest from the blog.</h2>
        </div>
        <a class="pill-cta" href="/blog">All articles ↗</a>
      </div>
      <div class="blog-grid">${latestPosts}</div>
    </div>
  </section>

  <section class="cta-band">
    <div class="container">
      <p class="eyebrow" style="color:#999;">${esc(site.home.closingEyebrow)}</p>
      <h2>${esc(site.home.closingHeadline)}</h2>
      <p>${esc(site.home.closingBody)}</p>
      <a class="btn btn-light" href="/contact">Let’s talk ↗</a>
    </div>
  </section>
</main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, "index.html"), homeHtml);

  // 2. About & Purpose page
  const about = site.about;
  const aboutHtml = renderLayout({
    site,
    services,
    title: `About & Purpose — ${site.brandName}`,
    description: about.lead,
    canonicalPath: "/about",
    activeNav: "about",
    bodyHtml: `
<main>
  <section class="page-banner">
    <div class="container">
      <p class="eyebrow">About &amp; Purpose</p>
      <h1>${escInline(about.title)}</h1>
      <p class="banner-lead">${esc(about.lead)}</p>
    </div>
  </section>

  <section class="section">
    <div class="container split-grid">
      <div>
        <p class="eyebrow">Our perspective</p>
        <h2>${esc(about.perspectiveTitle)}</h2>
      </div>
      <div class="prose">
        ${about.perspectiveParagraphs.map((p) => `<p>${esc(p)}</p>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="section surface-band">
    <div class="container split-grid">
      <div>
        <p class="eyebrow">Our purpose</p>
        <h2>${esc(about.purposeTitle)}</h2>
      </div>
      <div class="prose">
        ${about.purposeParagraphs.map((p) => `<p>${esc(p)}</p>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container split-grid">
      <div>
        <p class="eyebrow">The Bengal cat</p>
        <h2>${esc(about.emblemTitle)}</h2>
        <div class="emblem-box" style="margin-top:28px;">
          <img src="${esc(about.emblemImage || "/assets/welcome-cat.png")}" alt="${esc(site.brandName)} Bengal cat emblem">
        </div>
      </div>
      <div class="prose">
        ${about.emblemParagraphs.map((p) => `<p>${esc(p)}</p>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="container">
      <p class="eyebrow" style="color:#999;">Start a conversation</p>
      <h2>Let’s build a brand that stays true to its roots and is ready to grow.</h2>
      <a class="btn btn-light" href="/contact">Let’s talk ↗</a>
    </div>
  </section>
</main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, "about.html"), aboutHtml);

  // 3. Separate Service pages (with Works inside each)
  services.forEach((svc, idx) => {
    const svcWorks = works.filter((w) => w.serviceSlug === svc.slug);
    const nextSvc = services[(idx + 1) % services.length];
    const includedHtml = (svc.included || [])
      .map((item) => `<div class="included-item">${esc(item)}</div>`)
      .join("\n        ");
    const worksHtml = svcWorks.length
      ? svcWorks.map(renderWorkCard).join("\n        ")
      : `<p style="color:var(--muted);">Case studies for this service will be added soon.</p>`;

    const serviceHtml = renderLayout({
      site,
      services,
      title: `${svc.title} — ${site.brandName}`,
      description: svc.shortDescription,
      canonicalPath: `/service-${svc.slug}`,
      activeNav: "services",
      bodyHtml: `
<main>
  <section class="page-banner">
    <div class="container">
      <p class="eyebrow">Service ${pad2(idx + 1)} / ${totalServices}</p>
      <div class="banner-top">
        <h1>${esc(svc.title)}<sup>(${pad2(svcWorks.length)})</sup></h1>
        ${services.length > 1 ? `<a class="pill-cta" href="/service-${esc(nextSvc.slug)}">Next: ${esc(nextSvc.title)} →</a>` : ""}
      </div>
      <p class="banner-lead">${esc(svc.lead)}</p>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <p class="eyebrow">What’s included</p>
      <div class="included-grid">
        ${includedHtml}
      </div>
    </div>
  </section>

  <section class="section surface-band">
    <div class="container">
      <div class="section-head">
        <div>
          <p class="eyebrow">Selected Works</p>
          <h2>Case Studies</h2>
        </div>
      </div>
      <div class="works-grid">
        ${worksHtml}
      </div>
    </div>
  </section>

  <section class="cta-band">
    <div class="container">
      <p class="eyebrow" style="color:#999;">${esc(svc.ctaEyebrow || "Start a project")}</p>
      <h2>${esc(svc.ctaTitle || `Discuss ${svc.title}`)}</h2>
      <a class="btn btn-light" href="/contact">Book a consultation ↗</a>
    </div>
  </section>
</main>`,
    });
    fs.writeFileSync(path.join(DIST_DIR, `service-${svc.slug}.html`), serviceHtml);
  });

  // 4. Blog listing & individual post pages
  const blogCards = posts
    .map(
      (post) => `
        <article class="blog-card">
          <div>
            <span class="blog-date">${esc(post.category)}${post.date ? ` · ${esc(post.date)}` : ""}</span>
            <h3>${esc(post.title)}</h3>
            <p>${esc(post.excerpt)}</p>
          </div>
          <a class="service-link" href="/blog/${esc(post.slug)}">Read article ↗</a>
        </article>`
    )
    .join("");

  const blogHtml = renderLayout({
    site,
    services,
    title: `Blog — ${site.brandName}`,
    description: "Articles on branding, Shopify design, SEO, and Meta ads for D2C fashion brands.",
    canonicalPath: "/blog",
    activeNav: "blog",
    bodyHtml: `
<main>
  <section class="page-banner">
    <div class="container">
      <p class="eyebrow">Journal</p>
      <h1>Notes on branding, Shopify &amp; <em>growth.</em><sup>(${pad2(posts.length)})</sup></h1>
      <p class="banner-lead">Thoughts and practical guides for craft-led fashion and D2C brands.</p>
    </div>
  </section>

  <section class="section">
    <div class="container">
      <div class="blog-grid">${blogCards}</div>
    </div>
  </section>
</main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, "blog.html"), blogHtml);

  for (const post of posts) {
    const postHtml = renderLayout({
      site,
      services,
      title: `${post.title} — ${site.brandName}`,
      description: post.excerpt,
      canonicalPath: `/blog/${post.slug}`,
      activeNav: "blog",
      bodyHtml: `
<main>
  <section class="page-banner">
    <div class="container">
      <p class="eyebrow">${esc(post.category)}${post.date ? ` · ${esc(post.date)}` : ""}</p>
      <h1>${esc(post.title)}</h1>
      <p class="banner-lead">${esc(post.excerpt)}</p>
    </div>
  </section>

  <section class="section">
    <div class="container" style="max-width:760px;">
      <div class="prose">
        ${formatBody(post.body)}
      </div>
      <div style="margin-top:40px;">
        <a class="pill-cta" href="/blog">← Back to all articles</a>
      </div>
    </div>
  </section>
</main>`,
    });
    fs.writeFileSync(path.join(DIST_DIR, "blog", `${post.slug}.html`), postHtml);
  }

  // 5. Contact page
  const contactHtml = renderLayout({
    site,
    services,
    title: `Contact — ${site.brandName}`,
    description: "Book a consultation with Harsh Atelier for Shopify design, store maintenance, and Meta ads.",
    canonicalPath: "/contact",
    activeNav: "contact",
    bodyHtml: `
<main>
  <section class="page-banner">
    <div class="container">
      <p class="eyebrow">Contact</p>
      <h1>Let’s build something meaningful and ready to <em>grow.</em></h1>
      <p class="banner-lead">Whether you are launching a new Shopify store, improving an existing one, or looking to drive more sales through Meta ads, let’s discuss what your brand needs next.</p>
      <div style="margin-top:32px;display:flex;gap:16px;flex-wrap:wrap;">
        <a class="btn" href="${esc(site.calendlyUrl)}" target="_blank" rel="noopener">Book an appointment ↗</a>
        <a class="btn btn-outline" href="mailto:${esc(site.email)}">${esc(site.email)} ↗</a>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="container split-grid">
      <div>
        <p class="eyebrow">${esc(site.brandName)}</p>
        <h2>Based in Kolkata, working with brands across India and beyond.</h2>
      </div>
      <div class="prose">
        <p>Reach out directly via email or book a 1-on-1 call on Calendly to walk through your brand, timeline, and goals.</p>
      </div>
    </div>
  </section>
</main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, "contact.html"), contactHtml);

  // 6. Custom 404 page
  const notFoundHtml = renderLayout({
    site,
    services,
    title: `Page Not Found — ${site.brandName}`,
    description: "Page not found.",
    canonicalPath: "/404",
    activeNav: "",
    bodyHtml: `
<main>
  <section class="page-banner">
    <div class="container">
      <p class="eyebrow">404</p>
      <h1>Page not found.</h1>
      <p class="banner-lead">The page you are looking for does not exist or has moved.</p>
      <div style="margin-top:28px;">
        <a class="btn" href="/">Back to Home ↗</a>
      </div>
    </div>
  </section>
</main>`,
  });
  fs.writeFileSync(path.join(DIST_DIR, "404.html"), notFoundHtml);

  // 7. Sitemap.xml
  const urls = [
    { path: "/", priority: "1.0" },
    { path: "/about", priority: "0.8" },
    ...services.map((s) => ({ path: `/service-${s.slug}`, priority: "0.9" })),
    { path: "/blog", priority: "0.8" },
    ...posts.map((p) => ({ path: `/blog/${p.slug}`, priority: "0.7" })),
    { path: "/contact", priority: "0.7" },
  ];
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${esc(site.domain)}${esc(u.path)}</loc><priority>${u.priority}</priority></url>`).join("\n")}
</urlset>
`;
  fs.writeFileSync(path.join(DIST_DIR, "sitemap.xml"), sitemapXml);
  console.log(`Built ${urls.length} routes into ${DIST_DIR}`);
};

build();
