/**
 * 导航数据：修改此文件即可更新标题、搜索与书签（无需改 HTML）。
 */
window.NAV_DATA = {
  siteTitle: "我的导航",
  tagline: "浅粉主题 · 网页与 AI 快捷入口 · 备忘与快捷键",
  /** 兼容旧配置：未列出 engines 时作为唯一搜索地址 */
  searchTemplate: "https://www.google.com/search?q={q}&hl=zh-CN",
  /** 默认引擎 id，须与 searchEngines 中某项一致 */
  defaultSearchEngineId: "google",
  /** 可切换的搜索引擎（第一项为默认展示顺序，真正默认由 defaultSearchEngineId 决定） */
  searchEngines: [
    {
      id: "google",
      label: "Google",
      template: "https://www.google.com/search?q={q}&hl=zh-CN",
    },
    {
      id: "bing",
      label: "必应",
      template: "https://www.bing.com/search?q={q}",
    },
    {
      id: "ddg",
      label: "DuckDuckGo",
      template: "https://duckduckgo.com/?q={q}",
    },
    {
      id: "baidu",
      label: "百度",
      template: "https://www.baidu.com/s?wd={q}",
    },
  ],
  /** 默认 AI 服务 id，须与 aiAssistProviders 中某项一致 */
  defaultAiAssistId: "perplexity",
  /**
   * AI 服务：template 中含 {q} 时会把输入框内容编码后填入；openOnly 为 true 时仅打开站点，
   * 若输入框有内容会尝试复制到剪贴板便于粘贴（需浏览器权限）。
   */
  aiAssistProviders: [
    {
      id: "perplexity",
      label: "Perplexity",
      template: "https://www.perplexity.ai/search?q={q}",
    },
    {
      id: "phind",
      label: "Phind",
      template: "https://www.phind.com/search?q={q}",
    },
    {
      id: "you",
      label: "You.com",
      template: "https://you.com/search?q={q}",
    },
    {
      id: "google_ai",
      label: "Google AI 模式",
      template: "https://www.google.com/search?q={q}&udm=50&hl=zh-CN",
    },
    {
      id: "chatgpt",
      label: "ChatGPT",
      template: "https://chatgpt.com",
      openOnly: true,
    },
    {
      id: "claude",
      label: "Claude",
      template: "https://claude.ai/new",
      openOnly: true,
    },
    {
      id: "gemini",
      label: "Gemini",
      template: "https://gemini.google.com/app",
      openOnly: true,
    },
    {
      id: "copilot",
      label: "Copilot",
      template: "https://copilot.microsoft.com",
      openOnly: true,
    },
  ],
  /** 每日一句（按日期轮换）；留空数组则不显示 */
  quotes: [
    "专注一小步，胜过空想千里。",
    "今天的光标，比昨天的完美更重要。",
    "先完成，再完美。",
    "休息不是偷懒，是下一轮专注的燃料。",
    "把问题写清楚，就解决了一半。",
  ],
  categories: [
    {
      name: "常用",
      links: [
        { title: "Google", url: "https://www.google.com" },
        { title: "必应", url: "https://www.bing.com" },
        { title: "GitHub", url: "https://github.com" },
        { title: "维基百科", url: "https://zh.wikipedia.org" },
      ],
    },
    {
      name: "学习与文档",
      links: [
        { title: "MDN", url: "https://developer.mozilla.org/zh-CN/" },
        { title: "Stack Overflow", url: "https://stackoverflow.com" },
        { title: "掘金", url: "https://juejin.cn" },
      ],
    },
    {
      name: "工具",
      links: [
        { title: "JSON 校验", url: "https://jsonlint.com" },
        { title: "正则", url: "https://regex101.com" },
        { title: "Excalidraw", url: "https://excalidraw.com" },
      ],
    },
  ],
};
