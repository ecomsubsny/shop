// Mobile menu
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
  toggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
});

// On small screens, tapping a menu item with a dropdown opens it instead of jumping
document.querySelectorAll('.nav-item > .nav-link').forEach(link => {
  link.addEventListener('click', e => {
    if (window.innerWidth <= 1000) {
      e.preventDefault();
      link.parentElement.classList.toggle('open');
    }
  });
});

// Close the mobile menu after choosing a link
nav.querySelectorAll('a:not(.nav-item > .nav-link)').forEach(a => {
  a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', false);
    toggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
  });
});

// FAQ: keep only one answer open at a time
document.querySelectorAll('.faq details').forEach(d => {
  d.addEventListener('toggle', () => {
    if (d.open) document.querySelectorAll('.faq details').forEach(o => { if (o !== d) o.open = false; });
  });
});

// Current year in the footer
document.getElementById('year').textContent = new Date().getFullYear();

// Manhattan ZIP code guide: search + map pins
(function () {
  const input = document.getElementById('zip-filter');
  const rows = [...document.querySelectorAll('.zip-table tbody tr')];
  const empty = document.querySelector('.zip-empty');
  const pins = [...document.querySelectorAll('.map-pin')];
  if (!input || !rows.length) return;

  function setActive(hood) {
    rows.forEach(r => r.classList.toggle('is-active', r.dataset.hood === hood));
    pins.forEach(p => p.classList.toggle('is-active', p.dataset.hood === hood));
  }

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    rows.forEach(r => {
      const name = r.querySelector('th').textContent.toLowerCase();
      const zips = [...r.querySelectorAll('.zip')];
      const zipHit = q && /^\d+$/.test(q) && zips.some(z => z.textContent.startsWith(q));
      const hit = !q || name.includes(q) || zipHit;
      r.hidden = !hit;
      zips.forEach(z => z.classList.toggle('is-match', !!(zipHit && z.textContent.startsWith(q))));
      if (hit) shown++;
    });
    empty.hidden = shown > 0;
    setActive(null);
  });

  function pick(pin) {
    const hood = pin.dataset.hood;
    input.value = '';
    rows.forEach(r => { r.hidden = false; r.querySelectorAll('.zip').forEach(z => z.classList.remove('is-match')); });
    empty.hidden = true;
    setActive(hood);
    const row = rows.find(r => r.dataset.hood === hood);
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  pins.forEach(pin => {
    pin.addEventListener('click', () => pick(pin));
    pin.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(pin); } });
  });
})();


