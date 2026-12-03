(() => {
  const $ = (sel) => document.querySelector(sel);
  const state = { site: null, services: [], works: [], posts: [] };

  const setStatus = (text, isError = false) => {
    const el = $("#status-pill");
    if (!el) return;
    el.textContent = text;
    el.style.borderColor = isError ? "#b00020" : "#dcdcdc";
    el.style.color = isError ? "#b00020" : "#0a0a0a";
  };

  const slugify = (s) =>
    String(s || "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

  const api = async (method, body) => {
    const res = await fetch("/api/cms", {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  };

  const showView = (id) => {
    ["#setup-view", "#login-view", "#dashboard-view"].forEach((v) =>
      $(v).classList.toggle("hidden", v !== id)
    );
    $("#logout-btn").classList.toggle("hidden", id !== "#dashboard-view");
  };

  const makeField = (label, inputEl) => {
    const wrap = document.createElement("label");
    wrap.className = "field";
    const span = document.createElement("span");
    span.textContent = label;
    wrap.append(span, inputEl);
    return wrap;
  };

  const textInput = (val, onChange, type = "text") => {
    const el = document.createElement("input");
    el.type = type;
    el.value = val ?? "";
    el.addEventListener("input", () => onChange(type === "number" ? Number(el.value) : el.value));
    return el;
  };

  const textArea = (val, onChange, rows = 4) => {
    const el = document.createElement("textarea");
    el.rows = rows;
    el.value = val ?? "";
    el.addEventListener("input", () => onChange(el.value));
    return el;
  };

  const renderPosts = () => {
    const list = $("#posts-list");
    list.innerHTML = "";
    state.posts.forEach((post, i) => {
      const card = document.createElement("div");
      card.className = "item-card";

      const head = document.createElement("div");
      head.className = "item-card-head";
      const titleSpan = document.createElement("strong");
      titleSpan.textContent = post.title || "Untitled Post";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn-sm btn-danger";
      del.textContent = "Delete";
      del.onclick = () => {
        state.posts.splice(i, 1);
        renderPosts();
      };
      head.append(titleSpan, del);

      const row1 = document.createElement("div");
      row1.className = "grid-2";
      row1.append(
        makeField("Title", textInput(post.title, (v) => {
          post.title = v;
          titleSpan.textContent = v || "Untitled Post";
          if (!post._lockedSlug) post.slug = slugify(v);
        })),
        makeField("URL Slug", textInput(post.slug, (v) => {
          post._lockedSlug = true;
          post.slug = slugify(v);
        }))
      );

      const row2 = document.createElement("div");
      row2.className = "grid-2";
      row2.append(
        makeField("Category", textInput(post.category, (v) => (post.category = v))),
        makeField("Date", textInput(post.date, (v) => (post.date = v), "date"))
      );

      const pubWrap = document.createElement("label");
      pubWrap.className = "check-row";
      const pubBox = document.createElement("input");
      pubBox.type = "checkbox";
      pubBox.checked = post.published !== false;
      pubBox.onchange = () => (post.published = pubBox.checked);
      pubWrap.append(pubBox, document.createTextNode("Published on live site"));

      card.append(
        head,
        row1,
        row2,
        makeField("Short Excerpt", textArea(post.excerpt, (v) => (post.excerpt = v), 2)),
        makeField("Article Body (separate paragraphs with a blank line; start headings with ## )", textArea(post.body, (v) => (post.body = v), 7)),
        pubWrap
      );
      list.append(card);
    });
  };

  const renderServices = () => {
    const list = $("#services-list");
    list.innerHTML = "";
    state.services.forEach((svc, i) => {
      const card = document.createElement("div");
      card.className = "item-card";

      const head = document.createElement("div");
      head.className = "item-card-head";
      const titleSpan = document.createElement("strong");
      titleSpan.textContent = `${String(svc.order || i + 1).padStart(2, "0")} — ${svc.title || "New Service"}`;
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn-sm btn-danger";
      del.textContent = "Delete";
      del.onclick = () => {
        state.services.splice(i, 1);
        renderServices();
      };
      head.append(titleSpan, del);

      const row1 = document.createElement("div");
      row1.className = "grid-2";
      row1.append(
        makeField("Service Title", textInput(svc.title, (v) => {
          svc.title = v;
          titleSpan.textContent = `${String(svc.order || i + 1).padStart(2, "0")} — ${v}`;
        })),
        makeField("Page Slug (/service-<slug>)", textInput(svc.slug, (v) => (svc.slug = slugify(v))))
      );

      const row2 = document.createElement("div");
      row2.className = "grid-2";
      row2.append(
        makeField("Display Order", textInput(svc.order ?? i + 1, (v) => (svc.order = v), "number")),
        makeField("CTA Heading", textInput(svc.ctaTitle, (v) => (svc.ctaTitle = v)))
      );

      card.append(
        head,
        row1,
        row2,
        makeField("Short Description (Home card)", textArea(svc.shortDescription, (v) => (svc.shortDescription = v), 2)),
        makeField("Service Page Lead", textArea(svc.lead, (v) => (svc.lead = v), 3)),
        makeField("What’s Included (one item per line)", textArea((svc.included || []).join("\n"), (v) => {
          svc.included = v.split("\n").map((s) => s.trim()).filter(Boolean);
        }, 5))
      );
      list.append(card);
    });
  };

  const renderWorks = () => {
    const list = $("#works-list");
    list.innerHTML = "";
    state.works.forEach((w, i) => {
      const card = document.createElement("div");
      card.className = "item-card";

      const head = document.createElement("div");
      head.className = "item-card-head";
      const titleSpan = document.createElement("strong");
      titleSpan.textContent = w.client || w.title || "New Work";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "btn-sm btn-danger";
      del.textContent = "Delete";
      del.onclick = () => {
        state.works.splice(i, 1);
        renderWorks();
      };
      head.append(titleSpan, del);

      const select = document.createElement("select");
      state.services.forEach((svc) => {
        const opt = document.createElement("option");
        opt.value = svc.slug;
        opt.textContent = svc.title;
        if (svc.slug === w.serviceSlug) opt.selected = true;
        select.append(opt);
      });
      select.onchange = () => (w.serviceSlug = select.value);

      const row1 = document.createElement("div");
      row1.className = "grid-2";
      row1.append(
        makeField("Client / Brand Name", textInput(w.client, (v) => {
          w.client = v;
          titleSpan.textContent = v || "New Work";
        })),
        makeField("Assigned Service Page", select)
      );

      const row2 = document.createElement("div");
      row2.className = "grid-2";
      row2.append(
        makeField("Category Label", textInput(w.category, (v) => (w.category = v))),
        makeField("Thumbnail Tag", textInput(w.tag, (v) => (w.tag = v)))
      );

      const imgInput = textInput(w.image, (v) => (w.image = v));
      const fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/png,image/jpeg,image/webp";
      fileInput.onchange = async () => {
        const f = fileInput.files?.[0];
        if (!f) return;
        setStatus(`Uploading ${f.name}...`);
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const resp = await api("POST", { action: "upload", filename: f.name, base64: reader.result });
            w.image = resp.path;
            imgInput.value = resp.path;
            setStatus("Image uploaded! Click Publish Works to save.");
          } catch (err) {
            setStatus(err.message, true);
          }
        };
        reader.readAsDataURL(f);
      };

      const row3 = document.createElement("div");
      row3.className = "grid-2";
      row3.append(
        makeField("Image Path / URL (optional)", imgInput),
        makeField("Upload Square Image (PNG/JPG/WEBP)", fileInput)
      );

      card.append(
        head,
        row1,
        row2,
        makeField("Project Summary Title", textInput(w.title, (v) => (w.title = v))),
        row3,
        makeField("Live Case Study URL (optional)", textInput(w.url, (v) => (w.url = v), "url"))
      );
      list.append(card);
    });
  };

  const renderSite = () => {
    const box = $("#site-editor");
    box.innerHTML = "";
    const s = state.site;
    if (!s) return;
    const row1 = document.createElement("div");
    row1.className = "grid-2";
    row1.append(
      makeField("Contact Email", textInput(s.email, (v) => (s.email = v))),
      makeField("Calendly URL", textInput(s.calendlyUrl, (v) => (s.calendlyUrl = v), "url"))
    );
    box.append(
      row1,
      makeField("Home Hero Headline", textInput(s.home.headline, (v) => (s.home.headline = v))),
      makeField("Home Hero Subheadline", textArea(s.home.subheadline, (v) => (s.home.subheadline = v), 2)),
      makeField("About Page Headline", textInput(s.about.title, (v) => (s.about.title = v))),
      makeField("About Lead", textArea(s.about.lead, (v) => (s.about.lead = v), 2)),
      makeField("Our Perspective (paragraphs separated by blank lines)", textArea(s.about.perspectiveParagraphs.join("\n\n"), (v) => {
        s.about.perspectiveParagraphs = v.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      }, 4)),
      makeField("Our Purpose (paragraphs separated by blank lines)", textArea(s.about.purposeParagraphs.join("\n\n"), (v) => {
        s.about.purposeParagraphs = v.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      }, 3)),
      makeField("Bengal Cat Emblem Story (paragraphs separated by blank lines)", textArea(s.about.emblemParagraphs.join("\n\n"), (v) => {
        s.about.emblemParagraphs = v.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
      }, 4))
    );
  };

  const renderAll = () => {
    renderPosts();
    renderServices();
    renderWorks();
    renderSite();
  };

  const saveFile = async (file, data, label) => {
    setStatus(`Publishing ${label}...`);
    try {
      const cleaned = Array.isArray(data)
        ? data.map(({ _lockedSlug, ...rest }) => rest)
        : data;
      await api("POST", { action: "save", file, data: cleaned, message: `Update ${label} via /admin` });
      setStatus(`${label} published! Netlify is rebuilding (~15s).`);
    } catch (err) {
      setStatus(err.message, true);
    }
  };

  const init = async () => {
    document.querySelectorAll(".tab").forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll(".tab").forEach((b) => b.classList.toggle("active", b === btn));
        document.querySelectorAll(".tab-panel").forEach((p) =>
          p.classList.toggle("hidden", p.dataset.panel !== btn.dataset.tab)
        );
      };
    });

    $("#login-form").onsubmit = async (e) => {
      e.preventDefault();
      $("#login-error").classList.add("hidden");
      try {
        await api("POST", { action: "login", password: $("#login-password").value });
        await load();
      } catch (err) {
        $("#login-error").textContent = err.message;
        $("#login-error").classList.remove("hidden");
      }
    };

    $("#logout-btn").onclick = async () => {
      await api("POST", { action: "logout" });
      showView("#login-view");
    };

    $("#new-post-btn").onclick = () => {
      state.posts.unshift({
        slug: `new-post-${Date.now()}`,
        title: "New Article Title",
        category: "Shopify · Strategy",
        date: new Date().toISOString().slice(0, 10),
        excerpt: "",
        body: "",
        published: true,
      });
      renderPosts();
    };

    $("#new-service-btn").onclick = () => {
      const order = state.services.length + 1;
      state.services.push({
        id: `service-${order}`,
        slug: `service-${order}`,
        order,
        title: "New Service",
        shortDescription: "",
        lead: "",
        included: ["Deliverable 1"],
        ctaEyebrow: "Start a project",
        ctaTitle: "Let’s work together.",
      });
      renderServices();
      renderWorks();
    };

    $("#new-work-btn").onclick = () => {
      state.works.unshift({
        id: `work-${Date.now()}`,
        serviceSlug: state.services[0]?.slug || "shopify",
        title: "New Case Study Summary",
        client: "Client Name",
        category: "Shopify Storefront",
        tag: "Fashion · D2C",
        image: "",
        url: "",
      });
      renderWorks();
    };

    $("#save-posts-btn").onclick = () => saveFile("posts", state.posts, "Blogs");
    $("#save-services-btn").onclick = () => saveFile("services", state.services, "Services");
    $("#save-works-btn").onclick = () => saveFile("works", state.works, "Works");
    $("#save-site-btn").onclick = () => saveFile("site", state.site, "Site & About");

    await load();
  };

  const load = async () => {
    try {
      const resp = await api("GET");
      if (!resp.configured) return showView("#setup-view");
      if (!resp.authenticated) return showView("#login-view");
      state.site = resp.data.site;
      state.services = resp.data.services;
      state.works = resp.data.works;
      state.posts = resp.data.posts;
      renderAll();
      showView("#dashboard-view");
    } catch {
      showView("#setup-view");
    }
  };

  init();
})();
