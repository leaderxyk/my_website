(function () {
  "use strict";

  var LS_ENGINE = "nav_search_engine_id";
  var LS_THEME = "nav_theme";
  var LS_AI = "nav_ai_assist_id";
  var LS_WEATHER_CACHE = "nav_weather_cache_v1";
  var LS_CUSTOM_LINKS = "nav_custom_links_v1";
  var LS_NEWS_CACHE = "nav_news_cache_v1";
  var AI_FEEDBACK_MS = 4500;
  var WEATHER_CACHE_MS = 45 * 60 * 1000;
  var NEWS_CACHE_MS = 30 * 60 * 1000;
  var NEWS_LIMIT = 10;
  var DEFAULT_THEME = "light-pink";

  var data = window.NAV_DATA;
  if (!data || !Array.isArray(data.categories)) {
    return;
  }

  var searchForm = document.getElementById("searchForm");
  var searchInput = document.getElementById("searchInput");
  var categoriesEl = document.getElementById("categories");
  var siteTitleEl = document.getElementById("siteTitle");
  var taglineEl = document.getElementById("tagline");
  var clockEl = document.getElementById("clock");
  var engineRow = document.getElementById("engineRow");
  var themeSelect = document.getElementById("themeSelect");
  var helpBtn = document.getElementById("helpBtn");
  var helpModal = document.getElementById("helpModal");
  var helpClose = document.getElementById("helpClose");
  var dailyQuoteEl = document.getElementById("dailyQuote");
  var aiProviderRow = document.getElementById("aiProviderRow");
  var aiAskBtn = document.getElementById("aiAskBtn");
  var aiFeedback = document.getElementById("aiFeedback");
  var aiAssistWrap = document.getElementById("aiAssistWrap");
  var weatherStatusEl = document.getElementById("weatherStatus");
  var weatherCurrentEl = document.getElementById("weatherCurrent");
  var weatherTempEl = document.getElementById("weatherTemp");
  var weatherDescEl = document.getElementById("weatherDesc");
  var weatherLocationEl = document.getElementById("weatherLocation");
  var weatherForecastEl = document.getElementById("weatherForecast");
  var weatherRefreshBtn = document.getElementById("weatherRefresh");
  var newsStatusEl = document.getElementById("newsStatus");
  var newsListEl = document.getElementById("newsList");
  var newsRefreshBtn = document.getElementById("newsRefresh");
  var customLinkForm = document.getElementById("customLinkForm");
  var customLinkTitleInput = document.getElementById("customLinkTitleInput");
  var customLinkUrlInput = document.getElementById("customLinkUrlInput");
  var customLinkCategorySelect = document.getElementById("customLinkCategorySelect");
  var customLinkNewCategoryInput = document.getElementById("customLinkNewCategoryInput");
  var customCategoryList = document.getElementById("customCategoryList");
  var customLinkMsg = document.getElementById("customLinkMsg");

  var engines = normalizeEngines(data);
  var activeEngineId = loadEngineId(engines);

  var aiProviders = normalizeAiProviders(data);
  var activeAiId = loadAiId(aiProviders);
  var aiFeedbackTimer = null;
  var NEWS_FEEDS = [
    "https://news.google.com/rss?hl=zh-CN&gl=CN&ceid=CN:zh-Hans",
    "https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=zh-CN&gl=CN&ceid=CN:zh-Hans",
  ];

  function normalizeEngines(d) {
    var list = d.searchEngines;
    if (Array.isArray(list) && list.length > 0) {
      return list.filter(function (e) {
        return e && e.id && e.template;
      });
    }
    var tpl = d.searchTemplate || "https://www.google.com/search?q={q}&hl=zh-CN";
    return [{ id: "default", label: "搜索", template: tpl }];
  }

  function loadEngineId(engs) {
    var defId = data.defaultSearchEngineId;
    var fallback = engs[0] ? engs[0].id : "default";
    if (!defId) defId = fallback;
    var saved = null;
    try {
      saved = localStorage.getItem(LS_ENGINE);
    } catch (e) {
      saved = null;
    }
    var pick = saved || defId;
    var found = engs.some(function (e) {
      return e.id === pick;
    });
    return found ? pick : fallback;
  }

  function setActiveEngineId(id) {
    activeEngineId = id;
    try {
      localStorage.setItem(LS_ENGINE, id);
    } catch (e) {}
    updateEngineUI();
  }

  function getActiveTemplate() {
    var t = null;
    engines.forEach(function (e) {
      if (e.id === activeEngineId) t = e.template;
    });
    return t || (engines[0] && engines[0].template) || data.searchTemplate;
  }

  function updateEngineUI() {
    if (!engineRow) return;
    var buttons = engineRow.querySelectorAll(".engine-pill");
    buttons.forEach(function (btn) {
      var id = btn.getAttribute("data-engine-id");
      var on = id === activeEngineId;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.classList.toggle("is-active", on);
    });
  }

  function renderEngines() {
    if (!engineRow || engines.length < 2) {
      if (engineRow) engineRow.hidden = true;
      return;
    }
    engineRow.hidden = false;
    engineRow.innerHTML = "";
    engines.forEach(function (eng) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "engine-pill";
      btn.setAttribute("data-engine-id", eng.id);
      btn.setAttribute("role", "tab");
      btn.setAttribute("id", "tab-engine-" + eng.id);
      btn.setAttribute("aria-controls", "searchForm");
      btn.textContent = eng.label || eng.id;
      btn.addEventListener("click", function () {
        setActiveEngineId(eng.id);
        if (searchInput) searchInput.focus();
      });
      engineRow.appendChild(btn);
    });
    updateEngineUI();
  }

  function buildSearchUrl(query) {
    var template =
      getActiveTemplate() ||
      "https://www.google.com/search?q={q}&hl=zh-CN";
    return template.replace("{q}", encodeURIComponent(query.trim()));
  }

  function normalizeAiProviders(d) {
    var list = d.aiAssistProviders;
    if (!Array.isArray(list) || list.length === 0) return [];
    return list
      .filter(function (p) {
        return p && p.id && (p.template || p.url);
      })
      .map(function (p) {
        var template = p.template || p.url;
        var openOnly = !!p.openOnly;
        if (!openOnly && template.indexOf("{q}") === -1) {
          openOnly = true;
        }
        return {
          id: p.id,
          label: p.label || p.id,
          template: template,
          openOnly: openOnly,
        };
      });
  }

  function loadAiId(list) {
    if (!list || !list.length) return null;
    var defId = data.defaultAiAssistId;
    var fallback = list[0].id;
    if (!defId) defId = fallback;
    var saved = null;
    try {
      saved = localStorage.getItem(LS_AI);
    } catch (e) {
      saved = null;
    }
    var pick = saved || defId;
    var found = list.some(function (p) {
      return p.id === pick;
    });
    return found ? pick : fallback;
  }

  function setActiveAiId(id) {
    activeAiId = id;
    try {
      localStorage.setItem(LS_AI, id);
    } catch (e) {}
    updateAiProviderUI();
    updateAiAskButtonLabel();
  }

  function getActiveAiProvider() {
    var p = null;
    aiProviders.forEach(function (x) {
      if (x.id === activeAiId) p = x;
    });
    return p || (aiProviders[0] ? aiProviders[0] : null);
  }

  function updateAiProviderUI() {
    if (!aiProviderRow) return;
    var buttons = aiProviderRow.querySelectorAll(".ai-pill");
    buttons.forEach(function (btn) {
      var id = btn.getAttribute("data-ai-id");
      var on = id === activeAiId;
      btn.setAttribute("aria-selected", on ? "true" : "false");
      btn.classList.toggle("is-active", on);
    });
  }

  function updateAiAskButtonLabel() {
    if (!aiAskBtn) return;
    var p = getActiveAiProvider();
    if (!p) {
      aiAskBtn.textContent = "问 AI";
      return;
    }
    aiAskBtn.textContent = "问 AI（" + p.label + "）";
  }

  function showAiFeedback(msg) {
    if (!aiFeedback) return;
    if (aiFeedbackTimer) {
      clearTimeout(aiFeedbackTimer);
      aiFeedbackTimer = null;
    }
    aiFeedback.textContent = msg || "";
    if (!msg) return;
    aiFeedbackTimer = setTimeout(function () {
      aiFeedback.textContent = "";
      aiFeedbackTimer = null;
    }, AI_FEEDBACK_MS);
  }

  function renderAiProviders() {
    if (!aiProviderRow || !aiAssistWrap) return;
    if (aiProviders.length === 0) {
      aiAssistWrap.hidden = true;
      if (aiAskBtn) aiAskBtn.hidden = true;
      return;
    }
    aiAssistWrap.hidden = false;
    if (aiAskBtn) aiAskBtn.hidden = false;
    aiProviderRow.innerHTML = "";
    aiProviders.forEach(function (p) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "engine-pill ai-pill";
      btn.setAttribute("data-ai-id", p.id);
      btn.setAttribute("role", "tab");
      btn.setAttribute("id", "tab-ai-" + p.id);
      btn.textContent = p.label;
      btn.title = p.openOnly
        ? "打开 " +
          p.label +
          "；若已输入内容将尝试复制到剪贴板"
        : "在 " + p.label + " 中使用当前输入提问";
      btn.addEventListener("click", function () {
        setActiveAiId(p.id);
        if (searchInput) searchInput.focus();
      });
      aiProviderRow.appendChild(btn);
    });
    updateAiProviderUI();
    updateAiAskButtonLabel();
  }

  function runAiAsk() {
    if (!aiProviders.length) return;
    var trimmed = searchInput ? searchInput.value.trim() : "";
    var p = getActiveAiProvider();
    if (!p) return;

    if (!p.openOnly && trimmed === "") {
      if (searchInput) searchInput.focus();
      showAiFeedback("请先输入要提交给 AI 的内容");
      return;
    }

    var url = p.template;
    if (!p.openOnly) {
      url = url.replace("{q}", encodeURIComponent(trimmed));
      window.open(url, "_blank");
      showAiFeedback("已在新标签页打开 " + p.label);
      return;
    }

    function openSite(message) {
      window.open(p.template, "_blank");
      showAiFeedback(message);
    }

    if (!trimmed) {
      openSite("已在新标签页打开 " + p.label);
      return;
    }

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(trimmed).then(
        function () {
          openSite("已打开 " + p.label + "，问题已复制到剪贴板");
        },
        function () {
          openSite("已打开 " + p.label + "，请手动粘贴问题（复制失败）");
        }
      );
      return;
    }

    openSite("已打开 " + p.label + "，请手动粘贴问题（当前环境无法自动复制）");
  }

  if (data.siteTitle && siteTitleEl) {
    siteTitleEl.textContent = data.siteTitle;
    document.title = data.siteTitle;
  }

  if (data.tagline && taglineEl) {
    taglineEl.textContent = data.tagline;
  }

  if (searchForm) {
    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var q = searchInput ? searchInput.value : "";
      if (!q.trim()) {
        if (searchInput) searchInput.focus();
        return;
      }
      window.location.href = buildSearchUrl(q);
    });
  }

  if (aiAskBtn) {
    aiAskBtn.addEventListener("click", function () {
      runAiAsk();
    });
  }

  if (searchInput && aiProviders.length > 0) {
    searchInput.addEventListener("keydown", function (e) {
      if (e.key !== "Enter") return;
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      runAiAsk();
    });
  }

  function isTypingContext(el) {
    if (!el || !el.tagName) return false;
    var tag = el.tagName;
    return (
      tag === "INPUT" ||
      tag === "TEXTAREA" ||
      tag === "SELECT" ||
      el.isContentEditable
    );
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (isTypingContext(e.target)) return;
      e.preventDefault();
      if (searchInput) searchInput.focus();
      return;
    }
    if (e.key === "?" || (e.shiftKey && e.key === "/")) {
      if (isTypingContext(e.target)) return;
      e.preventDefault();
      openHelp();
      return;
    }
    if (e.key === "Escape" && helpModal && !helpModal.hidden) {
      e.preventDefault();
      closeHelp();
    }
  });

  function openHelp() {
    if (!helpModal) return;
    helpModal.hidden = false;
    document.body.classList.add("modal-open");
    if (helpClose) helpClose.focus();
  }

  function closeHelp() {
    if (!helpModal) return;
    helpModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (helpBtn) helpBtn.focus();
  }

  if (helpBtn) helpBtn.addEventListener("click", openHelp);
  if (helpClose) helpClose.addEventListener("click", closeHelp);
  if (helpModal) {
    helpModal.addEventListener("click", function (e) {
      if (e.target && e.target.getAttribute("data-close-modal") !== null) {
        closeHelp();
      }
    });
  }

  function normalizeTheme(theme) {
    var allowed = {
      "light-purple": true,
      white: true,
      "light-blue": true,
      "light-pink": true,
      dark: true,
    };
    if (theme && allowed[theme]) return theme;
    return DEFAULT_THEME;
  }

  function applyTheme(theme) {
    var t = normalizeTheme(theme);
    document.documentElement.setAttribute("data-theme", t);
    if (themeSelect) themeSelect.value = t;
  }

  function loadTheme() {
    var saved = null;
    try {
      saved = localStorage.getItem(LS_THEME);
    } catch (e) {
      saved = null;
    }
    if (saved) {
      applyTheme(saved);
      return;
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      applyTheme("dark");
      return;
    }
    applyTheme(DEFAULT_THEME);
  }

  if (themeSelect) {
    themeSelect.addEventListener("change", function () {
      var next = normalizeTheme(themeSelect.value);
      applyTheme(next);
      try {
        localStorage.setItem(LS_THEME, next);
      } catch (e) {}
    });
  }

  loadTheme();

  function setWeatherStatus(msg, isError) {
    if (!weatherStatusEl) return;
    weatherStatusEl.textContent = msg || "";
    weatherStatusEl.style.color = isError ? "#c2410c" : "";
  }

  function weatherCodeText(code) {
    var map = {
      0: "晴朗",
      1: "大致晴",
      2: "局部多云",
      3: "阴天",
      45: "有雾",
      48: "雾凇",
      51: "小毛毛雨",
      53: "毛毛雨",
      55: "强毛毛雨",
      61: "小雨",
      63: "中雨",
      65: "大雨",
      66: "冻雨",
      67: "强冻雨",
      71: "小雪",
      73: "中雪",
      75: "大雪",
      80: "阵雨",
      81: "较强阵雨",
      82: "强阵雨",
      95: "雷暴",
      96: "雷暴夹小冰雹",
      99: "雷暴夹冰雹",
    };
    return map[code] || "天气变化中";
  }

  function weekdayLabel(dateText) {
    if (!dateText) return "--";
    var d = new Date(dateText + "T00:00:00");
    if (isNaN(d.getTime())) return "--";
    var labels = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
    return labels[d.getDay()] || "--";
  }

  function loadWeatherCache() {
    try {
      var raw = localStorage.getItem(LS_WEATHER_CACHE);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return parsed && parsed.fetchedAt ? parsed : null;
    } catch (e) {
      return null;
    }
  }

  function saveWeatherCache(payload) {
    try {
      localStorage.setItem(LS_WEATHER_CACHE, JSON.stringify(payload));
    } catch (e) {}
  }

  function getGeoPosition() {
    return new Promise(function (resolve, reject) {
      if (!navigator.geolocation) {
        reject(new Error("geo_not_supported"));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        function (pos) {
          resolve({
            latitude: pos.coords.latitude,
            longitude: pos.coords.longitude,
            source: "geo",
          });
        },
        function () {
          reject(new Error("geo_failed"));
        },
        {
          enableHighAccuracy: false,
          timeout: 8000,
          maximumAge: 10 * 60 * 1000,
        }
      );
    });
  }

  function resolveLocationName(lat, lon, fallback) {
    var reverseUrl =
      "https://geocoding-api.open-meteo.com/v1/reverse?latitude=" +
      encodeURIComponent(lat) +
      "&longitude=" +
      encodeURIComponent(lon) +
      "&language=zh";
    return fetch(reverseUrl)
      .then(function (res) {
        if (!res.ok) throw new Error("reverse_http_error");
        return res.json();
      })
      .then(function (json) {
        var r = json && Array.isArray(json.results) ? json.results[0] : null;
        if (!r || !r.name) return fallback;
        var admin = r.admin1 ? " · " + r.admin1 : "";
        return r.name + admin;
      })
      .catch(function () {
        return fallback;
      });
  }

  function fetchWeather(lat, lon) {
    var url =
      "https://api.open-meteo.com/v1/forecast?latitude=" +
      encodeURIComponent(lat) +
      "&longitude=" +
      encodeURIComponent(lon) +
      "&current=temperature_2m,weather_code,wind_speed_10m" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
      "&timezone=auto&forecast_days=4";
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error("weather_http_error");
      return res.json();
    });
  }

  function renderWeather(locationName, payload) {
    if (!weatherCurrentEl || !weatherTempEl || !weatherDescEl || !weatherForecastEl) return;
    if (!payload || !payload.current || !payload.daily) {
      setWeatherStatus("天气数据格式异常，请稍后重试", true);
      weatherCurrentEl.hidden = true;
      weatherForecastEl.innerHTML = "";
      return;
    }

    var cur = payload.current;
    var temp = Math.round(Number(cur.temperature_2m || 0));
    var wind = Math.round(Number(cur.wind_speed_10m || 0));
    weatherTempEl.textContent = temp + "°C";
    weatherDescEl.textContent =
      weatherCodeText(Number(cur.weather_code)) + " · 风速 " + wind + " km/h";
    if (weatherLocationEl) weatherLocationEl.textContent = locationName || "当前位置";
    weatherCurrentEl.hidden = false;

    var daily = payload.daily;
    var times = daily.time || [];
    var maxArr = daily.temperature_2m_max || [];
    var minArr = daily.temperature_2m_min || [];
    var codeArr = daily.weather_code || [];
    var html = "";
    for (var i = 1; i < Math.min(4, times.length); i++) {
      var day = weekdayLabel(times[i]);
      var min = Math.round(Number(minArr[i] || 0));
      var max = Math.round(Number(maxArr[i] || 0));
      var text = weatherCodeText(Number(codeArr[i]));
      html +=
        '<li class="weather-item">' +
        '<span class="weather-item-day">' +
        day +
        "</span>" +
        '<span class="weather-item-meta">' +
        text +
        " · " +
        min +
        "~" +
        max +
        "°C</span></li>";
    }
    weatherForecastEl.innerHTML = html;
    setWeatherStatus("天气已更新");
  }

  function loadWeather() {
    if (!weatherStatusEl) return;
    if (weatherRefreshBtn) weatherRefreshBtn.disabled = true;
    setWeatherStatus("正在获取天气...");

    var fallback = { latitude: 39.9042, longitude: 116.4074, source: "fallback" };
    getGeoPosition()
      .catch(function () {
        return fallback;
      })
      .then(function (loc) {
        var locationLabel =
          loc.source === "fallback"
            ? "默认城市：北京"
            : "当前位置(" +
              loc.latitude.toFixed(2) +
              ", " +
              loc.longitude.toFixed(2) +
              ")";

        var cache = loadWeatherCache();
        var isCacheFresh =
          cache &&
          Date.now() - cache.fetchedAt < WEATHER_CACHE_MS &&
          Math.abs(cache.latitude - loc.latitude) < 0.2 &&
          Math.abs(cache.longitude - loc.longitude) < 0.2;
        if (isCacheFresh) {
          renderWeather(cache.locationName || locationLabel, cache.payload);
          return null;
        }

        return Promise.all([
          resolveLocationName(loc.latitude, loc.longitude, locationLabel),
          fetchWeather(loc.latitude, loc.longitude),
        ]).then(function (result) {
          var resolvedName = result[0];
          var payload = result[1];
          saveWeatherCache({
            fetchedAt: Date.now(),
            latitude: loc.latitude,
            longitude: loc.longitude,
            locationName: resolvedName,
            payload: payload,
          });
          renderWeather(resolvedName, payload);
          return null;
        });
      })
      .catch(function () {
        setWeatherStatus("天气加载失败，请稍后点击刷新重试", true);
        if (weatherCurrentEl) weatherCurrentEl.hidden = true;
        if (weatherForecastEl) weatherForecastEl.innerHTML = "";
      })
      .finally(function () {
        if (weatherRefreshBtn) weatherRefreshBtn.disabled = false;
      });
  }

  if (weatherRefreshBtn) {
    weatherRefreshBtn.addEventListener("click", function () {
      loadWeather();
    });
  }

  function setNewsStatus(msg, isError) {
    if (!newsStatusEl) return;
    newsStatusEl.textContent = msg || "";
    newsStatusEl.style.color = isError ? "#c2410c" : "";
  }

  function newsPlainText(value) {
    var div = document.createElement("div");
    div.innerHTML = value || "";
    return (div.textContent || "").trim();
  }

  function formatNewsTime(timeText) {
    if (!timeText) return "未知时间";
    var d = new Date(timeText);
    if (isNaN(d.getTime())) return "未知时间";
    var mm = d.getMonth() + 1;
    var dd = d.getDate();
    var hh = d.getHours();
    var mi = d.getMinutes();
    return mm + "-" + dd + " " + pad(hh) + ":" + pad(mi);
  }

  function loadNewsCache() {
    try {
      var raw = localStorage.getItem(LS_NEWS_CACHE);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !parsed.fetchedAt || !Array.isArray(parsed.items)) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function saveNewsCache(items) {
    try {
      localStorage.setItem(
        LS_NEWS_CACHE,
        JSON.stringify({
          fetchedAt: Date.now(),
          items: items,
        })
      );
    } catch (e) {}
  }

  function normalizeNewsItem(item, fallbackSource) {
    if (!item || !item.link || !item.title) return null;
    var title = newsPlainText(item.title);
    if (!title) return null;
    var link = item.link.trim();
    var source = newsPlainText(item.author || item.source || fallbackSource || "综合新闻");
    var publishedAt = item.pubDate || item.published || "";
    return {
      title: title,
      link: link,
      source: source || "综合新闻",
      publishedAt: publishedAt,
    };
  }

  function fetchNewsFeed(feedUrl) {
    var apiUrl =
      "https://api.rss2json.com/v1/api.json?rss_url=" + encodeURIComponent(feedUrl);
    return fetch(apiUrl)
      .then(function (res) {
        if (!res.ok) throw new Error("news_http_error");
        return res.json();
      })
      .then(function (json) {
        if (!json || !Array.isArray(json.items)) return [];
        var fallbackSource = newsPlainText(json.feed && json.feed.title);
        return json.items
          .map(function (item) {
            return normalizeNewsItem(item, fallbackSource);
          })
          .filter(Boolean);
      });
  }

  function mergeNewsItems(list) {
    var map = {};
    var merged = [];
    list.forEach(function (item) {
      var key = (item.link + "::" + item.title).toLowerCase();
      if (map[key]) return;
      map[key] = true;
      merged.push(item);
    });
    merged.sort(function (a, b) {
      var ta = new Date(a.publishedAt).getTime() || 0;
      var tb = new Date(b.publishedAt).getTime() || 0;
      return tb - ta;
    });
    return merged.slice(0, NEWS_LIMIT);
  }

  function renderNews(items) {
    if (!newsListEl) return;
    newsListEl.innerHTML = "";
    if (!items || items.length === 0) {
      setNewsStatus("暂时没有可展示的新闻", true);
      return;
    }
    items.forEach(function (item) {
      var li = document.createElement("li");
      li.className = "news-item";

      var a = document.createElement("a");
      a.className = "news-link";
      a.href = item.link;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = item.title;

      var meta = document.createElement("div");
      meta.className = "news-meta";
      meta.textContent = item.source + " · " + formatNewsTime(item.publishedAt);

      li.appendChild(a);
      li.appendChild(meta);
      newsListEl.appendChild(li);
    });
    setNewsStatus("新闻已更新");
  }

  function loadNews(forceRefresh) {
    if (!newsStatusEl || !newsListEl) return;
    if (newsRefreshBtn) newsRefreshBtn.disabled = true;
    if (!forceRefresh) {
      var cache = loadNewsCache();
      var fresh = cache && Date.now() - cache.fetchedAt < NEWS_CACHE_MS;
      if (fresh) {
        renderNews(cache.items);
        if (newsRefreshBtn) newsRefreshBtn.disabled = false;
        return;
      }
    }

    setNewsStatus("正在获取新闻...");
    Promise.all(
      NEWS_FEEDS.map(function (feedUrl) {
        return fetchNewsFeed(feedUrl);
      })
    )
      .then(function (allLists) {
        var flat = [];
        allLists.forEach(function (arr) {
          flat = flat.concat(arr || []);
        });
        var merged = mergeNewsItems(flat);
        saveNewsCache(merged);
        renderNews(merged);
      })
      .catch(function () {
        setNewsStatus("新闻加载失败，请稍后重试", true);
        newsListEl.innerHTML = "";
      })
      .finally(function () {
        if (newsRefreshBtn) newsRefreshBtn.disabled = false;
      });
  }

  if (newsRefreshBtn) {
    newsRefreshBtn.addEventListener("click", function () {
      loadNews(true);
    });
  }

  function dailyQuote() {
    if (!dailyQuoteEl) return;
    var quotes = data.quotes;
    if (!Array.isArray(quotes) || quotes.length === 0) {
      dailyQuoteEl.hidden = true;
      return;
    }
    var now = new Date();
    var seed = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
    var idx = seed % quotes.length;
    dailyQuoteEl.textContent = quotes[idx];
    dailyQuoteEl.hidden = false;
  }

  dailyQuote();

  function customLinkId() {
    return "cl_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function loadCustomLinks() {
    var dirty = false;
    try {
      var raw = localStorage.getItem(LS_CUSTOM_LINKS);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      var list = parsed.filter(function (item) {
        return item && item.title && item.url;
      }).map(function (item) {
        if (!item.id) {
          item.id = customLinkId();
          dirty = true;
        }
        return item;
      });
      if (dirty) saveCustomLinks(list);
      return list;
    } catch (e) {
      return [];
    }
  }

  function saveCustomLinks(list) {
    try {
      localStorage.setItem(LS_CUSTOM_LINKS, JSON.stringify(list));
    } catch (e) {}
  }

  function normalizeUrl(raw) {
    var value = (raw || "").trim();
    if (!value) return "";
    if (!/^https?:\/\//i.test(value)) value = "https://" + value;
    try {
      var url = new URL(value);
      if (url.protocol !== "http:" && url.protocol !== "https:") return "";
      return url.toString();
    } catch (e) {
      return "";
    }
  }

  function showCustomLinkMsg(msg, isError) {
    if (!customLinkMsg) return;
    customLinkMsg.textContent = msg || "";
    customLinkMsg.style.color = isError ? "#c2410c" : "";
  }

  function getMergedCategories() {
    var merged = (data.categories || []).map(function (cat) {
      return {
        name: cat && cat.name ? cat.name : "未命名",
        links: Array.isArray(cat && cat.links) ? cat.links.slice() : [],
      };
    });
    var byName = {};
    merged.forEach(function (cat, idx) {
      byName[cat.name] = idx;
    });

    loadCustomLinks().forEach(function (item) {
      var catName = item.category || "自定义";
      if (byName[catName] === undefined) {
        byName[catName] = merged.length;
        merged.push({ name: catName, links: [] });
      }
      merged[byName[catName]].links.push({
        title: item.title,
        url: item.url,
        customId: item.id,
      });
    });
    return merged;
  }

  function renderCustomCategoryOptions() {
    if (!customLinkCategorySelect) return;
    customLinkCategorySelect.innerHTML = "";
    if (customCategoryList) customCategoryList.innerHTML = "";
    var names = [];
    (data.categories || []).forEach(function (cat) {
      if (!cat || !cat.name) return;
      if (names.indexOf(cat.name) !== -1) return;
      names.push(cat.name);
    });
    loadCustomLinks().forEach(function (item) {
      var name = item.category || "";
      if (!name || names.indexOf(name) !== -1) return;
      names.push(name);
    });
    if (names.indexOf("自定义") === -1) names.push("自定义");

    names.forEach(function (name) {
      var opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      customLinkCategorySelect.appendChild(opt);
      if (customCategoryList) {
        var listOpt = document.createElement("option");
        listOpt.value = name;
        customCategoryList.appendChild(listOpt);
      }
    });
  }

  function bindCustomLinkForm() {
    if (!customLinkForm) return;
    renderCustomCategoryOptions();
    customLinkForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var title = customLinkTitleInput ? customLinkTitleInput.value.trim() : "";
      var normalizedUrl = normalizeUrl(customLinkUrlInput ? customLinkUrlInput.value : "");
      var selectedCategory = customLinkCategorySelect ? customLinkCategorySelect.value : "自定义";
      var newCategory = customLinkNewCategoryInput
        ? customLinkNewCategoryInput.value.trim()
        : "";
      var category = newCategory || selectedCategory || "自定义";

      if (!title) {
        showCustomLinkMsg("请填写链接名称", true);
        if (customLinkTitleInput) customLinkTitleInput.focus();
        return;
      }
      if (!normalizedUrl) {
        showCustomLinkMsg("请输入有效网址，例如 https://example.com", true);
        if (customLinkUrlInput) customLinkUrlInput.focus();
        return;
      }

      var list = loadCustomLinks();
      list.push({
        id: customLinkId(),
        title: title.slice(0, 60),
        url: normalizedUrl,
        category: category.slice(0, 40) || "自定义",
      });
      saveCustomLinks(list);

      if (customLinkForm) customLinkForm.reset();
      if (customLinkCategorySelect && customLinkCategorySelect.options.length > 0) {
        customLinkCategorySelect.selectedIndex = 0;
      }
      showCustomLinkMsg("已添加自定义链接");
      renderCustomCategoryOptions();
      renderCategories();
    });
  }

  function renderCategories() {
    if (!categoriesEl) return;
    categoriesEl.innerHTML = "";

    getMergedCategories().forEach(function (cat) {
      var card = document.createElement("section");
      card.className = "card";
      card.setAttribute("aria-label", cat.name || "分类");

      var h2 = document.createElement("h2");
      h2.className = "card-title";
      h2.textContent = cat.name || "未命名";
      card.appendChild(h2);

      var grid = document.createElement("div");
      grid.className = "link-grid";

      (cat.links || []).forEach(function (link) {
        if (!link || !link.url) return;
        if (link.customId) {
          var wrap = document.createElement("div");
          wrap.className = "link-pill-wrap";

          var customAnchor = document.createElement("a");
          customAnchor.className = "link-pill";
          customAnchor.href = link.url;
          customAnchor.textContent = link.title || link.url;
          customAnchor.target = "_blank";
          customAnchor.rel = "noopener noreferrer";

          var delBtn = document.createElement("button");
          delBtn.type = "button";
          delBtn.className = "link-pill-del";
          delBtn.setAttribute("data-del-custom-id", link.customId);
          delBtn.setAttribute("aria-label", "删除自定义链接：" + (link.title || link.url));
          delBtn.textContent = "×";

          wrap.appendChild(customAnchor);
          wrap.appendChild(delBtn);
          grid.appendChild(wrap);
          return;
        }
        var a = document.createElement("a");
        a.className = "link-pill";
        a.href = link.url;
        a.textContent = link.title || link.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        grid.appendChild(a);
      });

      card.appendChild(grid);
      categoriesEl.appendChild(card);
    });
  }

  if (categoriesEl) {
    categoriesEl.addEventListener("click", function (e) {
      var target = e.target;
      if (!target || !target.closest) return;
      var btn = target.closest("button[data-del-custom-id]");
      if (!btn) return;
      var id = btn.getAttribute("data-del-custom-id");
      if (!id) return;
      var list = loadCustomLinks().filter(function (item) {
        return item.id !== id;
      });
      saveCustomLinks(list);
      showCustomLinkMsg("已删除该自定义链接");
      renderCustomCategoryOptions();
      renderCategories();
    });
  }

  function pad(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function tickClock() {
    if (!clockEl) return;
    var now = new Date();
    var greeting = "你好";
    var h = now.getHours();
    if (h < 6) greeting = "夜深了";
    else if (h < 12) greeting = "早上好";
    else if (h < 18) greeting = "下午好";
    else greeting = "晚上好";

    var str =
      greeting +
      " · " +
      now.getFullYear() +
      "-" +
      pad(now.getMonth() + 1) +
      "-" +
      pad(now.getDate()) +
      " " +
      pad(now.getHours()) +
      ":" +
      pad(now.getMinutes()) +
      ":" +
      pad(now.getSeconds());

    clockEl.textContent = str;
  }

  renderEngines();
  renderAiProviders();
  loadWeather();
  loadNews(false);
  bindCustomLinkForm();
  renderCategories();
  tickClock();
  setInterval(tickClock, 1000);
})();
