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
    [["ard", "https://nycballoonshop.com/.well-known/ard.json", "application/json"],
     ["alternate", "https://nycballoonshop.com/llms.txt", "text/markdown"],
     ["alternate", "https://nycballoonshop.com/.well-known/webmcp.json", "application/json"]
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
    var SERVICES = [{"title": "Balloon Delivery NYC | NYC Balloon Shop in Manhattan", "url": "https://nycballoonshop.com/"}, {"title": "18th Birthday Balloon Delivery NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/18th-birthday-balloon-delivery-nyc"}, {"title": "21st Birthday Balloons NYC | Delivered in Manhattan", "url": "https://nycballoonshop.com/21st-birthday-balloons-nyc"}, {"title": "30th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://nycballoonshop.com/30th-birthday-balloons-nyc"}, {"title": "40th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://nycballoonshop.com/40th-birthday-balloons-nyc"}, {"title": "4th of July Balloon Delivery NYC | Red, White & Blue", "url": "https://nycballoonshop.com/4th-of-july-balloon-delivery-nyc"}, {"title": "50th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://nycballoonshop.com/50th-birthday-balloons-nyc"}, {"title": "60th Birthday Balloons NYC | Delivered in Manhattan", "url": "https://nycballoonshop.com/60th-birthday-balloons-nyc"}, {"title": "Adult Birthday Balloon Decorations NYC | Manhattan", "url": "https://nycballoonshop.com/adult-birthday-balloon-decorations-nyc"}, {"title": "Anniversary Balloon Delivery NYC | Manhattan Same Day", "url": "https://nycballoonshop.com/anniversary-balloon-delivery-nyc"}, {"title": "Baby Shower Balloon Delivery NYC | Manhattan Decor", "url": "https://nycballoonshop.com/baby-shower-balloon-delivery-nyc"}, {"title": "Back to School Balloon Delivery NYC | Manhattan", "url": "https://nycballoonshop.com/back-to-school-balloon-delivery-nyc"}, {"title": "Balloon Arch NYC | Delivery & Installation Manhattan", "url": "https://nycballoonshop.com/balloon-arch-nyc"}, {"title": "Balloon Backdrop NYC | Photo Backdrops in Manhattan", "url": "https://nycballoonshop.com/balloon-backdrop-nyc"}, {"title": "Balloon Bouquet Delivery NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/balloon-bouquet-delivery-nyc"}, {"title": "Balloon Centerpieces NYC | Table Balloons in Manhattan", "url": "https://nycballoonshop.com/balloon-centerpieces-nyc"}, {"title": "Balloon Columns NYC | $250 Delivered in Manhattan", "url": "https://nycballoonshop.com/balloon-columns-nyc"}, {"title": "Balloon Decoration and Installation NYC | Manhattan", "url": "https://nycballoonshop.com/balloon-decoration-and-installation-nyc"}, {"title": "Balloon Garland NYC | Organic Garlands in Manhattan", "url": "https://nycballoonshop.com/balloon-garland-nyc"}, {"title": "Balloon Towers NYC | Tall Balloon Stands in Manhattan", "url": "https://nycballoonshop.com/balloon-towers-nyc"}, {"title": "Balloon Wall NYC | Photo Walls & Backdrops Manhattan", "url": "https://nycballoonshop.com/balloon-wall-nyc"}, {"title": "Bar Mitzvah Balloon Decorations NYC | Manhattan", "url": "https://nycballoonshop.com/bar-mitzvah-balloon-decorations-nyc"}, {"title": "Birthday Balloon Delivery NYC | Manhattan | NYC Balloon Shop", "url": "https://nycballoonshop.com/birthday-balloon-delivery"}, {"title": "Branded Balloons NYC | Logo & Company Balloons Manhattan", "url": "https://nycballoonshop.com/branded-balloons-nyc"}, {"title": "Bridal Shower Balloon Delivery NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/bridal-shower-balloon-delivery-nyc"}, {"title": "Business Event Balloons NYC | Event Decor Manhattan", "url": "https://nycballoonshop.com/business-event-balloons-nyc"}, {"title": "Ceiling Balloon Decorations NYC | Helium Room Fill", "url": "https://nycballoonshop.com/ceiling-balloon-decorations-nyc"}, {"title": "Christmas Balloon Delivery NYC | Holiday Balloons Manhattan", "url": "https://nycballoonshop.com/christmas-balloon-delivery-nyc"}, {"title": "College Event Balloon Decorations NYC | Manhattan", "url": "https://nycballoonshop.com/college-event-balloon-decorations-nyc"}, {"title": "Confetti Balloon Delivery NYC | Clear & Bubble Balloons", "url": "https://nycballoonshop.com/confetti-balloon-delivery-nyc"}, {"title": "Confirmation Balloon Decorations NYC | Manhattan", "url": "https://nycballoonshop.com/confirmation-balloon-decorations-nyc"}, {"title": "Congratulations Balloons Delivery NYC | Manhattan", "url": "https://nycballoonshop.com/congratulations-balloons-delivery-nyc"}, {"title": "Corporate Balloon Delivery NYC | Balloon Company Manhattan", "url": "https://nycballoonshop.com/corporate-balloon-delivery-nyc"}, {"title": "Corporate Balloon Gifts NYC | Client & Employee Gifts", "url": "https://nycballoonshop.com/corporate-balloon-gifts-nyc"}, {"title": "Custom Birthday Balloons NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/custom-birthday-balloons-nyc"}, {"title": "Custom Foil Balloons NYC | Mylar Balloon Delivery Manhattan", "url": "https://nycballoonshop.com/custom-foil-balloons-nyc"}, {"title": "Custom Logo Balloons NYC | Logo Balloon Printing Manhattan", "url": "https://nycballoonshop.com/custom-logo-balloons-nyc"}, {"title": "Custom Logo Printed Balloons NYC | Balloon Printing", "url": "https://nycballoonshop.com/custom-logo-printed-balloons-nyc"}, {"title": "Custom Message Balloons NYC | Word & Thank You Balloons", "url": "https://nycballoonshop.com/custom-message-balloons-nyc"}, {"title": "Custom Name Balloons NYC | Personalized Name Balloons", "url": "https://nycballoonshop.com/custom-name-balloons-nyc"}, {"title": "Custom Photo Balloons NYC | Photo Balloons Near Me", "url": "https://nycballoonshop.com/custom-photo-balloons-nyc"}, {"title": "Custom Printed Balloons NYC | Balloon Printing Near Me", "url": "https://nycballoonshop.com/custom-printed-balloons-nyc"}, {"title": "Easter Balloon Delivery NYC | Pastel & Bunny Balloons", "url": "https://nycballoonshop.com/easter-balloon-delivery-nyc"}, {"title": "Engagement Balloon Delivery NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/engagement-balloon-delivery-nyc"}, {"title": "Fall Balloons NYC | Orange, Maroon & Brown Balloons", "url": "https://nycballoonshop.com/fall-balloons-nyc"}, {"title": "Father's Day Balloon Delivery NYC | Balloons for Dad", "url": "https://nycballoonshop.com/fathers-day-balloon-delivery-nyc"}, {"title": "First Birthday Balloon Delivery NYC | 1st Birthday Balloons", "url": "https://nycballoonshop.com/first-birthday-balloon-delivery-nyc"}, {"title": "First Communion Balloon Decorations NYC | Baptism Balloons", "url": "https://nycballoonshop.com/first-communion-balloon-decorations-nyc"}, {"title": "Gender Reveal Balloon Delivery NYC | Pink & Blue Balloons", "url": "https://nycballoonshop.com/gender-reveal-balloon-delivery-nyc"}, {"title": "Get Well Soon Balloon Delivery NYC | Hospital Balloons", "url": "https://nycballoonshop.com/get-well-soon-balloon-delivery-nyc"}, {"title": "Graduation Balloon Delivery NYC | Grad Balloons Near Me", "url": "https://nycballoonshop.com/graduation-balloon-delivery-nyc"}, {"title": "Grand Opening Balloon Delivery NYC | Grand Opening Balloons", "url": "https://nycballoonshop.com/grand-opening-balloon-delivery-nyc"}, {"title": "Halloween Balloon Delivery NYC | Black & Orange Balloons", "url": "https://nycballoonshop.com/halloween-balloon-delivery-nyc"}, {"title": "Juneteenth Balloon Delivery NYC | Red, Black & Green", "url": "https://nycballoonshop.com/juneteenth-balloon-delivery-nyc"}, {"title": "Kids Birthday Balloon Decorations NYC | Unicorn & Mermaid", "url": "https://nycballoonshop.com/kids-birthday-balloon-decorations-nyc"}, {"title": "Letter Balloons NYC | Alphabet & Word Balloons Near Me", "url": "https://nycballoonshop.com/letter-balloons-nyc"}, {"title": "Mother's Day Balloon Delivery NYC | Balloons for Mom", "url": "https://nycballoonshop.com/mothers-day-balloon-delivery-nyc"}, {"title": "New Baby Balloon Delivery NYC | Welcome Baby Balloons", "url": "https://nycballoonshop.com/new-baby-balloon-delivery-nyc"}, {"title": "New Year Balloon Delivery NYC | Gold & Silver Balloons", "url": "https://nycballoonshop.com/new-year-balloon-delivery-nyc"}, {"title": "Next Day Balloon Delivery NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/next-day-balloon-delivery-nyc"}, {"title": "Number Balloons NYC | Big Number Balloons Near Me", "url": "https://nycballoonshop.com/number-balloons-nyc"}, {"title": "Office Party Balloon Decorations NYC | Workplace Balloons", "url": "https://nycballoonshop.com/office-party-balloon-decorations-nyc"}, {"title": "Online Balloon Delivery NYC | Order Balloons Online 24/7", "url": "https://nycballoonshop.com/online-balloon-delivery-nyc"}, {"title": "Organic Balloon Decorations NYC | Garlands & Balloon Clouds", "url": "https://nycballoonshop.com/organic-balloon-decorations-nyc"}, {"title": "Party Balloon Decorations NYC | Balloon Decor Near Me", "url": "https://nycballoonshop.com/party-balloon-decorations-nyc"}, {"title": "Personalized Balloons NYC | Custom Balloons Near Me", "url": "https://nycballoonshop.com/personalized-balloons-nyc"}, {"title": "Product Launch Balloon Decorations NYC | Event Balloons", "url": "https://nycballoonshop.com/product-launch-balloon-decorations-nyc"}, {"title": "Prom Balloon Delivery NYC | Promposal & Prom Party Balloons", "url": "https://nycballoonshop.com/prom-balloon-delivery-nyc"}, {"title": "Promotional Balloons NYC | Logo & Printed Balloons Manhattan", "url": "https://nycballoonshop.com/promotional-balloons-nyc"}, {"title": "Rehearsal Dinner Balloon Decorations NYC | Manhattan", "url": "https://nycballoonshop.com/rehearsal-dinner-balloon-decorations-nyc"}, {"title": "Retirement Balloon Delivery NYC | Retirement Party Balloons", "url": "https://nycballoonshop.com/retirement-balloon-delivery-nyc"}, {"title": "Same Day Balloon Delivery NYC | NYC Balloon Shop", "url": "https://nycballoonshop.com/same-day-balloon-delivery-nyc"}, {"title": "Scheduled Balloon Delivery NYC | Pre-Order Balloons", "url": "https://nycballoonshop.com/scheduled-balloon-delivery-nyc"}, {"title": "School Event Balloon Delivery NYC | School Balloons", "url": "https://nycballoonshop.com/school-event-balloon-delivery-nyc"}, {"title": "Spring Balloons NYC | Pastel Balloon Bouquets & Garlands", "url": "https://nycballoonshop.com/spring-balloons-nyc"}, {"title": "St. Patrick's Day Balloons NYC | Green Balloons Manhattan", "url": "https://nycballoonshop.com/st-patricks-day-balloons-nyc"}, {"title": "Store Opening Balloon Decorations NYC | Balloon Store", "url": "https://nycballoonshop.com/store-opening-balloon-decorations-nyc"}, {"title": "Summer Party Balloons NYC | Party Balloons Delivered", "url": "https://nycballoonshop.com/summer-party-balloons-nyc"}, {"title": "Sweet 16 Balloon Decorations NYC | 16 Birthday Balloons", "url": "https://nycballoonshop.com/sweet-16-balloon-decorations-nyc"}, {"title": "Thanksgiving Balloon Delivery NYC | Fall Harvest Balloons", "url": "https://nycballoonshop.com/thanksgiving-balloon-delivery-nyc"}, {"title": "Valentine's Day Balloon Delivery NYC | Heart Balloons", "url": "https://nycballoonshop.com/valentines-day-balloon-delivery-nyc"}, {"title": "Wedding Balloon Delivery NYC | Bride & Wedding Balloons", "url": "https://nycballoonshop.com/wedding-balloon-delivery-nyc"}, {"title": "Welcome Home Balloon Delivery NYC | Welcome Back Balloons", "url": "https://nycballoonshop.com/welcome-home-balloon-delivery-nyc"}, {"title": "Winter Wonderland Balloons NYC | White & Silver Balloons", "url": "https://nycballoonshop.com/winter-wonderland-balloons-nyc"}];
    var tools = [
      { name: "get_shop_info", description: "NYC Balloon Shop contact, area served and social links",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async function () { return { content: [{ type: "text", text: JSON.stringify({ name: "NYC Balloon Shop", phone: "+1 (212) 300-3597", whatsapp: "https://wa.me/12123003597", email: "nycballoonshop@gmail.com", areaServed: "Manhattan, New York City", url: "https://nycballoonshop.com/", social: "@NYCBalloonShop" }) }] }; } },
      { name: "list_services", description: "List all balloon delivery and decor service pages with URLs",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async function () { return { content: [{ type: "text", text: JSON.stringify(SERVICES) }] }; } },
      { name: "search_services", description: "Search service pages by keyword",
        inputSchema: { type: "object", properties: { query: { type: "string", description: "Keyword e.g. birthday, arch, baby shower" } }, required: ["query"], additionalProperties: false },
        execute: async function (args) { var q = String((args && args.query) || "").toLowerCase(); var hits = SERVICES.filter(function (s) { return s.title.toLowerCase().includes(q) || s.url.toLowerCase().includes(q.replace(/\s+/g, "-")); }); return { content: [{ type: "text", text: JSON.stringify(hits) }] }; } },
      { name: "get_ordering_info", description: "How to order: inquiry form, phone/WhatsApp and email",
        inputSchema: { type: "object", properties: {}, additionalProperties: false },
        execute: async function () { return { content: [{ type: "text", text: "Order via the inquiry form on https://nycballoonshop.com/ , call/WhatsApp +1 (212) 300-3597 (https://wa.me/12123003597), or email nycballoonshop@gmail.com. Same-day Manhattan delivery often available." }] }; } }
    ];
    if (navigator.modelContext && typeof navigator.modelContext.registerTool === "function") {
      tools.forEach(function (t) { try { navigator.modelContext.registerTool(t); } catch (e) {} });
    } else if (navigator.modelContext && typeof navigator.modelContext.provideContext === "function") {
      navigator.modelContext.provideContext({ tools: tools });
    }
  } catch (e) {}
})();
