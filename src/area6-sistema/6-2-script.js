// src/area6-sistema/6-2-script.js
// Sezione 6.2 - Aspetto, Colori & Brand · script del selettore icone e dei colori (gira nel browser)
// Pacchetto R1: parte staccata da 6-2-aspetto-brand.js, testo invariato.

import { ARCHIVIO_ICONE } from "../shared/archivio-icone.js";

export function script62() {
  return `<script>
    var currentTargetAreaKey = null;
    var activeCategory = "tutte";
    var iconDb = ${JSON.stringify(ARCHIVIO_ICONE)};

    function resolveDriveUrl(url) {
      if (!url) return "";
      url = url.trim();
      if (url.indexOf("/file/d/") !== -1) {
        var parts = url.split("/file/d/")[1].split("/")[0].split("?")[0];
        return "https://lh3.googleusercontent.com/d/" + parts;
      }
      if (url.indexOf("id=") !== -1) {
        var idPart = url.split("id=")[1].split("&")[0];
        return "https://lh3.googleusercontent.com/d/" + idPart;
      }
      return url;
    }

    function updateLogoSrc(val) {
      var resolved = resolveDriveUrl(val);
      var imgDark = document.getElementById("preview_logo_dark");
      var imgLight = document.getElementById("preview_logo_light");
      if (imgDark) imgDark.src = resolved;
      if (imgLight) imgLight.src = resolved;
    }

    function updateLogoControls() {
      var sizeRange = document.getElementById("logo_size_range");
      var zoomRange = document.getElementById("logo_zoom_range");
      var sizeLabel = document.getElementById("logo_size_label");
      var zoomLabel = document.getElementById("logo_zoom_label");
      var imgDark = document.getElementById("preview_logo_dark");
      var imgLight = document.getElementById("preview_logo_light");

      var size = sizeRange ? sizeRange.value : "80";
      var zoom = zoomRange ? zoomRange.value : "100";

      if (sizeLabel) sizeLabel.innerText = size + "px";
      if (zoomLabel) zoomLabel.innerText = zoom + "%";

      var scaleFactor = parseInt(zoom, 10) / 100;
      if (imgDark) {
        imgDark.style.maxHeight = size + "px";
        imgDark.style.transform = "scale(" + scaleFactor + ")";
      }
      if (imgLight) {
        imgLight.style.maxHeight = size + "px";
        imgLight.style.transform = "scale(" + scaleFactor + ")";
      }
    }

    function syncColor(type, val) {
      var hex = document.getElementById("hex_" + type);
      if (hex) hex.value = val.toUpperCase();
      applyTypographyPreview();
    }

    function syncHex(type, val) {
      if (!val.startsWith("#")) val = "#" + val;
      var picker = document.getElementById("picker_" + type);
      if (picker && val.length === 7) {
        picker.value = val;
        applyTypographyPreview();
      }
    }

    function applyTypographyPreview() {
      var pTxt = document.getElementById("hex_txt_primario");
      var sTxt = document.getElementById("hex_txt_secondario");
      var elP = document.getElementById("prev_txt_primario");
      var elS = document.getElementById("prev_txt_secondario");
      if (elP && pTxt) elP.style.color = pTxt.value;
      if (elS && sTxt) elS.style.color = sTxt.value;
    }

    function updateAreaName(areaKey, val) {
      var badgeText = document.getElementById("badge_text_" + areaKey);
      if (badgeText) badgeText.innerText = "Area " + areaKey.replace("area_", "") + ": " + (val || "Macro-Area");
    }

    // Pacchetto F: controllo contrasto dei colori Macro-Area su sfondo scuro e chiaro
    function _lum(h) { h = h.replace('#', ''); return [0, 2, 4].map(function (i) { var v = parseInt(h.substr(i, 2), 16) / 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }).reduce(function (s, v, i) { return s + v * [0.2126, 0.7152, 0.0722][i]; }, 0); }
    function _cr(a, b) { var x = _lum(a), y = _lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
    function contrastoArea(areaKey) {
      var sc = (document.getElementById('hex_' + areaKey) || {}).value || '';
      var hc = document.getElementById('hexc_' + areaKey), ch = (hc && (hc.value.trim() || hc.placeholder)) || '';
      if (hc && !hc.value.trim()) hc.placeholder = sc;
      [['contr_s_', sc, '#111218'], ['contr_c_', ch, '#FFFFFF']].forEach(function (x) {
        var box = document.getElementById(x[0] + areaKey); if (!box) return;
        if (!/^#[0-9a-f]{6}$/i.test(x[1])) { box.textContent = 'Formato: #RRGGBB'; return; }
        var c = _cr(x[1], x[2]);
        box.textContent = 'Contrasto ' + c.toFixed(1).replace('.', ',') + ':1 ' + (c >= 4.5 ? '✓ leggibile anche come testo' : '· come testo verrà schiarito/scurito in automatico');
        box.style.color = c >= 4.5 ? '#34d399' : '#fbbf24';
      });
    }
    function syncChiaro(areaKey, val, daPicker) {
      var hex = document.getElementById('hexc_' + areaKey), pk = document.getElementById('pickerc_' + areaKey);
      if (daPicker) { hex.value = val.toUpperCase(); }
      else { var v = val.trim(); if (v && v[0] !== '#') v = '#' + v; if (/^#[0-9a-f]{6}$/i.test(v)) pk.value = v; }
      contrastoArea(areaKey);
    }
    document.addEventListener('DOMContentLoaded', function () { ['area_1', 'area_2', 'area_3', 'area_4', 'area_5', 'area_6'].forEach(contrastoArea); });

    function syncAreaColor(areaKey, val) {
      setTimeout(function () { contrastoArea(areaKey); }, 0);
      var hex = document.getElementById("hex_" + areaKey);
      if (hex) hex.value = val.toUpperCase();
      var badge = document.getElementById("badge_prev_" + areaKey);
      if (badge) badge.style.backgroundColor = val;
    }

    function syncAreaHex(areaKey, val) {
      setTimeout(function () { contrastoArea(areaKey); }, 0);
      if (!val.startsWith("#")) val = "#" + val;
      var picker = document.getElementById("picker_" + areaKey);
      if (picker && val.length === 7) {
        picker.value = val;
        var badge = document.getElementById("badge_prev_" + areaKey);
        if (badge) badge.style.backgroundColor = val;
      }
    }

    function filterByCategory(catId, btnEl) {
      activeCategory = catId;
      var btns = document.querySelectorAll(".icon-cat-btn");
      btns.forEach(function(b) { b.classList.remove("active"); });
      if (btnEl) btnEl.classList.add("active");
      filterModalIcons();
    }
  // Salvataggio asincrono: mantiene la posizione di scroll e mostra il toast in sovraimpressione
    document.addEventListener('DOMContentLoaded', function() {
    // Ripristino posizione scroll dopo il salvataggio
    const savedPos = sessionStorage.getItem('scroll_pos_brand');
    if (savedPos !== null) {
      window.scrollTo(0, parseInt(savedPos, 10));
      sessionStorage.removeItem('scroll_pos_brand');
    }
    const toast = document.getElementById('toastSuccesso');
    if (toast && toast.style.display !== 'none') {
      setTimeout(() => {
        toast.style.display = 'none';
      }, 3000);
    }

    const form = document.querySelector('form[action="/admin/config/aspetto"]') || document.querySelector('form');
    if (!form) return;

    form.addEventListener('submit', async function(e) {
      e.preventDefault(); // Mantiene il controllo dello scroll

      const submitBtn = form.querySelector('[data-barra-salva-invia]') || form.querySelector('button[type="submit"]');
      const testoOriginale = submitBtn ? submitBtn.innerHTML : '';
      if (submitBtn) {
        submitBtn.innerHTML = 'Salvataggio…';
        submitBtn.disabled = true;
      }

      try {
        const formData = new FormData(form);
        const response = await fetch(form.action || '/admin/config/aspetto', {
          method: 'POST',
          body: formData
        });

        if (response.ok) {
          sessionStorage.setItem('scroll_pos_brand', window.scrollY);
          window.location.href = '/admin?view=6-2&success=1';
        } else {
          form.dispatchEvent(new Event('barra-salva:errore'));
          alert('Salvataggio non riuscito: nessuna modifica applicata. Riprova; se si ripete, guarda il Registro 6.4.');
        }
      } catch (err) {
        form.dispatchEvent(new Event('barra-salva:errore'));
        alert('Connessione assente: le modifiche non sono state salvate. Controlla la rete e riprova.');
      } finally {
        if (submitBtn) {
          submitBtn.innerHTML = testoOriginale;
          submitBtn.disabled = false;
        }
      }
    });
  });

    function openIconPicker(areaKey) {
      currentTargetAreaKey = areaKey;
      activeCategory = "tutte";
      var modal = document.getElementById("iconModal");
      var input = document.getElementById("iconSearchInput");
      if (modal) modal.style.display = "flex";
      if (input) {
        input.value = "";
        input.focus();
      }
      var btns = document.querySelectorAll(".icon-cat-btn");
      btns.forEach(function(b, idx) {
        if (idx === 0) b.classList.add("active");
        else b.classList.remove("active");
      });
      renderModalIcons(iconDb);
    }

    function closeIconPicker() {
      var modal = document.getElementById("iconModal");
      if (modal) modal.style.display = "none";
      currentTargetAreaKey = null;
    }

    function handleBackdropClick(e) {
      closeIconPicker();
    }

    function renderModalIcons(list) {
      var container = document.getElementById("iconGridContainer");
      if (!container) return;
      container.innerHTML = "";
      if (!list || list.length === 0) {
        container.innerHTML = "<div class='icon-empty-notice'>Nessuna icona trovata per questa ricerca o categoria.</div>";
        return;
      }

      list.forEach(function(item) {
        var card = document.createElement("div");
        card.className = "icon-choice-card";

        var visualHtml = "";
        if (item.isEmoji && item.char) {
          visualHtml = "<span class='emoji-preview-lg'>" + item.char + "</span>";
        } else if (item.svg) {
          visualHtml = item.svg;
        }

        card.innerHTML = visualHtml + "<span>" + item.name + "</span>";
        card.onclick = function() {
          selectIcon(item.id);
        };
        container.appendChild(card);
      });
    }

    function filterModalIcons() {
      var query = (document.getElementById("iconSearchInput").value || "").toLowerCase().trim();
      var filtered = iconDb.filter(function(it) {
        var matchCat = (activeCategory === "tutte") || (it.cat === activeCategory);
        if (!matchCat) return false;
        if (!query) return true;
        var matchName = (it.name || "").toLowerCase().indexOf(query) !== -1;
        var matchId = (it.id || "").toLowerCase().indexOf(query) !== -1;
        var matchTags = (it.tags || "").toLowerCase().indexOf(query) !== -1;
        return matchName || matchId || matchTags;
      });
      renderModalIcons(filtered);
    }

        function selectIcon(iconId) {
      if (!currentTargetAreaKey) return;
      var item = iconDb.find(function(it) { return it.id === iconId; });
      if (!item) return;
      // Pacchetto I1-quater: icona di una scheda di 6.2
      if (currentTargetAreaKey.indexOf('scheda:') === 0) {
        var kS = currentTargetAreaKey.slice(7);
        var inS = document.getElementById('scheda62_icona_' + kS); if (inS) inS.value = item.id;
        if (window.disegnaIconaScheda) window.disegnaIconaScheda(kS);
        closeIconPicker();
        return;
      }

      var hiddenInput = document.getElementById("input_icon_" + currentTargetAreaKey);
      if (hiddenInput) hiddenInput.value = item.id;

      var badgeIcon = document.getElementById("badge_icon_" + currentTargetAreaKey);
      if (badgeIcon) {
        if (item.isEmoji && item.char) {
          badgeIcon.innerHTML = "<span class='emoji-badge-span'>" + item.char + "</span>";
        } else if (item.svg) {
          badgeIcon.innerHTML = item.svg.replace("<svg ", "<svg width='20' height='20' style='color: #ffffff;' ");
        }
      }

      // Anteprima immediata in Sidebar
      var areaNum = currentTargetAreaKey.replace("area_", "");
      var sidebarIcon = document.getElementById("sidebar-icon-" + areaNum);
      if (sidebarIcon) {
        if (item.isEmoji && item.char) {
          sidebarIcon.innerHTML = "<span style='font-size: 1.15rem; line-height: 1; display: inline-block;'>" + item.char + "</span>";
        } else if (item.svg) {
          var areaColor = document.getElementById("hex_area_" + areaNum)?.value || "#ffffff";
          sidebarIcon.innerHTML = item.svg.replace("<svg ", "<svg width='18' height='18' style='color: " + areaColor + ";' ");
        }
      }

      closeIconPicker();
    }
  </script>`;
}
