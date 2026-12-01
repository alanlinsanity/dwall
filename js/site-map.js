window.CONTENT_READY.then(function(){
  const mapEl = document.getElementById("site-map");
  if(!mapEl || typeof L === "undefined") return;

  const map = L.map("site-map", {
    scrollWheelZoom: false,
    zoomControl: true,
    zoomSnap: 0.5
  }).setView([1.345, 103.79], 11);

  // Keyless basemap (standard OpenStreetMap tiles, no API key needed).
  // If those tiles ever fail to load, fall back to Esri's free street map.
  const osm = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    maxZoom: 19
  }).addTo(map);

  let switched = false;
  osm.on("tileerror", function(){
    if(switched) return;
    switched = true;
    map.removeLayer(osm);
    L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}", {
      attribution: 'Tiles &copy; Esri',
      maxZoom: 18
    }).addTo(map);
  });

  // Mini icons for the pins: building = dormitory, bed = hostel,
  // hard hat = coming soon / under construction.
  const GLYPH = {
    dorm: '<path fill-rule="evenodd" d="M5 21V3h10v6h4v12H5zM8 6h2v2H8V6zm0 4h2v2H8v-2zm0 4h2v2H8v-2zm4 0h2v2h-2v-2zm0 4h2v2h-2v-2zm4-5h1.5v2H16v-2zm0 4h1.5v2H16v-2z"/>',
    hostel: '<path d="M3 5h2v9h14v-2.5A2.5 2.5 0 0 0 16.5 9H10v5H5V5H3zm0 11h18v4h-2v-2H5v2H3v-4zm3-4.5a1.75 1.75 0 1 1 3.5 0 1.75 1.75 0 0 1-3.5 0z"/>',
    coming: '<path d="M12 4a8 8 0 0 0-8 8v2h16v-2a8 8 0 0 0-8-8zm-1.2 1.6h2.4V11h-2.4V5.6zM2.5 15.5h19a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1h-19a1 1 0 0 1-1-1v-1.5a1 1 0 0 1 1-1z"/>'
  };
  function pinIcon(kind){
    const styles = {
      dorm:   "background:var(--navy);color:#fff;border:2px solid #fff;",
      hostel: "background:var(--yellow);color:#13223B;border:2px solid #fff;",
      coming: "background:#fff;color:#0E376B;border:2px dashed #0E376B;"
    }[kind];
    return L.divIcon({
      className: "",
      html: `<div class="map-pin-dot" style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;box-sizing:border-box;${styles}"><svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">${GLYPH[kind]}</svg></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
      popupAnchor: [0, -16]
    });
  }

  // Styles for the photo that appears when hovering a pin.
  const st = document.createElement("style");
  st.textContent = `
    .pin-photo-tip{padding:0;border:0;border-radius:12px;overflow:hidden;box-shadow:0 8px 22px rgba(14,55,107,.28);background:#fff}
    .pin-photo-tip::before{display:none}
    .pin-photo-tip .pp{width:200px}
    .pin-photo-tip .pp img{display:block;width:200px;height:130px;object-fit:cover}
    .pin-photo-tip .pp b{display:block;padding:8px 12px;font:600 13px/1.3 var(--font-body,sans-serif);color:#13223B}
    .map-pin-popup .pop-img{display:block;width:100%;height:110px;object-fit:cover;border-radius:8px;margin-bottom:8px}`;
  document.head.appendChild(st);

  const navyIcon = pinIcon("dorm");
  const goldIcon = pinIcon("hostel");
  const comingIcon = pinIcon("coming");

  // Anchor the visible area to the whole of Singapore (roughly Tuas in
  // the west to Changi in the east, Woodlands in the north to Sentosa
  // in the south) so the map always shows the full island, regardless
  // of how tightly clustered the actual property pins happen to be.
  const bounds = [
    [1.15, 103.60],
    [1.48, 104.10]
  ];

  function addPin(item, kind){
    if(typeof item.lat !== "number" || typeof item.lng !== "number") return;
    const isDorm = kind === "dormitory";
    const coming = isDorm && item.status === "coming";
    const icon = coming ? comingIcon : (isDorm ? navyIcon : goldIcon);
    const detailUrl = `/detail?type=${kind}&id=${item.id}`;
    const bedsTxt = item.beds ? `${Number(item.beds).toLocaleString()} beds` : "";
    const statLine = coming
      ? `Opening ${item.openingDate || "soon"}${bedsTxt ? " · " + bedsTxt : ""}`
      : (isDorm ? bedsTxt : "Backpacker hostel");

    const photo = item.heroImage ? bustImg(item.heroImage, 400) : "";
    const popupHTML = `<div class="map-pin-popup">
      ${photo ? `<img class="pop-img" src="${photo}" alt="${item.name}">` : ""}
      <span class="kind ${isDorm ? "dorm" : "hostel"}">${coming ? "Coming soon" : (isDorm ? "D Wall dormitory" : "TWL Hospitality")}</span>
      <span class="name">${item.name}</span>
      <span class="meta">${item.location} · ${statLine}</span>
      <a href="${detailUrl}">View details →</a>
    </div>`;

    const marker = L.marker([item.lat, item.lng], { icon }).addTo(map).bindPopup(popupHTML);
    if(photo){
      marker.bindTooltip(
        `<div class="pp"><img src="${photo}" alt=""><b>${item.name}</b></div>`,
        { direction: "top", offset: [0, -18], opacity: 1, className: "pin-photo-tip" }
      );
    }
    bounds.push([item.lat, item.lng]);
  }

  if(typeof DORMITORIES !== "undefined") DORMITORIES.forEach(d => addPin(d, "dormitory"));
  if(typeof HOSTELS !== "undefined") HOSTELS.forEach(h => addPin(h, "hostel"));

  if(bounds.length){
    map.fitBounds(bounds, { padding: [20, 20], maxZoom: 13 });
    // nudge in a little (0 = whole island fitted, 0.5 = slightly closer, 1 = closer still)
    map.setZoom(map.getZoom() + 0.5);
  }
});