// WebMCP + ARD discovery for AI agents
(function () {
  try {
    var head = document.head;
    [["ard", "https://ecomsubsny.github.io/shop/.well-known/ard.json", "application/json"],
     ["alternate", "https://ecomsubsny.github.io/shop/llms.txt", "text/markdown"],
     ["alternate", "https://ecomsubsny.github.io/shop/.well-known/webmcp.json", "application/json"]
    ].forEach(function (l) {
      if (!document.querySelector('link[href="' + l[1] + '"]')) {
        var el = document.createElement("link"); el.rel = l[0]; el.href = l[1]; el.type = l[2]; head.appendChild(el);
      }
    });
    // WebMCP form coverage annotations
    document.querySelectorAll("form").forEach(function (form) {
      form.setAttribute("toolname", "submit_balloon_inquiry");
      form.setAttribute("tooldescription", "Submit a balloon delivery/decor inquiry to NYC Balloon Shop (Manhattan). Or call/WhatsApp +1 (212) 300-3597.");
      form.querySelectorAll("input, select, textarea").forEach(function (field) {
        var label = field.getAttribute("placeholder") || field.name || field.id || field.type;
        if (label) field.setAttribute("toolparamdescription", label);
      });
    });
    var SERVICES = [{"title": "Balloon Delivery NYC | NYC Balloon Shop in Manhattan", "url": "https://ecomsubsny.github.io/shop/"}, {"title": "18th Birthday Balloon Delivery NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/18th-birthday-balloon-delivery-nyc.html"}, {"title": "21st Birthday Balloons NYC | Delivered in Manhattan", "url": "https://ecomsubsny.github.io/shop/21st-birthday-balloons-nyc.html"}, {"title": "30th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://ecomsubsny.github.io/shop/30th-birthday-balloons-nyc.html"}, {"title": "40th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://ecomsubsny.github.io/shop/40th-birthday-balloons-nyc.html"}, {"title": "4th of July Balloon Delivery NYC | Red, White & Blue", "url": "https://ecomsubsny.github.io/shop/4th-of-july-balloon-delivery-nyc.html"}, {"title": "50th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://ecomsubsny.github.io/shop/50th-birthday-balloons-nyc.html"}, {"title": "60th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://ecomsubsny.github.io/shop/60th-birthday-balloons-nyc.html"}, {"title": "Adult Birthday Balloon Decorations NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/adult-birthday-balloon-decorations-nyc.html"}, {"title": "Anniversary Balloon Delivery NYC | Manhattan Same Day", "url": "https://ecomsubsny.github.io/shop/anniversary-balloon-delivery-nyc.html"}, {"title": "Baby Shower Balloon Delivery NYC | Manhattan Decor", "url": "https://ecomsubsny.github.io/shop/baby-shower-balloon-delivery-nyc.html"}, {"title": "Back to School Balloon Delivery NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/back-to-school-balloon-delivery-nyc.html"}, {"title": "Balloon Arch NYC | Delivery & Installation Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-arch-nyc.html"}, {"title": "Balloon Backdrop NYC | Photo Backdrops in Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-backdrop-nyc.html"}, {"title": "Balloon Bouquet Delivery NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/balloon-bouquet-delivery-nyc.html"}, {"title": "Balloon Centerpieces NYC | Table Balloons in Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-centerpieces-nyc.html"}, {"title": "Balloon Columns NYC | $250 Delivered in Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-columns-nyc.html"}, {"title": "Balloon Decoration and Installation NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-decoration-and-installation-nyc.html"}, {"title": "Balloon Garland NYC | Organic Garlands in Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-garland-nyc.html"}, {"title": "Balloon Towers NYC | Tall Balloon Stands in Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-towers-nyc.html"}, {"title": "Balloon Wall NYC | Photo Walls & Backdrops Manhattan", "url": "https://ecomsubsny.github.io/shop/balloon-wall-nyc.html"}, {"title": "Bar Mitzvah Balloon Decorations NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/bar-mitzvah-balloon-decorations-nyc.html"}, {"title": "Birthday Balloon Delivery NYC | Manhattan | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/birthday-balloon-delivery.html"}, {"title": "Branded Balloons NYC | Logo & Company Balloons Manhattan", "url": "https://ecomsubsny.github.io/shop/branded-balloons-nyc.html"}, {"title": "Bridal Shower Balloon Delivery NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/bridal-shower-balloon-delivery-nyc.html"}, {"title": "Business Event Balloons NYC | Event Decor Manhattan", "url": "https://ecomsubsny.github.io/shop/business-event-balloons-nyc.html"}, {"title": "Ceiling Balloon Decorations NYC | Helium Room Fill", "url": "https://ecomsubsny.github.io/shop/ceiling-balloon-decorations-nyc.html"}, {"title": "Christmas Balloon Delivery NYC | Holiday Balloons Manhattan", "url": "https://ecomsubsny.github.io/shop/christmas-balloon-delivery-nyc.html"}, {"title": "College Event Balloon Decorations NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/college-event-balloon-decorations-nyc.html"}, {"title": "Confetti Balloon Delivery NYC | Clear & Bubble Balloons", "url": "https://ecomsubsny.github.io/shop/confetti-balloon-delivery-nyc.html"}, {"title": "Confirmation Balloon Decorations NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/confirmation-balloon-decorations-nyc.html"}, {"title": "Congratulations Balloons Delivery NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/congratulations-balloons-delivery-nyc.html"}, {"title": "Corporate Balloon Delivery NYC | Balloon Company Manhattan", "url": "https://ecomsubsny.github.io/shop/corporate-balloon-delivery-nyc.html"}, {"title": "Corporate Balloon Gifts NYC | Client & Employee Gifts", "url": "https://ecomsubsny.github.io/shop/corporate-balloon-gifts-nyc.html"}, {"title": "Custom Birthday Balloons NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/custom-birthday-balloons-nyc.html"}, {"title": "Custom Foil Balloons NYC | Mylar Balloon Delivery Manhattan", "url": "https://ecomsubsny.github.io/shop/custom-foil-balloons-nyc.html"}, {"title": "Custom Logo Balloons NYC | Logo Balloon Printing Manhattan", "url": "https://ecomsubsny.github.io/shop/custom-logo-balloons-nyc.html"}, {"title": "Custom Logo Printed Balloons NYC | Balloon Printing", "url": "https://ecomsubsny.github.io/shop/custom-logo-printed-balloons-nyc.html"}, {"title": "Custom Message Balloons NYC | Word & Thank You Balloons", "url": "https://ecomsubsny.github.io/shop/custom-message-balloons-nyc.html"}, {"title": "Custom Name Balloons NYC | Personalized Name Balloons", "url": "https://ecomsubsny.github.io/shop/custom-name-balloons-nyc.html"}, {"title": "Custom Photo Balloons NYC | Photo Balloons Near Me", "url": "https://ecomsubsny.github.io/shop/custom-photo-balloons-nyc.html"}, {"title": "Custom Printed Balloons NYC | Balloon Printing Near Me", "url": "https://ecomsubsny.github.io/shop/custom-printed-balloons-nyc.html"}, {"title": "Easter Balloon Delivery NYC | Pastel & Bunny Balloons", "url": "https://ecomsubsny.github.io/shop/easter-balloon-delivery-nyc.html"}, {"title": "Engagement Balloon Delivery NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/engagement-balloon-delivery-nyc.html"}, {"title": "Fall Balloons NYC | Orange, Maroon & Brown Balloons", "url": "https://ecomsubsny.github.io/shop/fall-balloons-nyc.html"}, {"title": "Father's Day Balloon Delivery NYC | Balloons for Dad", "url": "https://ecomsubsny.github.io/shop/fathers-day-balloon-delivery-nyc.html"}, {"title": "First Birthday Balloon Delivery NYC | 1st Birthday Balloons", "url": "https://ecomsubsny.github.io/shop/first-birthday-balloon-delivery-nyc.html"}, {"title": "First Communion Balloon Decorations NYC | Baptism Balloons", "url": "https://ecomsubsny.github.io/shop/first-communion-balloon-decorations-nyc.html"}, {"title": "Gender Reveal Balloon Delivery NYC | Pink & Blue Balloons", "url": "https://ecomsubsny.github.io/shop/gender-reveal-balloon-delivery-nyc.html"}, {"title": "Get Well Soon Balloon Delivery NYC | Hospital Balloons", "url": "https://ecomsubsny.github.io/shop/get-well-soon-balloon-delivery-nyc.html"}, {"title": "Graduation Balloon Delivery NYC | Grad Balloons Near Me", "url": "https://ecomsubsny.github.io/shop/graduation-balloon-delivery-nyc.html"}, {"title": "Grand Opening Balloon Delivery NYC | Grand Opening Balloons", "url": "https://ecomsubsny.github.io/shop/grand-opening-balloon-delivery-nyc.html"}, {"title": "Halloween Balloon Delivery NYC | Black & Orange Balloons", "url": "https://ecomsubsny.github.io/shop/halloween-balloon-delivery-nyc.html"}, {"title": "Juneteenth Balloon Delivery NYC | Red, Black & Green", "url": "https://ecomsubsny.github.io/shop/juneteenth-balloon-delivery-nyc.html"}, {"title": "Kids Birthday Balloon Decorations NYC | Unicorn & Mermaid", "url": "https://ecomsubsny.github.io/shop/kids-birthday-balloon-decorations-nyc.html"}, {"title": "Letter Balloons NYC | Alphabet & Word Balloons Near Me", "url": "https://ecomsubsny.github.io/shop/letter-balloons-nyc.html"}, {"title": "Mother's Day Balloon Delivery NYC | Balloons for Mom", "url": "https://ecomsubsny.github.io/shop/mothers-day-balloon-delivery-nyc.html"}, {"title": "New Baby Balloon Delivery NYC | Welcome Baby Balloons", "url": "https://ecomsubsny.github.io/shop/new-baby-balloon-delivery-nyc.html"}, {"title": "New Year Balloon Delivery NYC | Gold & Silver Balloons", "url": "https://ecomsubsny.github.io/shop/new-year-balloon-delivery-nyc.html"}, {"title": "Next Day Balloon Delivery NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/next-day-balloon-delivery-nyc.html"}, {"title": "Number Balloons NYC | Big Number Balloons Near Me", "url": "https://ecomsubsny.github.io/shop/number-balloons-nyc.html"}, {"title": "Office Party Balloon Decorations NYC | Workplace Balloons", "url": "https://ecomsubsny.github.io/shop/office-party-balloon-decorations-nyc.html"}, {"title": "Online Balloon Delivery NYC | Order Balloons Online 24/7", "url": "https://ecomsubsny.github.io/shop/online-balloon-delivery-nyc.html"}, {"title": "Organic Balloon Decorations NYC | Garlands & Balloon Clouds", "url": "https://ecomsubsny.github.io/shop/organic-balloon-decorations-nyc.html"}, {"title": "Party Balloon Decorations NYC | Balloon Decor Near Me", "url": "https://ecomsubsny.github.io/shop/party-balloon-decorations-nyc.html"}, {"title": "Personalized Balloons NYC | Custom Balloons Near Me", "url": "https://ecomsubsny.github.io/shop/personalized-balloons-nyc.html"}, {"title": "Product Launch Balloon Decorations NYC | Event Balloons", "url": "https://ecomsubsny.github.io/shop/product-launch-balloon-decorations-nyc.html"}, {"title": "Prom Balloon Delivery NYC | Promposal & Prom Party Balloons", "url": "https://ecomsubsny.github.io/shop/prom-balloon-delivery-nyc.html"}, {"title": "Promotional Balloons NYC | Logo & Printed Balloons Manhattan", "url": "https://ecomsubsny.github.io/shop/promotional-balloons-nyc.html"}, {"title": "Rehearsal Dinner Balloon Decorations NYC | Manhattan", "url": "https://ecomsubsny.github.io/shop/rehearsal-dinner-balloon-decorations-nyc.html"}, {"title": "Retirement Balloon Delivery NYC | Retirement Party Balloons", "url": "https://ecomsubsny.github.io/shop/retirement-balloon-delivery-nyc.html"}, {"title": "Same Day Balloon Delivery NYC | NYC Balloon Shop", "url": "https://ecomsubsny.github.io/shop/same-day-balloon-delivery-nyc.html"}, {"title": "Scheduled Balloon Delivery NYC | Pre-Order Balloons", "url": "https://ecomsubsny.github.io/shop/scheduled-balloon-delivery-nyc.html"}, {"title": "School Event Balloon Delivery NYC | School Balloons", "url": "https://ecomsubsny.github.io/shop/school-event-balloon-delivery-nyc.html"}, {"title": "Spring Balloons NYC | Pastel Balloon Bouquets & Garlands", "url": "https://ecomsubsny.github.io/shop/spring-balloons-nyc.html"}, {"title": "St. Patrick's Day Balloons NYC | Green Balloons Manhattan", "url": "https://ecomsubsny.github.io/shop/st-patricks-day-balloons-nyc.html"}, {"title": "Store Opening Balloon Decorations NYC | Balloon Store", "url": "https://ecomsubsny.github.io/shop/store-opening-balloon-decorations-nyc.html"}, {"title": "Summer Party Balloons NYC | Party Balloons Delivered", "url": "https://ecomsubsny.github.io/shop/summer-party-balloons-nyc.html"}, {"title": "Sweet 16 Balloon Decorations NYC | 16 Birthday Balloons", "url": "https://ecomsubsny.github.io/shop/sweet-16-balloon-decorations-nyc.html"}, {"title": "Thanksgiving Balloon Delivery NYC | Fall Harvest Balloons", "url": "https://ecomsubsny.github.io/shop/thanksgiving-balloon-delivery-nyc.html"}, {"title": "Valentine's Day Balloon Delivery NYC | Heart Balloons", "url": "https://ecomsubsny.github.io/shop/valentines-day-balloon-delivery-nyc.html"}, {"title": "Wedding Balloon Delivery NYC | Bride & Wedding Balloons", "url": "https://ecomsubsny.github.io/shop/wedding-balloon-delivery-nyc.html"}, {"title": "Welcome Home Balloon Delivery NYC | Welcome Back Balloons", "url": "https://ecomsubsny.github.io/shop/welcome-home-balloon-delivery-nyc.html"}, {"title": "Winter Wonderland Balloons NYC | White & Silver Balloons", "url": "https://ecomsubsny.github.io/shop/winter-wonderland-balloons-nyc.html"}];
    var tools = [
      { name: "get_shop_info", description: "NYC Balloon Shop contact, area served and social links",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async function () { return { content: [{ type: "text", text: JSON.stringify({ name: "NYC Balloon Shop", phone: "+1 (212) 300-3597", whatsapp: "https://wa.me/12123003597", email: "nycballoonshop@gmail.com", areaServed: "Manhattan, New York City", url: "https://ecomsubsny.github.io/shop/", social: "@NYCBalloonShop" }) }] }; } },
      { name: "list_services", description: "List all balloon delivery and decor service pages with URLs",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async function () { return { content: [{ type: "text", text: JSON.stringify(SERVICES) }] }; } },
      { name: "search_services", description: "Search service pages by keyword",
        inputSchema: { type: "object", properties: { query: { type: "string", description: "Keyword e.g. birthday, arch, baby shower" } }, required: ["query"], additionalProperties: false },
        execute: async function (args) { var q = String((args && args.query) || "").toLowerCase(); var hits = SERVICES.filter(function (s) { return s.title.toLowerCase().includes(q) || s.url.toLowerCase().includes(q.replace(/\s+/g, "-")); }); return { content: [{ type: "text", text: JSON.stringify(hits) }] }; } },
      { name: "get_ordering_info", description: "How to order: inquiry form, phone/WhatsApp and email",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async function () { return { content: [{ type: "text", text: "Order via the inquiry form on https://ecomsubsny.github.io/shop/ , call/WhatsApp +1 (212) 300-3597 (https://wa.me/12123003597), or email nycballoonshop@gmail.com. Same-day Manhattan delivery often available." }] }; } }
    ];
    if (navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      tools.forEach(function (t) { try { navigator.modelContext.registerTool(t); } catch (e) {} });
    } else if (navigator.modelContext && typeof navigator.modelContext.provideContext === "function") {
      navigator.modelContext.provideContext({ tools: tools });
    }
  } catch (e) {}
})();
